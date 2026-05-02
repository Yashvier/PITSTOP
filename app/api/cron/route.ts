import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { scrapePrice } from '@/lib/scraper';
import { sendPriceAlert } from '@/lib/mail';

export async function GET(request: Request) {
  // Optional: add a secret key check to prevent unauthorized pings
  // const { searchParams } = new URL(request.url);
  // if (searchParams.get('key') !== process.env.CRON_KEY) {
  //   return new Response('Unauthorized', { status: 401 });
  // }

  const items = await prisma.trackedItem.findMany();
  console.log(`[Cron] Found ${items.length} items to update.`);
  const results = [];

  for (const item of items) {
    console.log(`[Cron] Processing item: ${item.name} (${item.query})`);
    const currentPrice = await scrapePrice(item.query); 

    if (currentPrice !== null) {
      console.log(`[Cron] New price for ${item.name}: ₹${currentPrice}`);
      // Save to history
      await prisma.priceHistory.create({
        data: {
          itemId: item.id,
          price: currentPrice,
        },
      });

      // Update last price
      await prisma.trackedItem.update({
        where: { id: item.id },
        data: { lastPrice: currentPrice },
      });

      // Check threshold
      if (currentPrice <= item.threshold) {
        console.log(`[Cron] Threshold met for ${item.name}! Sending alerts.`);
        // Create in-app notification
        await prisma.notification.create({
          data: {
            itemId: item.id,
            message: `Deal Alert: ${item.name} is now ₹${currentPrice}! (Threshold: ₹${item.threshold})`,
          },
        });

        // Send email if enabled
        if (item.emailEnabled && item.targetEmail) {
          try {
            await sendPriceAlert(item.targetEmail, item.name, currentPrice, item.threshold, item.query);
          } catch (e) {
            console.error(`[Cron] Email failed for ${item.name}:`, e);
          }
        }
      }
      
      results.push({ name: item.name, price: currentPrice, alert: currentPrice <= item.threshold });
    } else {
      console.warn(`[Cron] Scrape failed for ${item.name}. Skipping update.`);
    }
  }

  return NextResponse.json({ status: 'ok', results });
}
