# TikTok One Creator Email Collector

A Python automation tool for collecting creator contact information from [TikTok One](https://ads.tiktok.com/creative/creator/explore) (TikTok Creator Marketplace) and sending collaboration invitations.

## Features

- **Keyword Search**: Search creators by keywords on TikTok One marketplace
- **Email Extraction**: Visit creator profiles and extract publicly displayed email addresses
- **API Interception**: Capture structured creator data from TikTok One's backend API responses
- **Invitation Sending**: Automatically send collaboration invitations through the platform
- **Data Export**: Export collected data to CSV or Excel format

## Prerequisites

- Python 3.10+
- A TikTok Ads account with access to TikTok One / Creator Marketplace

## Installation

```bash
pip install -r requirements.txt
playwright install chromium
```

## Configuration

Copy the example environment file and customize:

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
SEARCH_KEYWORDS=fitness,beauty,fashion
REGION=US
MAX_CREATORS=50
OUTPUT_FORMAT=csv
OUTPUT_FILE=creators_data
```

## Usage

### Method 1: DOM-based Scraper (with profile visits)

The main scraper navigates through the marketplace UI, visits each creator's profile page, and extracts email addresses from the page content.

```bash
# Basic usage - search and collect emails
python tiktok_one_scraper.py -k "fitness,yoga"

# Collect up to 100 creators per keyword, export to Excel
python tiktok_one_scraper.py -k "beauty,skincare" -m 100 --format xlsx

# Search and send invitations
python tiktok_one_scraper.py -k "tech" --invite --invite-message "We'd love to collaborate!"

# Skip profile visits (fast mode, no email extraction)
python tiktok_one_scraper.py -k "fashion" --no-profile-visit

# Export to both CSV and Excel
python tiktok_one_scraper.py -k "cooking" --format both -o my_creators
```

### Method 2: API Interceptor (recommended for structured data)

The API interceptor captures the actual API responses that TikTok One makes when loading creator data. This gives you structured, reliable data.

```bash
# Basic usage
python tiktok_api_interceptor.py -k "fitness,beauty"

# With more creators
python tiktok_api_interceptor.py -k "tech" -m 100 -o tech_creators
```

### First Run (Login)

On the first run, a browser window will open. You need to:

1. Log in to your TikTok Ads account manually
2. The tool will save your cookies for future sessions
3. Subsequent runs will reuse the saved cookies

## Output

The tool generates:

- **`creators_data.csv`** (or `.xlsx`): Main output with creator info
- **`raw_api_responses.json`** (API interceptor only): Raw API data for debugging

### Output Columns

| Column | Description |
|--------|-------------|
| `name` | Creator display name |
| `handle` | TikTok username |
| `email` | Contact email (if available) |
| `followers` | Follower count |
| `engagement_rate` | Engagement rate |
| `avg_views` | Average video views |
| `categories` | Content categories/niches |
| `location` | Creator location |
| `bio` | Profile bio/description |
| `price_range` | Collaboration pricing |
| `profile_url` | Link to TikTok One profile |

## Command-Line Options

### tiktok_one_scraper.py

| Flag | Description | Default |
|------|-------------|---------|
| `-k, --keywords` | Comma-separated search keywords | (from .env or prompt) |
| `-m, --max-creators` | Max creators per keyword | 50 |
| `--no-profile-visit` | Skip visiting profiles | false |
| `--invite` | Send collaboration invitations | false |
| `--invite-message` | Custom invitation message | "" |
| `--headless` | Run in headless mode | false |
| `--cookies` | Path to cookies file | cookies.json |
| `-o, --output` | Output filename | creators_data |
| `--format` | Output format (csv/xlsx/both) | csv |

### tiktok_api_interceptor.py

| Flag | Description | Default |
|------|-------------|---------|
| `-k, --keywords` | Comma-separated search keywords | (required) |
| `-m, --max-creators` | Max creators per keyword | 50 |
| `--cookies` | Path to cookies file | cookies.json |
| `-o, --output` | Output filename | creators_api_data |

## Notes

- The tool requires a valid TikTok Ads account login
- First run must be non-headless (visible browser) for manual login
- Cookies are saved automatically after login for future sessions
- A polite delay is built in between profile visits to avoid rate limiting
- Creator emails are only collected if publicly displayed on their TikTok One profile
