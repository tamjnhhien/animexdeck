"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { saveItem } from "@/lib/actions";
import { FORMAT_LABEL, FORMATS_BY_KIND, KIND_LABEL, KINDS, kindOf, STATUS_LABEL, STATUSES, unitOf, type Format, type Item } from "@/lib/media";
import { itemSchema } from "@/lib/schemas";
import { useApp } from "./app-state";
import { Cover } from "./cover";
import { Markdown } from "./markdown";
import { Button } from "./ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "./ui/dialog";
import { Field, Input, Segmented, Select, Textarea } from "./ui/field";

export function ItemDialog() {
  const { items, dialog, openDialog } = useApp();
  const target = dialog?.name === "item" ? dialog : null;
  const item = target?.id ? items.find((entry) => entry.id === target.id) : undefined;
  const open = target !== null && (target.id === null || item !== undefined);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && openDialog(null)}>
      {open && (
        <DialogContent title={item ? item.title : "Thêm tác phẩm"} className="sm:max-w-2xl">
          <ItemForm key={item?.id ?? "new"} item={item} collectionId={target.collectionId} onDone={() => openDialog(null)} />
        </DialogContent>
      )}
    </Dialog>
  );
}

const toNumber = (value: string) => (value.trim() === "" ? null : Number(value));

const splitLabels = (value: string) => value.split(",").map((label) => label.trim()).filter(Boolean);

