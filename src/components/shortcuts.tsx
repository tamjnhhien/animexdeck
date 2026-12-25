"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { useApp } from "./app-state";
import { useToggleTheme } from "./theme";
import { Dialog, DialogBody, DialogContent } from "./ui/dialog";

const SEQUENCE_MS = 1200;

const GO_TO: Record<string, string> = { d: "/", l: "/library", c: "/collections", s: "/settings" };

/** The library's search box; also the hash that asks the library to focus it. */
export const SEARCH_ID = "search";

const HELP = [
  { keys: ["Ctrl", "K"], or: ["⌘", "K"], label: "Mở bảng lệnh" },
  { keys: ["/"], label: "Tìm trong thư viện" },
  { keys: ["N"], label: "Thêm tác phẩm" },
  { keys: ["J"], or: ["K"], label: "Tới tác phẩm kế tiếp hoặc trước đó" },
  { keys: ["Enter"], label: "Mở tác phẩm đang chọn" },
  { keys: ["+"], label: "Thêm 1 tập hoặc chương cho tác phẩm đang chọn" },
  { keys: ["G", "D"], then: true, label: "Tới Dashboard" },
  { keys: ["G", "L"], then: true, label: "Tới Thư viện" },
  { keys: ["G", "C"], then: true, label: "Tới Bộ sưu tập" },
  { keys: ["G", "S"], then: true, label: "Tới Cài đặt" },
  { keys: ["Shift", "D"], label: "Đổi giao diện sáng hoặc tối" },
  { keys: ["?"], label: "Mở bảng phím tắt" },
];

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

/** Focuses the next or previous work on the page, so Enter opens it and the browser scrolls to it. */
function moveSelection(step: 1 | -1) {
  const works = [...document.querySelectorAll<HTMLElement>("[data-item]")];
  const current = works.indexOf(document.activeElement as HTMLElement);
  const next = current === -1 ? (step === 1 ? 0 : works.length - 1) : Math.min(works.length - 1, Math.max(0, current + step));
  works[next]?.focus();
}

export function Shortcuts() {
  const { items, dialog, openDialog, bump } = useApp();
  const router = useRouter();
  const toggleTheme = useToggleTheme();
  const sequenceStart = useRef(0);

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    // Holding J or K keeps moving; everything else fires once per press.
    if (event.isComposing || (event.repeat && key !== "j" && key !== "k")) return;

    if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && key === "k") {
      event.preventDefault();
      // Replacing an open form would throw away what was typed in it.
      if (dialog?.name === "palette") openDialog(null);
      else if (!dialog || dialog.name === "shortcuts") openDialog({ name: "palette" });
      return;
    }
    // Any open Radix dialog, including confirmations that pages open themselves.
    if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target) || document.querySelector('[role="dialog"]')) return;

    const inSequence = event.timeStamp - sequenceStart.current < SEQUENCE_MS;
    sequenceStart.current = 0;
    if (inSequence && !event.shiftKey && GO_TO[key]) {
      event.preventDefault();
      router.push(GO_TO[key]);
    } else if (event.shiftKey && key === "d") {
      event.preventDefault();
      toggleTheme();
    } else if (event.key === "?") {
      event.preventDefault();
      openDialog({ name: "shortcuts" });
    } else if (event.key === "/") {
      event.preventDefault();
      const search = document.getElementById(SEARCH_ID);
      if (search) search.focus();
      else router.push(`/library#${SEARCH_ID}`);
    } else if ((key === "j" || key === "k") && !event.shiftKey) {
      event.preventDefault();
      moveSelection(key === "j" ? 1 : -1);
    } else if (event.key === "+" || event.key === "=") {
      const id = document.activeElement?.getAttribute("data-item");
      const item = items.find((entry) => entry.id === id);
      if (item) bump(item);
    } else if (key === "n" && !event.shiftKey) {
      event.preventDefault();
      openDialog({ name: "item", id: null });
    } else if (key === "g" && !event.shiftKey) {
      sequenceStart.current = event.timeStamp;
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <Dialog open={dialog?.name === "shortcuts"} onOpenChange={(open) => !open && openDialog(null)}>
      <DialogContent title="Phím tắt" className="sm:max-w-md">
        <DialogBody>
          <dl className="divide-y">
            {HELP.map(({ keys, or, then, label }) => (
              <div key={label} className="flex min-h-11 items-center justify-between gap-4 text-sm">
                <dt>{label}</dt>
                <dd className="flex items-center gap-1.5 text-muted">
                  <Keys keys={keys} separator={then ? "rồi" : undefined} />
                  {or && (
                    <>
                      hoặc <Keys keys={or} />
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function Keys({ keys, separator }: { keys: string[]; separator?: string }) {
  return keys.map((key, i) => (
    <span key={key} className="flex items-center gap-1.5">
      {i > 0 && separator}
      <kbd className="min-w-6 rounded border bg-paper px-1.5 py-0.5 text-center font-sans text-xs text-ink">{key}</kbd>
    </span>
  ));
}
