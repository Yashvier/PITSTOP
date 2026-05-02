import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const notifications = await prisma.notification.findMany({
    where: { isRead: false },
    include: { item: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(notifications);
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const { id } = body;
  await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
  return NextResponse.json({ success: true });
}
