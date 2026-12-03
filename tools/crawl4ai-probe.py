import asyncio
import sys
from pathlib import Path
from crawl4ai import AsyncWebCrawler

async def main():
    async with AsyncWebCrawler() as crawler:
        result = await crawler.arun(url=sys.argv[1])
        if not result.success:
            raise RuntimeError(result.error_message)
        markdown = result.markdown
        text = markdown.raw_markdown if hasattr(markdown, "raw_markdown") else str(markdown)
        Path(sys.argv[2]).write_text(text, encoding="utf-8")
        print(f"HTTP {result.status_code}; markdown characters={len(text)}")

asyncio.run(main())
