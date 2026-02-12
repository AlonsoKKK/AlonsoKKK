"""
TikTok One Creator Marketplace Scraper

Automates searching for creators on TikTok One (ads.tiktok.com),
collecting their public contact information (emails), and optionally
sending collaboration invitations through the platform.

Requirements:
    pip install -r requirements.txt
    playwright install chromium
"""

import argparse
import asyncio
import json
import logging
import os
import re
import sys
import time
from pathlib import Path

import pandas as pd
from dotenv import load_dotenv
from playwright.async_api import async_playwright, Page, BrowserContext

load_dotenv()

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

CREATOR_PROFILE_BASE = "https://ads.tiktok.com/creative/creator"


class TikTokOneScraper:
    """Scraper for TikTok One creator marketplace."""

    def __init__(
        self,
        headless: bool = False,
        cookies_file: str | None = None,
        slow_mo: int = 300,
    ):
        self.headless = headless
        self.cookies_file = cookies_file
        self.slow_mo = slow_mo
        self.creators: list[dict] = []
        self.browser = None
        self.context: BrowserContext | None = None
        self.page: Page | None = None

    async def start(self):
        """Launch browser and set up context."""
        pw = await async_playwright().start()
        self.browser = await pw.chromium.launch(
            headless=self.headless,
            slow_mo=self.slow_mo,
        )
        self.context = await self.browser.new_context(
            viewport={"width": 1440, "height": 900},
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            ),
        )
        self.page = await self.context.new_page()

        # Load cookies if available
        if self.cookies_file and Path(self.cookies_file).exists():
            await self._load_cookies()
            logger.info("Loaded cookies from %s", self.cookies_file)

    async def _load_cookies(self):
        """Load cookies from a JSON file."""
        with open(self.cookies_file, "r") as f:
            cookies = json.load(f)
        await self.context.add_cookies(cookies)

    async def _save_cookies(self):
        """Save current cookies to file for reuse."""
        if self.cookies_file:
            cookies = await self.context.cookies()
            with open(self.cookies_file, "w") as f:
                json.dump(cookies, f, indent=2)
            logger.info("Cookies saved to %s", self.cookies_file)

    async def login(self):
        """Navigate to marketplace and handle login if needed."""
        logger.info("Navigating to TikTok One marketplace...")
        await self.page.goto(MARKETPLACE_URL, wait_until="networkidle", timeout=60000)

        # Check if we need to log in (redirected to login page)
        if "login" in self.page.url.lower() or await self.page.query_selector(
            '[class*="login"]'
        ):
            logger.info(
                "Login required. Please log in manually in the browser window."
            )
            logger.info("Waiting for you to complete login...")

            # Wait for navigation away from login page (up to 5 minutes)
            try:
                await self.page.wait_for_url(
                    "**/creative/creator/**", timeout=300_000
                )
                logger.info("Login successful!")
                await self._save_cookies()
            except Exception:
                logger.error("Login timed out. Please try again.")
                raise SystemExit(1)
        else:
            logger.info("Already logged in (cookies valid).")

    async def search_creators(self, keyword: str, max_results: int = 50):
        """Search for creators by keyword on the marketplace."""
        logger.info("Searching for creators with keyword: '%s'", keyword)

        # Navigate to marketplace if not already there
        if "creator/explore" not in self.page.url:
            await self.page.goto(
                MARKETPLACE_URL, wait_until="networkidle", timeout=60000
            )

        await asyncio.sleep(2)

        # Look for the search input field
        search_selectors = [
            'input[placeholder*="Search"]',
            'input[placeholder*="search"]',
            'input[placeholder*="creator"]',
            'input[placeholder*="Creator"]',
            'input[type="search"]',
            'input[class*="search"]',
            '[data-testid*="search"] input',
            ".search-input input",
            'input[placeholder*="Find"]',
        ]

        search_input = None
        for selector in search_selectors:
            search_input = await self.page.query_selector(selector)
            if search_input:
                logger.info("Found search input with selector: %s", selector)
                break

        if not search_input:
            # Try to find any visible input on the page
            inputs = await self.page.query_selector_all("input")
            for inp in inputs:
                if await inp.is_visible():
                    search_input = inp
                    placeholder = await inp.get_attribute("placeholder") or ""
                    logger.info(
                        "Using visible input with placeholder: '%s'", placeholder
                    )
                    break

        if search_input:
            await search_input.click()
            await search_input.fill("")
            await asyncio.sleep(0.5)
            await search_input.fill(keyword)
            await asyncio.sleep(0.5)
            await search_input.press("Enter")
            logger.info("Search submitted for '%s'", keyword)
        else:
            logger.warning(
                "Could not find search input. "
                "Trying URL-based search as fallback..."
            )
            search_url = f"{MARKETPLACE_URL}&keyword={keyword}"
            await self.page.goto(search_url, wait_until="networkidle", timeout=60000)

        # Wait for results to load
        await asyncio.sleep(3)
        await self._wait_for_content_load()

        # Scroll and collect creator cards
        creators_on_page = await self._collect_creator_cards(max_results)
        logger.info(
            "Found %d creator cards for keyword '%s'",
            len(creators_on_page),
            keyword,
        )
        return creators_on_page

    async def _wait_for_content_load(self):
        """Wait for creator cards to appear on the page."""
        card_selectors = [
            '[class*="creator-card"]',
            '[class*="CreatorCard"]',
            '[class*="creator_card"]',
            '[class*="creator-item"]',
            '[class*="CreatorItem"]',
            '[data-testid*="creator"]',
            '[class*="influencer"]',
            '[class*="kol-card"]',
        ]
        for selector in card_selectors:
            try:
                await self.page.wait_for_selector(selector, timeout=5000)
                logger.info("Creator cards loaded (selector: %s)", selector)
                return selector
            except Exception:
                continue

        logger.warning(
            "Could not detect creator cards with known selectors. "
            "Will attempt generic extraction."
        )
        return None

    async def _collect_creator_cards(self, max_results: int) -> list[dict]:
        """Scroll through results and collect creator card info."""
        collected = []
        last_count = 0
        scroll_attempts = 0
        max_scroll_attempts = 20

        while len(collected) < max_results and scroll_attempts < max_scroll_attempts:
            # Extract visible creator cards
            cards = await self._extract_visible_cards()

            for card in cards:
                card_id = card.get("name", "") + card.get("handle", "")
                if card_id and card_id not in [
                    c.get("name", "") + c.get("handle", "") for c in collected
                ]:
                    collected.append(card)

            if len(collected) >= max_results:
                break

            if len(collected) == last_count:
                scroll_attempts += 1
            else:
                scroll_attempts = 0
                last_count = len(collected)

            # Scroll down to load more
            await self.page.evaluate("window.scrollBy(0, 800)")
            await asyncio.sleep(1.5)

            # Check for "Load More" button
            load_more = await self.page.query_selector(
                'button:has-text("Load More"), '
                'button:has-text("Show More"), '
                '[class*="load-more"], '
                '[class*="loadMore"]'
            )
            if load_more and await load_more.is_visible():
                await load_more.click()
                await asyncio.sleep(2)

        return collected[:max_results]

    async def _extract_visible_cards(self) -> list[dict]:
        """Extract creator info from currently visible cards on the page."""
        # Use JavaScript to extract card data from the DOM
        cards_data = await self.page.evaluate(
            """
            () => {
                const cards = [];
                // Try multiple selectors for creator cards
                const selectors = [
                    '[class*="creator-card"]',
                    '[class*="CreatorCard"]',
                    '[class*="creator_card"]',
                    '[class*="creator-item"]',
                    '[class*="CreatorItem"]',
                    '[class*="kol-card"]',
                    '[class*="influencer-card"]',
                ];

                let elements = [];
                for (const sel of selectors) {
                    const found = document.querySelectorAll(sel);
                    if (found.length > 0) {
                        elements = found;
                        break;
                    }
                }

                // Fallback: look for repeated card-like structures
                if (elements.length === 0) {
                    // Look for grid/list items that likely contain creator info
                    const gridItems = document.querySelectorAll(
                        '[class*="grid"] > div, [class*="list"] > div'
                    );
                    if (gridItems.length > 2) {
                        elements = gridItems;
                    }
                }

                for (const el of elements) {
                    const text = el.innerText || '';
                    const links = el.querySelectorAll('a[href]');
                    let profileUrl = '';
                    for (const link of links) {
                        const href = link.getAttribute('href') || '';
                        if (href.includes('creator') || href.includes('profile')) {
                            profileUrl = href;
                            break;
                        }
                    }

                    // Extract name (usually the first prominent text)
                    const nameEl = el.querySelector(
                        '[class*="name"], [class*="Name"], h3, h4, ' +
                        '[class*="title"], [class*="Title"]'
                    );
                    const name = nameEl ? nameEl.innerText.trim() : '';

                    // Extract handle/username
                    const handleEl = el.querySelector(
                        '[class*="handle"], [class*="Handle"], ' +
                        '[class*="username"], [class*="account"]'
                    );
                    const handle = handleEl ? handleEl.innerText.trim() : '';

                    // Extract follower count
                    const followerMatch = text.match(
                        /([\d.]+[KkMm]?)\s*(followers?|粉丝)/i
                    );
                    const followers = followerMatch ? followerMatch[1] : '';

                    // Extract category/niche
                    const categoryEl = el.querySelector(
                        '[class*="categor"], [class*="tag"], [class*="niche"]'
                    );
                    const category = categoryEl ? categoryEl.innerText.trim() : '';

                    if (name || handle) {
                        cards.push({
                            name: name,
                            handle: handle,
                            followers: followers,
                            category: category,
                            profile_url: profileUrl,
                            card_text: text.substring(0, 500),
                        });
                    }
                }
                return cards;
            }
            """
        )
        return cards_data

    async def visit_creator_profile(self, creator: dict) -> dict:
        """Visit a creator's profile page and extract detailed info including email."""
        profile_url = creator.get("profile_url", "")
        if not profile_url:
            logger.warning(
                "No profile URL for creator: %s", creator.get("name", "unknown")
            )
            return creator

        # Ensure full URL
        if profile_url.startswith("/"):
            profile_url = f"https://ads.tiktok.com{profile_url}"

        logger.info(
            "Visiting profile: %s (%s)", creator.get("name", ""), profile_url
        )

        try:
            await self.page.goto(
                profile_url, wait_until="networkidle", timeout=30000
            )
            await asyncio.sleep(2)

            # Extract detailed profile info
            profile_data = await self._extract_profile_details()
            creator.update(profile_data)

        except Exception as e:
            logger.error(
                "Error visiting profile for %s: %s",
                creator.get("name", ""),
                str(e),
            )

        return creator

    async def _extract_profile_details(self) -> dict:
        """Extract detailed info from a creator's profile page."""
        details = await self.page.evaluate(
            """
            () => {
                const result = {
                    email: '',
                    bio: '',
                    tiktok_handle: '',
                    followers_detail: '',
                    avg_views: '',
                    engagement_rate: '',
                    categories: '',
                    location: '',
                    languages: '',
                    price_range: '',
                    contact_info: '',
                    profile_page_text: '',
                };

                const pageText = document.body.innerText || '';
                result.profile_page_text = pageText.substring(0, 3000);

                // Extract email using regex from page text
                const emailRegex = /[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}/g;
                const emails = pageText.match(emailRegex);
                if (emails && emails.length > 0) {
                    // Filter out common non-personal emails
                    const filtered = emails.filter(e =>
                        !e.includes('tiktok.com') &&
                        !e.includes('example.com') &&
                        !e.includes('bytedance.com')
                    );
                    result.email = filtered.length > 0
                        ? filtered.join('; ')
                        : emails[0];
                }

                // Also check for email in mailto links
                const mailtoLinks = document.querySelectorAll('a[href^="mailto:"]');
                for (const link of mailtoLinks) {
                    const href = link.getAttribute('href') || '';
                    const mailtoEmail = href.replace('mailto:', '').split('?')[0];
                    if (mailtoEmail && !result.email.includes(mailtoEmail)) {
                        result.email = result.email
                            ? result.email + '; ' + mailtoEmail
                            : mailtoEmail;
                    }
                }

                // Extract specific fields from labeled sections
                const extractField = (labels) => {
                    for (const label of labels) {
                        const regex = new RegExp(
                            label + '[:\\s]*([^\\n]+)', 'i'
                        );
                        const match = pageText.match(regex);
                        if (match) return match[1].trim();
                    }
                    return '';
                };

                result.bio = extractField(['Bio', 'About', 'Description', '简介']);
                result.location = extractField([
                    'Location', 'Country', 'Region', '地区', '国家'
                ]);
                result.languages = extractField(['Language', '语言']);
                result.engagement_rate = extractField([
                    'Engagement', 'Eng\\. Rate', 'ER'
                ]);
                result.avg_views = extractField([
                    'Avg\\. Views', 'Average Views', 'Avg Views', '平均播放'
                ]);
                result.price_range = extractField([
                    'Price', 'Rate', 'Cost', '价格', 'Budget'
                ]);

                // Extract follower count from profile page
                const followerMatch = pageText.match(
                    /([\d,.]+[KkMm]?)\s*(followers?|Followers?|粉丝)/
                );
                if (followerMatch) {
                    result.followers_detail = followerMatch[1];
                }

                // Extract categories/tags
                const tagEls = document.querySelectorAll(
                    '[class*="tag"], [class*="Tag"], ' +
                    '[class*="category"], [class*="Category"], ' +
                    '[class*="label"], [class*="chip"]'
                );
                const tags = [];
                for (const tag of tagEls) {
                    const t = tag.innerText.trim();
                    if (t && t.length < 50) tags.push(t);
                }
                if (tags.length > 0) {
                    result.categories = [...new Set(tags)].join(', ');
                }

                // Look for contact/email section specifically
                const contactSections = document.querySelectorAll(
                    '[class*="contact"], [class*="Contact"], ' +
                    '[class*="email"], [class*="Email"]'
                );
                for (const section of contactSections) {
                    const t = section.innerText.trim();
                    if (t) {
                        result.contact_info = result.contact_info
                            ? result.contact_info + ' | ' + t
                            : t;
                    }
                }

                return result;
            }
            """
        )
        return details

    async def invite_creator(self, creator: dict, campaign_message: str = "") -> bool:
        """Send an invitation/collaboration request to a creator through TikTok One."""
        profile_url = creator.get("profile_url", "")
        if not profile_url:
            logger.warning("No profile URL for invitation")
            return False

        if profile_url.startswith("/"):
            profile_url = f"https://ads.tiktok.com{profile_url}"

        logger.info("Attempting to invite creator: %s", creator.get("name", ""))

        try:
            # Navigate to profile if not already there
            if self.page.url != profile_url:
                await self.page.goto(
                    profile_url, wait_until="networkidle", timeout=30000
                )
                await asyncio.sleep(2)

            # Look for invite/contact/collaborate button
            invite_selectors = [
                'button:has-text("Invite")',
                'button:has-text("invite")',
                'button:has-text("Contact")',
                'button:has-text("Collaborate")',
                'button:has-text("Message")',
                'button:has-text("Send")',
                'button:has-text("邀请")',
                'button:has-text("联系")',
                '[class*="invite"] button',
                '[class*="contact"] button',
                '[data-testid*="invite"]',
                '[data-testid*="contact"]',
            ]

            invite_btn = None
            for selector in invite_selectors:
                invite_btn = await self.page.query_selector(selector)
                if invite_btn and await invite_btn.is_visible():
                    logger.info("Found invite button: %s", selector)
                    break
                invite_btn = None

            if not invite_btn:
                logger.warning(
                    "Could not find invite button for %s",
                    creator.get("name", ""),
                )
                return False

            await invite_btn.click()
            await asyncio.sleep(2)

            # If a message/campaign modal appears, fill it in
            if campaign_message:
                message_input = await self.page.query_selector(
                    'textarea, [class*="message"] input, '
                    '[class*="Message"] textarea, '
                    '[placeholder*="message"], [placeholder*="Message"]'
                )
                if message_input:
                    await message_input.fill(campaign_message)
                    await asyncio.sleep(0.5)

            # Look for confirm/submit button in modal
            confirm_selectors = [
                'button:has-text("Confirm")',
                'button:has-text("Submit")',
                'button:has-text("Send")',
                'button:has-text("确认")',
                'button:has-text("发送")',
                '[class*="modal"] button[class*="primary"]',
                '[class*="dialog"] button[class*="primary"]',
            ]

            for selector in confirm_selectors:
                confirm_btn = await self.page.query_selector(selector)
                if confirm_btn and await confirm_btn.is_visible():
                    await confirm_btn.click()
                    logger.info(
                        "Invitation sent to %s", creator.get("name", "")
                    )
                    await asyncio.sleep(2)
                    return True

            logger.info(
                "Invite button clicked for %s (no confirm dialog found)",
                creator.get("name", ""),
            )
            return True

        except Exception as e:
            logger.error("Error inviting %s: %s", creator.get("name", ""), str(e))
            return False

    async def collect_emails(
        self,
        keywords: list[str],
        max_per_keyword: int = 50,
        visit_profiles: bool = True,
        send_invites: bool = False,
        invite_message: str = "",
    ) -> list[dict]:
        """
        Main workflow: search keywords, collect creator info, visit profiles
        for emails, and optionally send invitations.
        """
        all_creators = []

        for keyword in keywords:
            logger.info("=" * 60)
            logger.info("Processing keyword: '%s'", keyword)
            logger.info("=" * 60)

            cards = await self.search_creators(keyword, max_per_keyword)

            for i, card in enumerate(cards):
                card["search_keyword"] = keyword
                logger.info(
                    "[%d/%d] %s - %s",
                    i + 1,
                    len(cards),
                    card.get("name", "N/A"),
                    card.get("handle", "N/A"),
                )

                if visit_profiles and card.get("profile_url"):
                    card = await self.visit_creator_profile(card)

                    if card.get("email"):
                        logger.info("  -> Email found: %s", card["email"])
                    else:
                        logger.info("  -> No email found on profile")

                if send_invites and card.get("profile_url"):
                    invited = await self.invite_creator(card, invite_message)
                    card["invitation_sent"] = invited

                all_creators.append(card)

                # Polite delay between profile visits
                await asyncio.sleep(1)

            # Navigate back to marketplace for next keyword
            if keywords.index(keyword) < len(keywords) - 1:
                await self.page.goto(
                    MARKETPLACE_URL, wait_until="networkidle", timeout=60000
                )
                await asyncio.sleep(2)

        self.creators = all_creators
        return all_creators

    async def close(self):
        """Clean up browser resources."""
        if self.browser:
            await self.browser.close()
            logger.info("Browser closed.")


