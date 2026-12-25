"use client";

import { BookOpen, ChartNoAxesColumn, Images, Keyboard, PanelLeft, Plus, Search, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { usePreference } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { useApp } from "./app-state";
import { CollectionDialog } from "./collection-dialog";
import { CommandPalette } from "./command-palette";
import { ItemDialog } from "./item-dialog";
import { Shortcuts } from "./shortcuts";
import { ThemeButton } from "./theme";

const NAV = [
  { href: "/", label: "Dashboard", icon: ChartNoAxesColumn },
  { href: "/library", label: "Thư viện", icon: BookOpen },
  { href: "/collections", label: "Bộ sưu tập", icon: Images },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

function Logo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0">
      <rect x="9" y="1.5" width="13" height="17" rx="2" className="fill-accent" />
      <rect x="1" y="4.5" width="15" height="19" rx="3" className="fill-paper" />
      <rect x="2" y="5.5" width="13" height="17" rx="2" className="fill-ink" />
      <path d="M6 10v8l6-4z" className="fill-paper" />
    </svg>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { collections, openDialog } = useApp();
  const pathname = usePathname();
  const [sidebar, setSidebar] = usePreference("animexdeck-sidebar", ["open", "closed"], "open");
  const open = sidebar === "open";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const sideItem = (active: boolean) =>
    cn(
      "flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors [&_svg]:size-4 [&_svg]:shrink-0",
      active ? "bg-wash font-medium text-ink" : "text-muted hover:bg-hover hover:text-ink",
      !open && "justify-center px-0",
    );

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        Tới nội dung chính
      </a>

      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r px-2.5 py-3 transition-[width] duration-200 md:flex",
          open ? "w-60" : "w-14",
        )}
      >
        <div className={cn("mb-4 flex items-center", open ? "justify-between pl-1.5" : "flex-col gap-2")}>
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <Logo />
            <span className={cn(!open && "sr-only")}>AnimexDeck</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebar(open ? "closed" : "open")}
            aria-expanded={open}
            aria-label={open ? "Thu gọn thanh bên" : "Mở rộng thanh bên"}
            className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink"
          >
            <PanelLeft className="size-4" />
          </button>
        </div>

        <button type="button" onClick={() => openDialog({ name: "palette" })} className={sideItem(false)} title="Tìm kiếm (Ctrl K)">
          <Search />
          <span className={cn("flex-1 text-left", !open && "sr-only")}>Tìm kiếm</span>
          {open && <kbd className="font-sans text-xs">Ctrl K</kbd>}
        </button>
        <button type="button" onClick={() => openDialog({ name: "item", id: null })} className={sideItem(false)} title="Thêm tác phẩm (N)">
          <Plus />
          <span className={cn("flex-1 text-left", !open && "sr-only")}>Thêm tác phẩm</span>
          {open && <kbd className="font-sans text-xs">N</kbd>}
        </button>

        <nav aria-label="Điều hướng chính" className="mt-4 space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} title={label} aria-current={isActive(href) ? "page" : undefined} className={sideItem(isActive(href))}>
              <Icon />
              <span className={cn(!open && "sr-only")}>{label}</span>
            </Link>
          ))}
        </nav>

        {open && collections.length > 0 && (
          <nav aria-label="Bộ sưu tập" className="mt-6 min-h-0 flex-1 overflow-y-auto">
            <h2 className="mb-1 px-2.5 text-xs font-medium text-muted">Bộ sưu tập của bạn</h2>
            {collections.map((collection) => {
              const active = pathname === `/collections/${collection.id}`;
              return (
                <Link
                  key={collection.id}
                  href={`/collections/${collection.id}`}
                  className={cn("block truncate rounded-md px-2.5 py-2 text-sm", active ? "font-medium text-ink" : "text-muted hover:bg-hover hover:text-ink")}
                >
                  {collection.name}
                </Link>
              );
            })}
          </nav>
        )}

        <div className={cn("mt-auto flex pt-3", open ? "items-center" : "flex-col items-center")}>
          <ThemeButton />
          <button
            type="button"
            onClick={() => openDialog({ name: "shortcuts" })}
            aria-label="Phím tắt"
            title="Phím tắt (?)"
            className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink"
          >
            <Keyboard className="size-4" />
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-paper pr-1.5 pl-4 md:hidden">
          <Link href="/" className="flex h-11 items-center gap-2 font-semibold tracking-tight">
            <Logo />
            AnimexDeck
          </Link>
          <div className="flex">
            <button
              type="button"
              onClick={() => openDialog({ name: "palette" })}
              aria-label="Tìm kiếm"
              className="flex size-11 items-center justify-center rounded-md text-muted"
            >
              <Search className="size-5" />
            </button>
            <ThemeButton />
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:pt-8 md:pb-16">
          {children}
        </main>
      </div>

      <nav
        aria-label="Điều hướng"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {[...NAV.slice(0, 2), null, ...NAV.slice(2)].map((entry) =>
          entry ? (
            <Link
              key={entry.href}
              href={entry.href}
              aria-current={isActive(entry.href) ? "page" : undefined}
              className={cn(
                "flex h-15 flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap",
                isActive(entry.href) ? "font-medium text-accent" : "text-muted",
              )}
            >
              <entry.icon aria-hidden className="size-5" />
              {entry.label}
            </Link>
          ) : (
            <button
              key="add"
              type="button"
              onClick={() => openDialog({ name: "item", id: null })}
              aria-label="Thêm tác phẩm"
              className="flex h-15 items-center justify-center"
            >
              <span className="flex size-11 items-center justify-center rounded-lg bg-accent text-on-accent">
                <Plus aria-hidden className="size-5" />
              </span>
            </button>
          ),
        )}
      </nav>

      <Shortcuts />
      <CommandPalette />
      <ItemDialog />
      <CollectionDialog />
    </div>
  );
}
