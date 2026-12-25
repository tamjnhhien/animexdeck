import type { Metadata } from "next";
import { CollectionBoard } from "@/components/collections";
import { db } from "@/lib/db";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await db.collection.findUnique({ where: { id: (await params).id }, select: { name: true } });
  return { title: collection?.name ?? "Bộ sưu tập" };
}

export default async function CollectionPage({ params }: Props) {
  return <CollectionBoard id={(await params).id} />;
}