def export_to_csv(creators: list[dict], filename: str):
    """Export collected creator data to CSV."""
    df = _creators_to_dataframe(creators)
    filepath = f"{filename}.csv"
    df.to_csv(filepath, index=False, encoding="utf-8-sig")
    logger.info("Data exported to %s (%d rows)", filepath, len(df))
    return filepath


def export_to_excel(creators: list[dict], filename: str):
    """Export collected creator data to Excel."""
    df = _creators_to_dataframe(creators)
    filepath = f"{filename}.xlsx"
    df.to_excel(filepath, index=False, engine="openpyxl")
    logger.info("Data exported to %s (%d rows)", filepath, len(df))
    return filepath


def _creators_to_dataframe(creators: list[dict]) -> pd.DataFrame:
    """Convert creator list to a clean DataFrame."""
    columns = [
        "search_keyword",
        "name",
        "handle",
        "email",
        "followers",
        "followers_detail",
        "engagement_rate",
        "avg_views",
        "category",
        "categories",
        "location",
        "languages",
        "price_range",
        "bio",
        "contact_info",
        "profile_url",
        "invitation_sent",
    ]
    rows = []
    for c in creators:
        row = {col: c.get(col, "") for col in columns}
        rows.append(row)

    df = pd.DataFrame(rows)
    # Remove columns that are entirely empty
    df = df.loc[:, (df != "").any(axis=0)]
    return df


