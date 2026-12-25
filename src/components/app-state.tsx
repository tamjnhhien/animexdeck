"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { advanceItem, deleteItem, restoreProgress, setItemStatus, type ActionResult } from "@/lib/actions";
import { STATUS_LABEL, unitOf, type CollectionSummary, type Item, type Status } from "@/lib/media";
import { advance, canAdvance, withStatus } from "@/lib/progress";

type Change =
  | { type: "advance"; id: string }
  | { type: "patch"; id: string; patch: Partial<Item> }
  | { type: "remove"; id: string };

function reduce(items: Item[], change: Change): Item[] {
  if (change.type === "remove") return items.filter((item) => item.id !== change.id);
  return items.map((item) => {
    if (item.id !== change.id) return item;
    if (change.type === "patch") return { ...item, ...change.patch };
    return canAdvance(item) ? { ...item, ...advance(item) } : item;
  });
}

type OpenDialog =
  | { name: "palette" }
  | { name: "shortcuts" }
  | { name: "item"; id: string | null; collectionId?: string }
  | { name: "collection"; id: string | null }
  | null;

type AppState = {
  items: Item[];
  collections: CollectionSummary[];
  bump: (item: Item) => void;
  changeStatus: (item: Item, status: Status) => void;
  remove: (item: Item) => void;
  dialog: OpenDialog;
  openDialog: (dialog: OpenDialog) => void;
};

const AppContext = createContext<AppState | null>(null);

export function useApp() {
  const state = useContext(AppContext);
  if (!state) throw new Error("useApp must be used inside AppProvider");
  return state;
}

/** Holds the library for every page. Changes show immediately and roll back if saving fails. */
export function AppProvider({
  items: savedItems,
  collections,
  children,
}: {
  items: Item[];
  collections: CollectionSummary[];
  children: ReactNode;
}) {
  const [items, applyChange] = useOptimistic(savedItems, reduce);
  const [, startTransition] = useTransition();
  const [dialog, openDialog] = useState<OpenDialog>(null);

  const mutate = useCallback(
    (change: Change, save: () => Promise<ActionResult>, onSaved?: () => void) => {
      startTransition(async () => {
        applyChange(change);
        try {
          const result = await save();
          if (result.ok) onSaved?.();
          else toast.error(result.error);
        } catch {
          toast.error("Chưa lưu được thay đổi. Kiểm tra kết nối rồi thử lại.");
        }
      });
    },
    [applyChange],
  );

  const bump = useCallback(
    (item: Item) => {
      if (!canAdvance(item)) return;
      const previous = { progress: item.progress, status: item.status };
      const next = advance(item);
      mutate({ type: "advance", id: item.id }, () => advanceItem(item.id), () =>
        toast(next.status === "COMPLETED" ? `Đã hoàn thành ${item.title}` : `${item.title}: ${unitOf(item.kind)} ${next.progress}`, {
          id: `progress-${item.id}`,
          action: {
            label: "Hoàn tác",
            onClick: () =>
              mutate({ type: "patch", id: item.id, patch: previous }, () => restoreProgress(item.id, previous)),
          },
        }),
      );
    },
    [mutate],
  );

  const changeStatus = useCallback(
    (item: Item, status: Status) => {
      if (item.status === status) return;
      mutate({ type: "patch", id: item.id, patch: withStatus(item, status) }, () => setItemStatus(item.id, status), () =>
        toast(`Đã chuyển ${item.title} sang ${STATUS_LABEL[status]}`, { id: `status-${item.id}` }),
      );
    },
    [mutate],
  );

  const remove = useCallback(
    (item: Item) =>
      mutate({ type: "remove", id: item.id }, () => deleteItem(item.id), () => toast(`Đã xóa ${item.title}`)),
    [mutate],
  );

  const value = useMemo(
    () => ({ items, collections, bump, changeStatus, remove, dialog, openDialog }),
    [items, collections, bump, changeStatus, remove, dialog],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
