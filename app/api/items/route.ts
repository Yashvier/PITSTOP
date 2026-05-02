import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const items = await prisma.trackedItem.findMany({
    include: {
      history: {
        orderBy: { timestamp: 'desc' },
        take: 10,
      },
      notifications: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(items);
}

import { scrapePrice } from '@/lib/scraper';

export async function POST(request: Request) {
  const body = await request.json();
  const { name, url, threshold, targetEmail, emailEnabled } = body;

  // Perform initial scrape
  const initialPrice = await scrapePrice(url);

  const item = await prisma.trackedItem.create({
    data: {
      name,
      query: url,
      threshold: parseFloat(threshold),
      targetEmail,
      emailEnabled,
      lastPrice: initialPrice,
    },
  });

  if (initialPrice) {
    await prisma.priceHistory.create({
      data: {
        itemId: item.id,
        price: initialPrice,
      },
    });
  }

  return NextResponse.json(item);
}