async def main():
    parser = argparse.ArgumentParser(
        description="TikTok One Creator Marketplace Scraper"
    )
    parser.add_argument(
        "-k",
        "--keywords",
        type=str,
        help="Comma-separated search keywords (e.g., 'fitness,beauty,tech')",
    )
    parser.add_argument(
        "-m",
        "--max-creators",
        type=int,
        default=50,
        help="Max creators to collect per keyword (default: 50)",
    )
    parser.add_argument(
        "--no-profile-visit",
        action="store_true",
        help="Skip visiting individual creator profiles (faster but no email extraction)",
    )
    parser.add_argument(
        "--invite",
        action="store_true",
        help="Send collaboration invitations to creators",
    )
    parser.add_argument(
        "--invite-message",
        type=str,
        default="",
        help="Custom message for invitations",
    )
    parser.add_argument(
        "--headless",
        action="store_true",
        help="Run browser in headless mode (not recommended for first login)",
    )
    parser.add_argument(
        "--cookies",
        type=str,
        default=os.getenv("TIKTOK_COOKIES_FILE", "cookies.json"),
        help="Path to cookies JSON file",
    )
    parser.add_argument(
        "-o",
        "--output",
        type=str,
        default=os.getenv("OUTPUT_FILE", "creators_data"),
        help="Output filename (without extension)",
    )
    parser.add_argument(
        "--format",
        type=str,
        choices=["csv", "xlsx", "both"],
        default=os.getenv("OUTPUT_FORMAT", "csv"),
        help="Output format (default: csv)",
    )

    args = parser.parse_args()

    # Determine keywords
    if args.keywords:
        keywords = [k.strip() for k in args.keywords.split(",")]
    elif os.getenv("SEARCH_KEYWORDS"):
        keywords = [k.strip() for k in os.getenv("SEARCH_KEYWORDS").split(",")]
    else:
        keywords = [input("Enter search keyword: ").strip()]

    logger.info("Keywords: %s", keywords)
    logger.info("Max creators per keyword: %d", args.max_creators)

    scraper = TikTokOneScraper(
        headless=args.headless,
        cookies_file=args.cookies,
    )

    try:
        await scraper.start()
        await scraper.login()

        creators = await scraper.collect_emails(
            keywords=keywords,
            max_per_keyword=args.max_creators,
            visit_profiles=not args.no_profile_visit,
            send_invites=args.invite,
            invite_message=args.invite_message,
        )

        # Export results
        if creators:
            if args.format in ("csv", "both"):
                export_to_csv(creators, args.output)
            if args.format in ("xlsx", "both"):
                export_to_excel(creators, args.output)

            # Print summary
            total = len(creators)
            with_email = sum(1 for c in creators if c.get("email"))
            invited = sum(1 for c in creators if c.get("invitation_sent"))

            logger.info("=" * 60)
            logger.info("SUMMARY")
            logger.info("=" * 60)
            logger.info("Total creators collected: %d", total)
            logger.info("Creators with email:      %d", with_email)
            if args.invite:
                logger.info("Invitations sent:         %d", invited)
            logger.info("=" * 60)
        else:
            logger.warning("No creators were found.")

    finally:
        await scraper.close()


if __name__ == "__main__":
    asyncio.run(main())
