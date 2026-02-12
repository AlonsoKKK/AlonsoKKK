"""
TikTok One API Response Interceptor

Intercepts the network requests that TikTok One makes to its backend API
when loading creator data. This captures structured JSON data which is
more reliable than DOM scraping.

This module can be used standalone or integrated with the main scraper.
"""

import asyncio
import json
import logging
import re
import sys
from pathlib import Path

import pandas as pd
from playwright.async_api import async_playwright, Route, Request

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger(__name__)

MARKETPLACE_URL = (
    "https://ads.tiktok.com/creative/creator/explore"
    "?aioChannel=SEO&aioScene=AIOEntrance&aioCode=685cefab91818007&region=us_ttp"
)

# Known API patterns that TikTok One uses for creator data
API_PATTERNS = [
    "**/api/creator/list*",
    "**/api/creator/search*",
    "**/api/creator/detail*",
    "**/api/creator/profile*",
    "**/api/v*/creator*",
    "**/creative_radar_api/**",
    "**/creator_marketplace/**",
    "**/api/marketplace/**",
    "**/api/**/influencer**",
    "**/api/**/kol**",
]


class APIInterceptor:
    """Intercepts TikTok One API responses to capture structured creator data."""

    def __init__(self):
        self.captured_responses: list[dict] = []
        self.creator_list_data: list[dict] = []
        self.creator_detail_data: list[dict] = []

    async def handle_response(self, response):
        """Callback for intercepted responses."""
        url = response.url
        # Check if this is a creator-related API call
        is_creator_api = any(
            pattern.replace("*", "") in url
            for pattern in [
                "creator/list",
                "creator/search",
                "creator/detail",
                "creator/profile",
                "creative_radar",
                "creator_marketplace",
                "marketplace",
                "influencer",
                "kol",
            ]
        )

        if not is_creator_api:
            return

        try:
            content_type = response.headers.get("content-type", "")
            if "json" not in content_type:
                return

            body = await response.json()
            self.captured_responses.append(
                {"url": url, "status": response.status, "data": body}
            )

            # Try to extract creator data from response
            self._parse_creator_response(url, body)

            logger.info(
                "Captured API response: %s (status: %d)",
                url[:120],
                response.status,
            )
        except Exception as e:
            logger.debug("Could not parse response from %s: %s", url[:80], str(e))

    def _parse_creator_response(self, url: str, data: dict):
        """Parse creator data from various API response formats."""
        if not isinstance(data, dict):
            return

        # TikTok APIs typically wrap data in a structure like:
        # { "code": 0, "data": { "list": [...] } }
        # or { "code": 0, "data": { "creator": {...} } }

        payload = data.get("data", data)
        if isinstance(payload, dict):
            # List response
            creator_list = (
                payload.get("list")
                or payload.get("creators")
                or payload.get("items")
                or payload.get("influencers")
                or payload.get("results")
            )
            if isinstance(creator_list, list):
                for item in creator_list:
                    parsed = self._normalize_creator(item)
                    if parsed:
                        self.creator_list_data.append(parsed)
                logger.info(
                    "Extracted %d creators from list API", len(creator_list)
                )

            # Detail response
            creator_detail = (
                payload.get("creator")
                or payload.get("profile")
                or payload.get("detail")
                or payload.get("influencer")
            )
            if isinstance(creator_detail, dict):
                parsed = self._normalize_creator(creator_detail)
                if parsed:
                    self.creator_detail_data.append(parsed)
                    logger.info(
                        "Extracted detail for creator: %s",
                        parsed.get("name", "unknown"),
                    )

    def _normalize_creator(self, raw: dict) -> dict | None:
        """Normalize different API response formats into a consistent structure."""
        if not isinstance(raw, dict):
            return None

        # Map various possible field names to our standard fields
        name = (
            raw.get("nickname")
            or raw.get("nick_name")
            or raw.get("display_name")
            or raw.get("name")
            or raw.get("creator_name")
            or ""
        )

        handle = (
            raw.get("unique_id")
            or raw.get("username")
            or raw.get("handle")
            or raw.get("tiktok_id")
            or raw.get("creator_id")
            or ""
        )

        email = (
            raw.get("email")
            or raw.get("contact_email")
            or raw.get("business_email")
            or ""
        )

        # Also search nested contact info
        contact = raw.get("contact_info", raw.get("contact", {}))
        if isinstance(contact, dict):
            email = email or contact.get("email", "")

        followers = (
            raw.get("follower_count")
            or raw.get("followers")
            or raw.get("fans_count")
            or raw.get("fans")
            or ""
        )

        engagement_rate = (
            raw.get("engagement_rate")
            or raw.get("er")
            or raw.get("interact_rate")
            or ""
        )

        avg_views = (
            raw.get("avg_views")
            or raw.get("average_views")
            or raw.get("avg_play")
            or ""
        )

        bio = (
            raw.get("bio")
            or raw.get("signature")
            or raw.get("description")
            or raw.get("introduction")
            or ""
        )

        categories = raw.get("categories", raw.get("tags", raw.get("labels", [])))
        if isinstance(categories, list):
            cat_names = []
            for cat in categories:
                if isinstance(cat, dict):
                    cat_names.append(
                        cat.get("name", cat.get("label", str(cat)))
                    )
                else:
                    cat_names.append(str(cat))
            categories = ", ".join(cat_names)
        elif not isinstance(categories, str):
            categories = str(categories) if categories else ""

        location = (
            raw.get("location")
            or raw.get("country")
            or raw.get("region")
            or raw.get("country_code")
            or ""
        )

        price_min = raw.get("price_min", raw.get("min_price", ""))
        price_max = raw.get("price_max", raw.get("max_price", ""))
        price_range = ""
        if price_min or price_max:
            price_range = f"{price_min}-{price_max}"

        avatar = (
            raw.get("avatar_url")
            or raw.get("avatar")
            or raw.get("profile_image")
            or ""
        )

        creator_id = (
            raw.get("id")
            or raw.get("creator_id")
            or raw.get("user_id")
            or ""
        )

        if not name and not handle:
            return None

        return {
            "creator_id": str(creator_id),
            "name": name,
            "handle": handle,
            "email": email,
            "followers": str(followers),
            "engagement_rate": str(engagement_rate),
            "avg_views": str(avg_views),
            "bio": bio,
            "categories": categories,
            "location": str(location),
            "price_range": price_range,
            "avatar_url": avatar,
            "raw_data": json.dumps(raw, ensure_ascii=False, default=str),
        }

    def get_all_creators(self) -> list[dict]:
        """Return deduplicated list of all captured creators."""
        seen = set()
        result = []

        # Prefer detail data (more complete) over list data
        for creator in self.creator_detail_data + self.creator_list_data:
            key = creator.get("handle") or creator.get("name") or ""
            if key and key not in seen:
                seen.add(key)
                result.append(creator)

        return result

    def save_raw_responses(self, filename: str = "raw_api_responses.json"):
        """Save all captured raw API responses for debugging."""
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(self.captured_responses, f, ensure_ascii=False, indent=2, default=str)
        logger.info("Raw API responses saved to %s", filename)


