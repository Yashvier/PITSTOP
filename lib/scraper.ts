import axios from 'axios';
import * as cheerio from 'cheerio';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache',
  'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
  'Sec-Ch-Ua-Mobile': '?0',
  'Sec-Ch-Ua-Platform': '"Windows"',
};

export async function scrapePrice(url: string): Promise<number | null> {
  console.log(`[Scraper] Starting scrape for: ${url}`);
  try {
    const { data } = await axios.get(url, { 
      headers: HEADERS,
      timeout: 10000,
      validateStatus: (status) => status < 500 
    });
    
    const $ = cheerio.load(data);
    let price: number | null = null;
    let priceText = '';

    // Try JSON-LD first (often more stable)
    try {
      const jsonLd = $('script[type="application/ld+json"]');
      jsonLd.each((_, el) => {
        const content = $(el).html();
        if (content) {
          const json = JSON.parse(content);
          // Handle both single object and array of objects
          const products = Array.isArray(json) ? json : [json];
          for (const p of products) {
            if (p['@type'] === 'Product' || p['@type'] === 'Offer') {
              const offer = p.offers?.lowPrice || p.offers?.price || p.price;
              if (offer) {
                priceText = offer.toString();
                console.log(`[Scraper] Found price in JSON-LD: ${priceText}`);
                return false; // break
              }
            }
          }
        }
      });
    } catch (e) {
      console.warn('[Scraper] JSON-LD parse failed, falling back to selectors');
    }

    if (!priceText) {
      if (url.includes('amazon.in')) {
        priceText = $('.a-price-whole').first().text() || $('.a-price .a-offscreen').first().text() || $('#priceblock_ourprice').text() || $('#priceblock_dealprice').text();
      } else if (url.includes('flipkart.com')) {
        priceText = $('.Nx93jA').first().text() || $('._30jeq3').first().text() || $('div[class*="Nx93jA"]').first().text() || $('[data-id="price"]').text();
      } else if (url.includes('karzanddolls.com')) {
        priceText = $('.detail-cover span:first-child').first().text();
      } else if (url.includes('toymarche.com')) {
        priceText = $('.ms-fs-24.font-bold').first().text();
      }
    }

    const sanitized = priceText.replace(/[^0-9]/g, '');
    if (sanitized) {
      price = parseInt(sanitized);
      console.log(`[Scraper] Success! Extracted price: ₹${price} from ${url}`);
    } else {
      console.warn(`[Scraper] Failed to extract price text from ${url}. Raw text found: "${priceText}"`);
      // If it's a known blocking page
      if (data.includes('robot') || data.includes('captcha') || data.includes('security check')) {
        console.error(`[Scraper] Blocked by bot detection on ${url}`);
      }
    }

    return price;
  } catch (error: any) {
    console.error(`[Scraper] Error scraping ${url}:`, error.message);
    return null;
  }
}
