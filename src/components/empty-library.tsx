"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { loadSampleLibrary } from "@/lib/actions";
import { useApp } from "./app-state";
import { EmptyState } from "./page-header";
import { Button } from "./ui/button";

export function EmptyLibrary() {
  const { openDialog } = useApp();
  const [loading, startLoading] = useTransition();
  return (
    <EmptyState title="Thư viện đang trống" body="Thêm phim hoặc truyện đầu tiên, hoặc nạp 24 tác phẩm mẫu để xem thử AnimexDeck.">
      <Button variant="primary" onClick={() => openDialog({ name: "item", id: null })}>Thêm tác phẩm</Button>
      <Button
        disabled={loading}
        onClick={() =>
          startLoading(async () => {
            try {
              const result = await loadSampleLibrary();
              if (result.ok) toast(`Đã nạp ${result.data} tác phẩm mẫu`);
              else toast.error(result.error);
            } catch {
              toast.error("Chưa nạp được dữ liệu mẫu. Kiểm tra kết nối rồi thử lại.");
            }
          })
        }
      >
        {loading ? "Đang nạp" : "Nạp dữ liệu mẫu"}
      </Button>
    </EmptyState>
  );
}