async def run_with_interception(
    keywords: list[str],
    cookies_file: str = "cookies.json",
    max_creators: int = 50,
    output_file: str = "creators_api_data",
):
    """
    Run the marketplace with API interception to capture creator data
    from network responses.
    """
    interceptor = APIInterceptor()

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=False, slow_mo=200)
        context = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            ),
        )

        # Load cookies if available
        if Path(cookies_file).exists():
            with open(cookies_file, "r") as f:
                cookies = json.load(f)
            await context.add_cookies(cookies)
            logger.info("Loaded cookies from %s", cookies_file)

        page = await context.new_page()

        # Attach response listener
        page.on("response", interceptor.handle_response)

        # Navigate to marketplace
        logger.info("Navigating to TikTok One marketplace...")
        await page.goto(MARKETPLACE_URL, wait_until="networkidle", timeout=60000)

        # Handle login if needed
        if "login" in page.url.lower():
            logger.info("Please log in manually in the browser window...")
            await page.wait_for_url("**/creative/creator/**", timeout=300_000)
            # Save cookies
            cookies = await context.cookies()
            with open(cookies_file, "w") as f:
                json.dump(cookies, f, indent=2)
            logger.info("Login successful, cookies saved.")

        # Search each keyword
        for keyword in keywords:
            logger.info("Searching for: '%s'", keyword)

            # Find and use search input
            search_input = await page.query_selector(
                'input[type="search"], input[placeholder*="Search"], '
                'input[placeholder*="search"], input[class*="search"]'
            )
            if search_input:
                await search_input.click()
                await search_input.fill("")
                await asyncio.sleep(0.3)
                await search_input.fill(keyword)
                await page.keyboard.press("Enter")
            else:
                # URL-based search fallback
                await page.goto(
                    f"{MARKETPLACE_URL}&keyword={keyword}",
                    wait_until="networkidle",
                    timeout=60000,
                )

            # Wait for API responses
            await asyncio.sleep(3)

            # Scroll to trigger more API loads
            for _ in range(max_creators // 10):
                await page.evaluate("window.scrollBy(0, 1000)")
                await asyncio.sleep(1.5)

                # Click load more if available
                load_more = await page.query_selector(
                    'button:has-text("Load More"), button:has-text("Show More")'
                )
                if load_more and await load_more.is_visible():
                    await load_more.click()
                    await asyncio.sleep(2)

            # Now click on individual creator profiles to get detail APIs
            creator_links = await page.query_selector_all(
                'a[href*="creator"], a[href*="profile"]'
            )
            visited = 0
            for link in creator_links:
                if visited >= max_creators:
                    break
                href = await link.get_attribute("href")
                if href and ("creator" in href or "profile" in href):
                    full_url = (
                        href
                        if href.startswith("http")
                        else f"https://ads.tiktok.com{href}"
                    )
                    try:
                        await page.goto(
                            full_url, wait_until="networkidle", timeout=20000
                        )
                        await asyncio.sleep(2)
                        visited += 1
                    except Exception as e:
                        logger.debug("Error visiting profile: %s", str(e))

                    # Go back to search results
                    await page.go_back(wait_until="networkidle", timeout=20000)
                    await asyncio.sleep(1)

        # Export collected data
        creators = interceptor.get_all_creators()
        logger.info("Total unique creators captured via API: %d", len(creators))

        if creators:
            # CSV export
            df = pd.DataFrame(creators)
            if "raw_data" in df.columns:
                df = df.drop(columns=["raw_data"])
            df.to_csv(f"{output_file}.csv", index=False, encoding="utf-8-sig")
            logger.info("Exported to %s.csv", output_file)

            # Also save raw responses for debugging
            interceptor.save_raw_responses()

        # Summary
        with_email = sum(1 for c in creators if c.get("email"))
        logger.info("Creators with email: %d / %d", with_email, len(creators))

        await browser.close()

    return creators


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="TikTok One API Interceptor - capture creator data from API responses"
    )
    parser.add_argument(
        "-k", "--keywords", type=str, required=True,
        help="Comma-separated search keywords",
    )
    parser.add_argument(
        "-m", "--max-creators", type=int, default=50,
        help="Max creators per keyword",
    )
    parser.add_argument(
        "--cookies", type=str, default="cookies.json",
        help="Path to cookies file",
    )
    parser.add_argument(
        "-o", "--output", type=str, default="creators_api_data",
        help="Output filename (without extension)",
    )

    args = parser.parse_args()
    keywords = [k.strip() for k in args.keywords.split(",")]

    asyncio.run(
        run_with_interception(
            keywords=keywords,
            cookies_file=args.cookies,
            max_creators=args.max_creators,
            output_file=args.output,
        )
    )
