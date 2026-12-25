import type { Metadata } from "next";
import { CollectionList } from "@/components/collections";

export const metadata: Metadata = { title: "Bộ sưu tập" };

export default function CollectionsPage() {
  return <CollectionList />;
}
