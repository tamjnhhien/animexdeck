import type { Metadata } from "next";
import { Suspense } from "react";
import { Library } from "@/components/library";

export const metadata: Metadata = { title: "Thư viện" };

export default function LibraryPage() {
  return (
    <Suspense>
      <Library />
    </Suspense>
  );
}
