"use client";

import { EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <EmptyState title="Trang này chưa tải được" body="Dữ liệu của bạn vẫn an toàn. Thử tải lại; nếu vẫn lỗi, kiểm tra kết nối tới database.">
      <Button variant="primary" onClick={reset}>Tải lại</Button>
    </EmptyState>
  );
}
