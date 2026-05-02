import axios from 'axios';
import * as cheerio from 'cheerio';

async function testScraper(url: string) {
  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      }
    });

    const $ = cheerio.load(data);
    let priceText = '';

    if (url.includes('amazon.in')) {
      priceText = $('.a-price-whole').first().text() || $('.a-price .a-offscreen').first().text();
    } else if (url.includes('flipkart.com')) {
      priceText = $('.Nx93jA').first().text() || $('._30jeq3').first().text() || $('div[class*="Nx93jA"]').first().text();
    }

    const sanitized = priceText.replace(/[^0-9]/g, '');
    const price = sanitized ? parseInt(sanitized) : null;

    console.log(`URL: ${url}`);
    console.log(`Price Text Found: "${priceText}"`);
    console.log(`Sanitized Price: ${price}`);
    
    if (price === null) {
      console.log('DEBUG: HTML snippet for investigation:');
      console.log($.html().substring(0, 1000)); // Print start of HTML
    }
  } catch (error: any) {
    console.error('Error:', error.message);
  }
}

const amazonUrl = 'https://www.amazon.in/Hot-Wheels-Mattel-Car-Multipack/dp/B0037V0YAG/';
const flipkartUrl = 'https://www.flipkart.com/hot-wheels-10-car-pack-assortment-models-may-vary/p/itmdb2e864757c91';

console.log('Testing Amazon...');
testScraper(amazonUrl).then(() => {
  console.log('\nTesting Flipkart...');
  testScraper(flipkartUrl);
});
