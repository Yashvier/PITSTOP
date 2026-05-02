import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  let settings = await prisma.settings.findUnique({
    where: { id: 'default' }
  });

  if (!settings) {
    settings = await prisma.settings.create({
      data: { id: 'default' }
    });
  }

  return NextResponse.json(settings);
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const { emailNotifications, scanFrequency } = body;

  const settings = await prisma.settings.upsert({
    where: { id: 'default' },
    update: { emailNotifications, scanFrequency },
    create: { id: 'default', emailNotifications, scanFrequency },
  });

  return NextResponse.json(settings);
}
