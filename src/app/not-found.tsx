import Link from "next/link";
import { EmptyState } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <EmptyState title="Không tìm thấy trang" body="Đường dẫn có thể đã đổi hoặc mục này đã bị xóa.">
      <Button asChild variant="primary"><Link href="/library">Tới thư viện</Link></Button>
    </EmptyState>
  );
}
