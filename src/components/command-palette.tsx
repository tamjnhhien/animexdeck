"use client";

import * as Primitive from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { BookOpen, ChartNoAxesColumn, Images, Keyboard, Plus, Settings, Shapes, SunMoon, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { FORMAT_LABEL, KIND_LABEL, KINDS, STATUS_LABEL, STATUSES } from "@/lib/media";
import { libraryStats } from "@/lib/stats";
import { fold } from "@/lib/utils";
import { useApp } from "./app-state";
import { Cover } from "./cover";
import { ProgressText } from "./progress-frames";
import { StatusIcon } from "./status-icon";
import { useToggleTheme } from "./theme";
import { DialogOverlay } from "./ui/dialog";

export function CommandPalette() {
  const { dialog, openDialog } = useApp();
  return (
    <Primitive.Root open={dialog?.name === "palette"} onOpenChange={(open) => !open && openDialog(null)}>
      <Primitive.Portal>
        <DialogOverlay />
        <Primitive.Content
          aria-describedby={undefined}
          className="animate-fade fixed inset-x-3 top-3 z-50 mx-auto max-w-xl overflow-hidden rounded-xl border bg-surface shadow-xl outline-none sm:top-[12dvh]"
        >
          <Primitive.Title className="sr-only">Bảng lệnh</Primitive.Title>
          <PaletteBody />
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

/** Every typed word has to appear somewhere in the entry; titles that start with it come first. */
function score(value: string, search: string, keywords: string[] = []) {
  const words = fold(search).split(/\s+/).filter(Boolean);
  const label = fold(keywords[0] ?? value);
  const text = fold(keywords.join(" "));
  if (!words.every((word) => text.includes(word))) return 0;
  const query = words.join(" ");
  if (label.startsWith(query)) return 1;
  return label.includes(query) ? 0.8 : 0.5;
}

function PaletteBody() {
  const { items, collections, openDialog } = useApp();
  const router = useRouter();
  const toggleTheme = useToggleTheme();
  const [search, setSearch] = useState("");
  const { genres, tags } = useMemo(() => libraryStats(items), [items]);

  const go = (href: string) => {
    openDialog(null);
    router.push(href);
  };
  const filter = (params: Record<string, string>) => go(`/library?${new URLSearchParams(params)}`);

  return (
    <Command label="Bảng lệnh" filter={score} loop>
      <Command.Input
        autoFocus
        value={search}
        onValueChange={setSearch}
        placeholder="Tìm tác phẩm hoặc lệnh"
        className="h-14 w-full border-b bg-transparent px-4 text-base outline-none placeholder:text-muted"
      />
      <Command.List className="max-h-[min(26rem,60dvh)] overflow-y-auto overscroll-contain p-2 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted">Không có kết quả cho “{search}”.</Command.Empty>

        <Command.Group heading="Lệnh">
          <Entry id="add" label="Thêm tác phẩm" more="new add moi" icon={<Plus />} hint="N" onSelect={() => openDialog({ name: "item", id: null })} />
          <Entry id="add-collection" label="Tạo bộ sưu tập" more="new collection" icon={<Images />} onSelect={() => openDialog({ name: "collection", id: null })} />
          <Entry id="theme" label="Đổi giao diện sáng hoặc tối" more="theme dark light mode" icon={<SunMoon />} hint="Shift D" onSelect={() => { toggleTheme(); openDialog(null); }} />
          <Entry id="shortcuts" label="Xem phím tắt" more="keyboard shortcuts help" icon={<Keyboard />} hint="?" onSelect={() => openDialog({ name: "shortcuts" })} />
        </Command.Group>

        <Command.Group heading="Tác phẩm">
          {items.map((item) => (
            <Entry
              key={item.id}
              id={item.id}
              label={item.title}
              more={[item.originalTitle, item.creator, FORMAT_LABEL[item.format], STATUS_LABEL[item.status], ...item.genres, ...item.tags].join(" ")}
              icon={<Cover item={item} className="w-5" />}
              hint={<ProgressText item={item} className="text-xs" />}
              onSelect={() => openDialog({ name: "item", id: item.id })}
            />
          ))}
        </Command.Group>

        <Command.Group heading="Lọc thư viện">
          {STATUSES.map((status) => (
            <Entry key={status} id={status} label={STATUS_LABEL[status]} more={`loc trang thai status ${status}`} icon={<StatusIcon status={status} />} onSelect={() => filter({ status })} />
          ))}
          {KINDS.map((kind) => (
            <Entry key={kind} id={kind} label={KIND_LABEL[kind]} more="loc filter" icon={<BookOpen />} onSelect={() => filter({ kind })} />
          ))}
          {genres.map(({ name, count }) => (
            <Entry key={name} id={`genre-${name}`} label={name} more="loc the loai genre" icon={<Shapes />} hint={count} onSelect={() => filter({ genre: name })} />
          ))}
          {tags.map(({ name, count }) => (
            <Entry key={name} id={`tag-${name}`} label={name} more="loc the tag" icon={<Tag />} hint={count} onSelect={() => filter({ tag: name })} />
          ))}
        </Command.Group>

        <Command.Group heading="Đi tới">
          <Entry id="go-dashboard" label="Dashboard" more="di toi tong quan" icon={<ChartNoAxesColumn />} hint="G D" onSelect={() => go("/")} />
          <Entry id="go-library" label="Thư viện" more="di toi library" icon={<BookOpen />} hint="G L" onSelect={() => go("/library")} />
          <Entry id="go-settings" label="Cài đặt" more="di toi settings export import xuat nhap du lieu" icon={<Settings />} hint="G S" onSelect={() => go("/settings")} />
          {collections.map((collection) => (
            <Entry key={collection.id} id={collection.id} label={collection.name} more="bo suu tap collection" icon={<Images />} onSelect={() => go(`/collections/${collection.id}`)} />
          ))}
        </Command.Group>
      </Command.List>
    </Command>
  );
}

function Entry({ id, label, more, icon, hint, onSelect }: { id: string; label: string; more: string; icon: ReactNode; hint?: ReactNode; onSelect: () => void }) {
  return (
    <Command.Item
      value={id}
      keywords={[label, more]}
      onSelect={onSelect}
      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2.5 text-sm data-[selected=true]:bg-wash md:min-h-9 [&>svg]:shrink-0 [&>svg:not(.block)]:size-4 [&>svg:not(.block)]:text-muted"
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint !== undefined && <span className="text-xs text-muted">{hint}</span>}
    </Command.Item>
  );
}
