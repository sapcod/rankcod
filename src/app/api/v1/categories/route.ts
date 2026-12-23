import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { INITIAL_CATEGORIES } from "@/data/catalog";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true, parentId: null },
      include: { children: { where: { isActive: true }, orderBy: { displayOrder: "asc" } } },
      orderBy: { displayOrder: "asc" },
    });
    return NextResponse.json({ categories, source: "database" });
  } catch {
    return NextResponse.json({ categories: INITIAL_CATEGORIES, source: "catalog" });
  }
}
