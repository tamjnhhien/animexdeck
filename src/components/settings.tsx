"use client";

import { Download, FileUp, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { importLibrary } from "@/lib/actions";
import { useMounted } from "@/lib/hooks";
import { FORMAT_LABEL, STATUS_LABEL } from "@/lib/media";
import { ImportFileError, itemKey, parseImport, type ParsedImport } from "@/lib/transfer";
import { useApp } from "./app-state";
import { PageHeader } from "./page-header";
import { Button } from "./ui/button";
import { Segmented } from "./ui/field";

// Leaves room under the 4 MB server action limit for JSON overhead.
const MAX_FILE_BYTES = 3_000_000;
const PREVIEW_ROWS = 50;

export function SettingsView() {
  const { items, collections, openDialog } = useApp();
  const mounted = useMounted();
  const { theme, setTheme } = useTheme();

  return (
    <div className="max-w-3xl">
      <PageHeader title="Cài đặt" />

      <Section title="Giao diện" body="Lựa chọn được lưu trên trình duyệt này.">
        <Segmented
          label="Giao diện"
          value={mounted ? (theme ?? "system") : "system"}
          onChange={setTheme}
          options={[
            { value: "system", label: "Hệ thống", icon: <Monitor /> },
            { value: "light", label: "Sáng", icon: <Sun /> },
            { value: "dark", label: "Tối", icon: <Moon /> },
          ]}
        />
      </Section>

      <Section
        title="Xuất dữ liệu"
        body={`${items.length} tác phẩm kèm ghi chú và ${collections.length} bộ sưu tập. JSON giữ đủ mọi thứ; CSV mở được bằng Excel nhưng không có mô tả bộ sưu tập. Muốn xuất một phần, lọc trong Thư viện rồi bấm JSON hoặc CSV. Lịch sử hoạt động không nằm trong file.`}
      >
        <div className="flex flex-wrap gap-2">
          <Button asChild><a href="/api/export?format=json" download><Download /> Xuất JSON</a></Button>
          <Button asChild><a href="/api/export?format=csv" download><Download /> Xuất CSV</a></Button>
        </div>
      </Section>

      <Section title="Nhập dữ liệu" body="Chọn file .json hoặc .csv theo định dạng của AnimexDeck. Bạn xem trước nội dung, mục lỗi và công thức bảng tính bị loại ra, rồi mới lưu.">
        <Importer />
      </Section>

      <Section title="Phím tắt" body="Thao tác nhanh không cần rời bàn phím.">
        <Button onClick={() => openDialog({ name: "shortcuts" })}>Xem phím tắt</Button>
      </Section>
    </div>
  );
}

function Section({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <section className="border-t py-6">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 mb-4 max-w-prose text-sm text-muted">{body}</p>
      {children}
    </section>
  );
}

function Importer() {
  const { items } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; parsed: ParsedImport } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onDuplicate, setOnDuplicate] = useState<"update" | "skip">("update");
  const [saving, startSaving] = useTransition();

  async function read(chosen: File | undefined) {
    setFile(null);
    setError(null);
    if (!chosen) return;
    const format = chosen.name.toLowerCase().match(/\.(json|csv)$/)?.[1] as "json" | "csv" | undefined;
    if (!format) return setError("Chỉ nhập được file .json hoặc .csv.");
    if (chosen.size > MAX_FILE_BYTES) return setError("File lớn hơn 3 MB. Tách thành nhiều file nhỏ rồi nhập lần lượt.");
    try {
      setFile({ name: chosen.name, parsed: parseImport(await chosen.text(), format) });
    } catch (cause) {
      setError(cause instanceof ImportFileError ? cause.message : "Không đọc được file này.");
    }
  }

  const existing = new Set(items.map(itemKey));
  const rows = file?.parsed.rows ?? [];
  const duplicates = rows.filter((row) => existing.has(itemKey(row.item))).length;
  const added = rows.length - duplicates;
  const willSave = added + (onDuplicate === "update" ? duplicates : 0);

  function save() {
    if (!file) return;
    startSaving(async () => {
      try {
        const result = await importLibrary({ rows, collections: file.parsed.collections, onDuplicate });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast(`Đã thêm ${result.data.created}, cập nhật ${result.data.updated} tác phẩm`);
        setFile(null);
      } catch {
        toast.error("Chưa nhập được dữ liệu. Thư viện vẫn giữ nguyên, bạn có thể thử lại.");
      }
    });
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept=".json,.csv,application/json,text/csv"
        aria-label="File cần nhập"
        className="hidden"
        onChange={(event) => {
          void read(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <Button onClick={() => input.current?.click()}><FileUp /> {file ? "Chọn file khác" : "Chọn file"}</Button>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}

      {file && (
        <div className="mt-5 rounded-lg border bg-surface">
          <div className="border-b px-4 py-3">
            <h3 className="font-medium break-words">{file.name}</h3>
            <p role="status" className="text-sm text-muted">
              {added} tác phẩm mới, {duplicates} đã có trong thư viện, {file.parsed.errors.length} mục lỗi
            </p>
          </div>

          {file.parsed.errors.length > 0 && (
            <div className="border-b px-4 py-3">
              <h4 className="text-sm font-medium text-danger">Các mục này sẽ bị bỏ qua</h4>
              <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto text-sm">
                {file.parsed.errors.slice(0, PREVIEW_ROWS).map((entry) => (
                  <li key={entry.row}>Mục {entry.row}, {entry.title}: <span className="text-muted">{entry.messages.join("; ")}</span></li>
                ))}
              </ul>
            </div>
          )}

          {rows.length > 0 && (
            <ul className="max-h-72 divide-y overflow-y-auto">
              {rows.slice(0, PREVIEW_ROWS).map(({ item }) => {
                const exists = existing.has(itemKey(item));
                return (
                  <li key={itemKey(item)} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.title}</span>
                      <span className="text-muted">{FORMAT_LABEL[item.format]}, {STATUS_LABEL[item.status]}, {item.progress}{item.total !== null && `/${item.total}`}</span>
                    </span>
                    <span className="shrink-0 text-muted">{exists ? (onDuplicate === "update" ? "Cập nhật" : "Bỏ qua") : "Thêm mới"}</span>
                  </li>
                );
              })}
              {rows.length > PREVIEW_ROWS && <li className="px-4 py-2 text-sm text-muted">Và {rows.length - PREVIEW_ROWS} tác phẩm khác.</li>}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t px-4 py-3">
            {duplicates > 0 && (
              <Segmented
                label="Khi tác phẩm đã có"
                value={onDuplicate}
                onChange={setOnDuplicate}
                options={[{ value: "update", label: "Cập nhật mục đã có" }, { value: "skip", label: "Giữ mục đã có" }]}
              />
            )}
            <div className="ml-auto flex gap-2">
              <Button onClick={() => setFile(null)}>Hủy</Button>
              <Button variant="primary" disabled={saving || willSave === 0} onClick={save}>
                {saving ? "Đang nhập" : `Nhập ${willSave} tác phẩm`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
