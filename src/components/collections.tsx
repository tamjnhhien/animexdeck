"use client";

import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteCollection, setCollectionItems } from "@/lib/actions";
import { FORMAT_LABEL, type Item } from "@/lib/media";
import { fold } from "@/lib/utils";
import { useApp } from "./app-state";
import { Cover } from "./cover";
import { Markdown } from "./markdown";
import { BumpButton, OpenItem, Rating } from "./item-controls";
import { EmptyState, PageHeader } from "./page-header";
import { ProgressFrames, ProgressText } from "./progress-frames";
import { Button } from "./ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "./ui/dialog";
import { Input } from "./ui/field";

const OFFLINE = "Chưa lưu được thay đổi. Kiểm tra kết nối rồi thử lại.";

export function CollectionList() {
  const { items, collections, openDialog } = useApp();
  const create = () => openDialog({ name: "collection", id: null });
  return (
    <>
      <PageHeader title="Bộ sưu tập">
        {collections.length > 0 && <Button variant="primary" onClick={create}><Plus /> Tạo bộ sưu tập</Button>}
      </PageHeader>
      {collections.length === 0 ? (
        <EmptyState title="Chưa có bộ sưu tập" body="Gom các tác phẩm có chung phong cách, chủ đề hoặc cảm hứng vào một chỗ.">
          <Button variant="primary" onClick={create}>Tạo bộ sưu tập</Button>
        </EmptyState>
      ) : (
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => {
            const members = items.filter((item) => item.collectionIds.includes(collection.id));
            return (
              <li key={collection.id} className="group relative">
                <CoverStrip items={members} />
                <h2 className="mt-3 font-semibold">
                  <Link href={`/collections/${collection.id}`} className="group-hover:text-accent after:absolute after:inset-0">{collection.name}</Link>
                </h2>
                <p className="line-clamp-2 text-sm text-muted">{collection.description}</p>
                <p className="mt-1 text-sm text-muted">{members.length} tác phẩm</p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/** Covers cut into slanted comic panels. */
function CoverStrip({ items }: { items: Item[] }) {
  const shown = items.slice(0, 4);
  if (shown.length === 0) return <div className="h-36 rounded-md border border-dashed" />;
  return (
    <div className="flex h-36 overflow-hidden rounded-md">
      {shown.map((item, i) => {
        const left = i === 0 ? "0% 0%, 0% 100%" : "14% 0%, 0% 100%";
        const [bottomRight, topRight] = i === shown.length - 1 ? ["100% 100%", "100% 0%"] : ["86% 100%", "100% 0%"];
        const [topLeft, bottomLeft] = left.split(", ");
        return (
          <div key={item.id} className="min-w-0 flex-1" style={{ marginLeft: i === 0 ? 0 : "-2.5%", clipPath: `polygon(${topLeft}, ${topRight}, ${bottomRight}, ${bottomLeft})` }}>
            <Cover item={item} className="aspect-auto size-full rounded-none" />
          </div>
        );
      })}
    </div>
  );
}

export function CollectionBoard({ id }: { id: string }) {
  const { items, collections, openDialog } = useApp();
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, startTransition] = useTransition();
  const collection = collections.find((entry) => entry.id === id);

  if (!collection) {
    return (
      <EmptyState title="Không tìm thấy bộ sưu tập" body="Bộ sưu tập này có thể đã bị xóa.">
        <Button asChild variant="primary"><Link href="/collections">Xem các bộ sưu tập</Link></Button>
      </EmptyState>
    );
  }
  const members = items.filter((item) => item.collectionIds.includes(id));

  return (
    <>
      <Link href="/collections" className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-md px-2 text-sm text-muted hover:text-ink md:h-9">
        <ArrowLeft aria-hidden className="size-4" /> Bộ sưu tập
      </Link>
      <PageHeader title={collection.name}>
        <Button variant="ghost" size="icon" aria-label="Sửa bộ sưu tập" onClick={() => openDialog({ name: "collection", id })}><Pencil /></Button>
        <Button variant="ghost" size="icon" aria-label="Xóa bộ sưu tập" onClick={() => setDeleting(true)}><Trash2 /></Button>
        <Button variant="primary" onClick={() => setPicking(true)}><Plus /> Chọn tác phẩm</Button>
      </PageHeader>
      {collection.description && <p className="-mt-3 mb-6 max-w-prose text-muted">{collection.description}</p>}

      {members.length === 0 ? (
        <EmptyState title="Bộ sưu tập đang trống" body="Chọn tác phẩm từ thư viện để bắt đầu bảng cảm hứng này.">
          <Button variant="primary" onClick={() => setPicking(true)}>Chọn tác phẩm</Button>
        </EmptyState>
      ) : (
        <ul className="gap-5 sm:columns-2 xl:columns-3">
          {members.map((item) => (
            <li key={item.id} className="relative mb-5 break-inside-avoid overflow-hidden rounded-lg border bg-surface hover:border-muted/50">
              <Cover item={item} className="aspect-[16/9] w-full rounded-none" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <OpenItem item={item} className="whitespace-normal" />
                  <Rating value={item.rating} />
                </div>
                <p className="text-sm text-muted">{FORMAT_LABEL[item.format]}{item.creator && `, ${item.creator}`}</p>
                {item.note && <div className="mt-3 [&_a]:relative [&_a]:z-10"><Markdown>{item.note}</Markdown></div>}
                <div className="mt-3 flex min-h-11 items-center justify-between gap-2 md:min-h-9">
                  <ProgressText item={item} />
                  <BumpButton item={item} />
                </div>
                <ProgressFrames item={item} className="mt-1" />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={picking} onOpenChange={setPicking}>
        {picking && (
          <DialogContent title="Chọn tác phẩm" className="sm:max-w-md">
            <Picker collectionId={id} selected={members.map((item) => item.id)} onDone={() => setPicking(false)} />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent title="Xóa bộ sưu tập?" className="sm:max-w-md">
          <DialogBody className="text-sm">
            <strong>{collection.name}</strong> sẽ bị xóa. Các tác phẩm bên trong vẫn còn trong thư viện.
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setDeleting(false)}>Giữ lại</Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() =>
                startTransition(async () => {
                  try {
                    const result = await deleteCollection(id);
                    if (!result.ok) {
                      toast.error(result.error);
                      return;
                    }
                    toast(`Đã xóa ${collection.name}`);
                    router.push("/collections");
                  } catch {
                    toast.error(OFFLINE);
                  }
                })
              }
            >
              Xóa bộ sưu tập
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Picker({ collectionId, selected, onDone }: { collectionId: string; selected: string[]; onDone: () => void }) {
  const { items } = useApp();
  const [chosen, setChosen] = useState(() => new Set(selected));
  const [query, setQuery] = useState("");
  const [saving, startSaving] = useTransition();
  const shown = useMemo(() => items.filter((item) => fold(`${item.title} ${item.creator ?? ""}`).includes(fold(query.trim()))), [items, query]);

  const toggle = (id: string) =>
    setChosen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <>
      <div className="border-b px-5 py-3">
        <Input type="search" aria-label="Tìm tác phẩm" placeholder="Tìm tác phẩm" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <DialogBody className="px-3 py-2">
        {shown.length === 0 && <p className="py-8 text-center text-sm text-muted">Không có tác phẩm nào khớp.</p>}
        {shown.map((item) => (
          <label key={item.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-2 text-sm hover:bg-hover">
            <input type="checkbox" className="size-4 accent-accent" checked={chosen.has(item.id)} onChange={() => toggle(item.id)} />
            <Cover item={item} className="w-6" />
            <span className="min-w-0 flex-1 truncate">{item.title}</span>
            <span className="text-xs text-muted">{FORMAT_LABEL[item.format]}</span>
          </label>
        ))}
      </DialogBody>
      <DialogFooter>
        <span className="mr-auto text-sm text-muted">Đã chọn {chosen.size}</span>
        <Button onClick={onDone}>Hủy</Button>
        <Button
          variant="primary"
          disabled={saving}
          onClick={() =>
            startSaving(async () => {
              try {
                const result = await setCollectionItems(collectionId, [...chosen]);
                if (result.ok) onDone();
                else toast.error(result.error);
              } catch {
                toast.error(OFFLINE);
              }
            })
          }
        >
          {saving ? "Đang lưu" : "Lưu lựa chọn"}
        </Button>
      </DialogFooter>
    </>
  );
}
