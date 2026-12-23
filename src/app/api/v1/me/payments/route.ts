import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const payments = await prisma.paymentOrder.findMany({
      where: { userId: user.id },
      include: {
        quote: true,
        invoice: true,
        refunds: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ payments });
  } catch {
    return NextResponse.json({ error: "Database unavailable.", payments: [] }, { status: 503 });
  }
}