function ItemForm({ item, collectionId, onDone }: { item?: Item; collectionId?: string; onDone: () => void }) {
  const { collections, remove } = useApp();
  const [form, setForm] = useState({
    title: item?.title ?? "",
    originalTitle: item?.originalTitle ?? "",
    format: item?.format ?? ("ANIME" as Format),
    status: item?.status ?? "PLANNED",
    progress: String(item?.progress ?? 0),
    total: String(item?.total ?? ""),
    rating: String(item?.rating ?? ""),
    creator: item?.creator ?? "",
    year: String(item?.year ?? ""),
    genres: item?.genres.join(", ") ?? "",
    tags: item?.tags.join(", ") ?? "",
    coverUrl: item?.coverUrl ?? "",
    note: item?.note ?? "",
  });
  const [inCollections, setInCollections] = useState(item?.collectionIds ?? (collectionId ? [collectionId] : []));
  const [noteMode, setNoteMode] = useState<"read" | "write">(item?.note ? "read" : "write");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [saving, startSaving] = useTransition();
  const unit = unitOf(kindOf(form.format));

  const bind = (name: keyof typeof form) => ({
    id: `item-${name}`,
    name,
    value: form[name],
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `item-${name}-error` : undefined,
    onChange: (event: { target: { value: string } }) => setForm((current) => ({ ...current, [name]: event.target.value })),
  });

  function showErrors(fields: Record<string, string>) {
    setErrors(fields);
    const first = Object.keys(fields)[0];
    if (first === "note") setNoteMode("write");
    requestAnimationFrame(() => document.getElementById(`item-${first}`)?.focus());
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = {
      ...form,
      progress: toNumber(form.progress) ?? 0,
      total: toNumber(form.total),
      rating: toNumber(form.rating),
      year: toNumber(form.year),
      genres: splitLabels(form.genres),
      tags: splitLabels(form.tags),
    };
    const parsed = itemSchema.safeParse(input);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
      showErrors(fields);
      return;
    }
    startSaving(async () => {
      try {
        const result = await saveItem(item?.id ?? null, input, inCollections);
        if (result.ok) {
          toast(item ? `Đã lưu ${parsed.data.title}` : `Đã thêm ${parsed.data.title}`);
          onDone();
        } else if (result.fields) showErrors(result.fields);
        else toast.error(result.error);
      } catch {
        toast.error("Chưa lưu được thay đổi. Kiểm tra kết nối rồi thử lại.");
      }
    });
  }

  if (item && confirming) {
    return (
      <>
        <DialogBody>
          <p className="text-sm">
            Xóa <strong>{item.title}</strong> cùng tiến độ và ghi chú? Không thể hoàn tác.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button onClick={() => setConfirming(false)}>Giữ lại</Button>
          <Button variant="danger" autoFocus onClick={() => { remove(item); onDone(); }}>
            Xóa tác phẩm
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <DialogBody className="space-y-5">
        <div className="flex gap-4">
          <Cover
            item={{
              title: form.title,
              genres: splitLabels(form.genres),
              coverUrl: form.coverUrl.startsWith("https://") ? form.coverUrl : null,
            }}
            className="hidden w-28 self-start sm:block"
          />
          <div className="grid min-w-0 flex-1 grid-cols-2 gap-4">
            <Field label="Tên" htmlFor="item-title" error={errors.title} className="col-span-2">
              <Input {...bind("title")} autoFocus={!item} autoComplete="off" />
            </Field>
            <Field label="Loại" htmlFor="item-format" error={errors.format}>
              <Select {...bind("format")}>
                {KINDS.map((kind) => (
                  <optgroup key={kind} label={KIND_LABEL[kind]}>
                    {FORMATS_BY_KIND[kind].map((format) => (
                      <option key={format} value={format}>{FORMAT_LABEL[format]}</option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </Field>
            <Field label="Trạng thái" htmlFor="item-status" error={errors.status}>
              <Select {...bind("status")}>
                {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
              </Select>
            </Field>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label={kindOf(form.format) === "ANIMATION" ? "Đã xem" : "Đã đọc"} htmlFor="item-progress" error={errors.progress}>
            <Input {...bind("progress")} inputMode="numeric" />
          </Field>
          <Field label={`Tổng số ${unit}`} htmlFor="item-total" error={errors.total}>
            <Input {...bind("total")} inputMode="numeric" placeholder="Đang ra" />
          </Field>
          <Field label="Điểm" htmlFor="item-rating" error={errors.rating}>
            <Select {...bind("rating")}>
              <option value="">Chưa chấm</option>
              {Array.from({ length: 10 }, (_, i) => 10 - i).map((score) => <option key={score} value={score}>{score}</option>)}
            </Select>
          </Field>
          <Field label="Năm" htmlFor="item-year" error={errors.year}>
            <Input {...bind("year")} inputMode="numeric" />
          </Field>
        </div>

        <div className="space-y-1.5">
          <div className="flex min-h-9 items-center justify-between">
            <label htmlFor="item-note" className="text-sm font-medium">Ghi chú</label>
            <Segmented
              label="Chế độ ghi chú"
              value={noteMode}
              onChange={setNoteMode}
              options={[{ value: "write", label: "Viết" }, { value: "read", label: "Xem" }]}
            />
          </div>
          {noteMode === "write" ? (
            <Textarea {...bind("note")} rows={6} placeholder="Dùng được Markdown: **đậm**, - danh sách, ## tiêu đề" />
          ) : (
            <div className="min-h-28 rounded-md border bg-paper px-3 py-2.5">
              {form.note.trim() ? <Markdown>{form.note}</Markdown> : <p className="text-sm text-muted">Chưa có ghi chú.</p>}
            </div>
          )}
          {errors.note && <p id="item-note-error" role="alert" className="text-sm text-danger">{errors.note}</p>}
        </div>

        {collections.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Bộ sưu tập</legend>
            <div className="flex flex-wrap gap-2">
              {collections.map((collection) => (
                <label
                  key={collection.id}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm has-checked:border-accent has-checked:bg-wash has-focus-visible:outline-2 has-focus-visible:outline-accent md:min-h-9"
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-accent outline-none"
                    checked={inCollections.includes(collection.id)}
                    onChange={(event) =>
                      setInCollections((current) =>
                        event.target.checked ? [...current, collection.id] : current.filter((entry) => entry !== collection.id),
                      )
                    }
                  />
                  {collection.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Studio hoặc tác giả" htmlFor="item-creator" error={errors.creator}>
            <Input {...bind("creator")} autoComplete="off" />
          </Field>
          <Field label="Tên gốc" htmlFor="item-originalTitle" error={errors.originalTitle}>
            <Input {...bind("originalTitle")} autoComplete="off" />
          </Field>
          <Field label="Thể loại" htmlFor="item-genres" error={errors.genres} hint="Cách nhau bằng dấu phẩy">
            <Input {...bind("genres")} autoComplete="off" placeholder="Fantasy, Drama" />
          </Field>
          <Field label="Thẻ" htmlFor="item-tags" error={errors.tags} hint="Nhãn riêng của bạn, cách nhau bằng dấu phẩy">
            <Input {...bind("tags")} autoComplete="off" placeholder="xem lại, bản in" />
          </Field>
          <Field label="Ảnh bìa" htmlFor="item-coverUrl" error={errors.coverUrl} hint="Để trống sẽ dùng bìa AnimexDeck tự vẽ">
            <Input {...bind("coverUrl")} type="url" inputMode="url" autoComplete="off" placeholder="https://" />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        {item && (
          <Button variant="ghost" size="icon" className="mr-auto" aria-label="Xóa tác phẩm" onClick={() => setConfirming(true)}>
            <Trash2 />
          </Button>
        )}
        <Button onClick={onDone}>Hủy</Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Đang lưu" : item ? "Lưu thay đổi" : "Thêm tác phẩm"}
        </Button>
      </DialogFooter>
    </form>
  );
}
