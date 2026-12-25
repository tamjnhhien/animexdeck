"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { saveCollection } from "@/lib/actions";
import type { CollectionSummary } from "@/lib/media";
import { useApp } from "./app-state";
import { Button } from "./ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "./ui/dialog";
import { Field, Input, Textarea } from "./ui/field";

export function CollectionDialog() {
  const { collections, dialog, openDialog } = useApp();
  const target = dialog?.name === "collection" ? dialog : null;
  const collection = collections.find((entry) => entry.id === target?.id);

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && openDialog(null)}>
      {target && (
        <DialogContent title={collection ? "Sửa bộ sưu tập" : "Tạo bộ sưu tập"}>
          <CollectionForm key={target.id} collection={collection} onDone={() => openDialog(null)} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function CollectionForm({ collection, onDone }: { collection?: CollectionSummary; onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(collection?.name ?? "");
  const [description, setDescription] = useState(collection?.description ?? "");
  const [error, setError] = useState<{ name?: string; description?: string }>({});
  const [saving, startSaving] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    startSaving(async () => {
      try {
        const result = await saveCollection(collection?.id ?? null, { name, description });
        if (!result.ok) {
          setError(result.fields ?? { name: result.error });
          return;
        }
        toast(collection ? `Đã lưu ${name.trim()}` : `Đã tạo ${name.trim()}`);
        onDone();
        if (!collection) router.push(`/collections/${result.data}`);
      } catch {
        toast.error("Chưa lưu được thay đổi. Kiểm tra kết nối rồi thử lại.");
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-col">
      <DialogBody className="space-y-4">
        <Field label="Tên" htmlFor="collection-name" error={error.name}>
          <Input id="collection-name" autoFocus autoComplete="off" value={name} aria-invalid={error.name ? true : undefined} onChange={(e) => setName(e.target.value)} placeholder="Top Animation Art Style" />
        </Field>
        <Field label="Mô tả" htmlFor="collection-description" error={error.description}>
          <Textarea id="collection-description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </DialogBody>
      <DialogFooter>
        <Button onClick={onDone}>Hủy</Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Đang lưu" : collection ? "Lưu thay đổi" : "Tạo bộ sưu tập"}
        </Button>
      </DialogFooter>
    </form>
  );
}
