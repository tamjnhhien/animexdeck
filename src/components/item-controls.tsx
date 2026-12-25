"use client";

import { Plus, Star } from "lucide-react";
import { STATUS_LABEL, STATUSES, unitOf, type Item, type Status } from "@/lib/media";
import { canAdvance } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { useApp } from "./app-state";
import { StatusIcon } from "./status-icon";
import { Button } from "./ui/button";

export function BumpButton({ item, compact, className }: { item: Item; compact?: boolean; className?: string }) {
  const { bump } = useApp();
  if (!canAdvance(item)) return null;
  return (
    <Button
      onClick={() => bump(item)}
      aria-label={`Thêm 1 ${unitOf(item.kind)} cho ${item.title}`}
      className={cn("relative z-10 gap-1 px-3 text-accent tabular-nums md:px-2.5", className)}
    >
      <Plus />1{!compact && <span className="hidden xl:inline">{unitOf(item.kind)}</span>}
    </Button>
  );
}

export function StatusSelect({ item }: { item: Item }) {
  const { changeStatus } = useApp();
  return (
    <label className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-hover focus-within:outline-2 focus-within:outline-accent md:size-9">
      <StatusIcon status={item.status} />
      <select
        aria-label={`Trạng thái của ${item.title}`}
        title={STATUS_LABEL[item.status]}
        value={item.status}
        onChange={(event) => changeStatus(item, event.target.value as Status)}
        className="absolute inset-0 appearance-none text-base opacity-0"
      >
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABEL[status]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Rating({ value }: { value: number | null }) {
  if (value === null) return null;
  return (
    <span className="inline-flex items-center gap-1 text-sm tabular-nums" aria-label={`Điểm ${value} trên 10`}>
      <Star aria-hidden className="size-3.5 fill-current text-accent" />
      {value}
    </span>
  );
}

/** Opens the work, and is what J and K move between. Its hit area covers the nearest positioned ancestor. */
export function OpenItem({ item, className }: { item: Item; className?: string }) {
  const { openDialog } = useApp();
  return (
    <button
      type="button"
      data-item={item.id}
      onClick={() => openDialog({ name: "item", id: item.id })}
      title={item.title}
      className={cn("block max-w-full truncate text-left font-medium after:absolute after:inset-0", className)}
    >
      {item.title}
    </button>
  );
}
