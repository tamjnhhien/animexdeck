"use client";

import { Download, LayoutGrid, Search, SlidersHorizontal, Table2, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { filterItems, NO_FILTERS, parseFilters, type Filters, type Sort } from "@/lib/filters";
import { usePreference } from "@/lib/hooks";
import { FORMAT_LABEL, FORMATS, FORMATS_BY_KIND, KIND_LABEL, KINDS, STATUS_LABEL, STATUSES, type Item, type Kind } from "@/lib/media";
import { libraryStats } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useApp } from "./app-state";
import { Cover } from "./cover";
import { EmptyLibrary } from "./empty-library";
import { BumpButton, OpenItem, Rating, StatusSelect } from "./item-controls";
import { EmptyState, PageHeader } from "./page-header";
import { ProgressFrames, ProgressText } from "./progress-frames";
import { SEARCH_ID } from "./shortcuts";
import { Button } from "./ui/button";
import { Input, Segmented, Select } from "./ui/field";

const SORT_LABEL: Record<Sort, string> = {
  updated: "Mới cập nhật",
  title: "Tên A–Z",
  rating: "Điểm cao nhất",
  year: "Năm mới nhất",
};

/** The export endpoint uses `format` for the file type, so that facet travels as `type`. */
function exportHref(file: "json" | "csv", filters: Filters) {
  const params = new URLSearchParams({ format: file });
  filters.status.forEach((status) => params.append("status", status));
  filters.format.forEach((format) => params.append("type", format));
  for (const name of ["q", "kind", "genre", "tag", "minRating", "sort"] as const) {
    if (filters[name]) params.set(name, String(filters[name]));
  }
  return `/api/export?${params}`;
}

export function Library() {
  const { items } = useApp();
  const pathname = usePathname();
  const params = useSearchParams();
  const [view, setView] = usePreference("animexdeck-view", ["table", "grid"], "table");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [showFilters, setShowFilters] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const q = useDeferredValue(query.trim());

  // The "/" shortcut on another page lands here with the search box as its target.
  useEffect(() => {
    if (window.location.hash === `#${SEARCH_ID}`) search.current?.focus();
  }, []);

  // Facets live in the URL so the command palette and bookmarks can set them.
  const filters = useMemo(() => {
    const parsed = parseFilters(params);
    return { ...(parsed.success ? parsed.data : NO_FILTERS), q };
  }, [params, q]);

  function setParam(name: keyof Filters, value: string) {
    // Read from the address bar: two quick changes can both happen before the next render.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    // A format from the other group would leave nothing to show.
    if (name === "kind" && value && !FORMATS_BY_KIND[value as Kind].some((format) => format === next.get("format"))) next.delete("format");
    window.history.replaceState(null, "", next.size ? `${pathname}?${next}` : pathname);
  }

  const { genres, tags } = useMemo(() => libraryStats(items), [items]);
  const matching = useMemo(() => filterItems(items, { ...filters, status: [] }), [items, filters]);

  if (items.length === 0) {
    return (
      <>
        <PageHeader title="Thư viện" />
        <EmptyLibrary />
      </>
    );
  }

  const status = filters.status[0];
  const shown = filters.status.length ? matching.filter((item) => filters.status.includes(item.status)) : matching;
  const facets = [filters.format[0], filters.genre, filters.tag, filters.minRating].filter(Boolean).length;
  const clear = () => {
    setQuery("");
    window.history.replaceState(null, "", pathname);
  };

  return (
    <>
      <PageHeader title="Thư viện">
        <Segmented
          label="Kiểu xem"
          value={view}
          onChange={setView}
          options={[{ value: "table", label: "Bảng", icon: <Table2 /> }, { value: "grid", label: "Lưới", icon: <LayoutGrid /> }]}
        />
      </PageHeader>

      <div className="mb-4 space-y-2">
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-0 flex-1 basis-56">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <Input
              ref={search}
              id={SEARCH_ID}
              type="search"
              aria-label="Tìm trong thư viện"
              aria-keyshortcuts="/"
              placeholder="Tìm tên, tác giả, thẻ"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
            />
          </div>
          <Button className="lg:hidden" aria-expanded={showFilters} aria-controls="filters" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal /> Bộ lọc{facets > 0 && ` (${facets})`}
          </Button>
          <Segmented
            label="Lọc theo nhóm"
            className="w-full sm:w-auto"
            value={filters.kind ?? "ALL"}
            onChange={(value: Kind | "ALL") => setParam("kind", value === "ALL" ? "" : value)}
            options={[{ value: "ALL", label: "Tất cả" }, ...KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))]}
          />
        </div>
        <div id="filters" className={cn("grid-cols-2 gap-2 sm:grid-cols-3 lg:grid lg:grid-cols-5", showFilters ? "grid" : "hidden")}>
          <Select aria-label="Lọc theo loại" value={filters.format[0] ?? ""} onChange={(event) => setParam("format", event.target.value)}>
            <option value="">Mọi loại</option>
            {(filters.kind ? FORMATS_BY_KIND[filters.kind] : FORMATS).map((format) => <option key={format} value={format}>{FORMAT_LABEL[format]}</option>)}
          </Select>
          <Select aria-label="Lọc theo thể loại" value={filters.genre} onChange={(event) => setParam("genre", event.target.value)}>
            <option value="">Mọi thể loại</option>
            {genres.map(({ name }) => <option key={name}>{name}</option>)}
          </Select>
          <Select aria-label="Lọc theo thẻ" value={filters.tag} onChange={(event) => setParam("tag", event.target.value)}>
            <option value="">Mọi thẻ</option>
            {tags.map(({ name }) => <option key={name}>{name}</option>)}
          </Select>
          <Select aria-label="Lọc theo điểm" value={filters.minRating ?? ""} onChange={(event) => setParam("minRating", event.target.value)}>
            <option value="">Mọi điểm</option>
            {[9, 8, 7, 6, 5].map((score) => <option key={score} value={score}>Từ {score} điểm</option>)}
          </Select>
          <Select aria-label="Sắp xếp" value={filters.sort} onChange={(event) => setParam("sort", event.target.value === "updated" ? "" : event.target.value)}>
            {(Object.keys(SORT_LABEL) as Sort[]).map((entry) => <option key={entry} value={entry}>{SORT_LABEL[entry]}</option>)}
          </Select>
        </div>
      </div>

      <div role="group" aria-label="Lọc theo trạng thái" className="no-scrollbar -mx-4 mb-3 flex overflow-x-auto border-b px-4 md:mx-0 md:px-0">
        {[undefined, ...STATUSES].map((entry) => (
          <button
            key={entry ?? "all"}
            type="button"
            aria-pressed={status === entry}
            onClick={() => setParam("status", entry ?? "")}
            className={cn(
              "-mb-px flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm transition-colors",
              status === entry ? "border-accent font-medium" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {entry ? STATUS_LABEL[entry] : "Tất cả"}
            <span className="text-xs text-muted tabular-nums">
              {entry ? matching.filter((item) => item.status === entry).length : matching.length}
            </span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState title="Không có tác phẩm khớp bộ lọc" body="Thử từ khóa khác hoặc bỏ bớt bộ lọc.">
          <Button onClick={clear}><X /> Bỏ bộ lọc</Button>
        </EmptyState>
      ) : (
        <>
          <div className="mb-2 flex min-h-11 flex-wrap items-center gap-x-1 text-sm text-muted md:min-h-9">
            <p role="status" className="mr-auto">{shown.length} tác phẩm</p>
            {shown.length < items.length && <Button variant="ghost" onClick={clear}><X /> Bỏ lọc</Button>}
            {(["json", "csv"] as const).map((file) => (
              <Button key={file} asChild variant="ghost">
                <a href={exportHref(file, filters)} download aria-label={`Xuất ${shown.length} tác phẩm đang hiện ra ${file.toUpperCase()}`}>
                  <Download /> {file.toUpperCase()}
                </a>
              </Button>
            ))}
          </div>
          {view === "grid" ? <Grid items={shown} /> : <Table items={shown} />}
        </>
      )}
    </>
  );
}

function Table({ items }: { items: Item[] }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-surface">
      <table className="w-full table-fixed text-left text-sm">
        <thead className="hidden border-b text-xs text-muted md:table-header-group [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium">
          <tr>
            <th scope="col">Tên</th>
            <th scope="col" className="w-48">Tiến độ</th>
            <th scope="col" className="w-20">Điểm</th>
            <th scope="col" className="hidden w-52 xl:table-cell">Thẻ</th>
            <th scope="col" className="w-32"><span className="sr-only">Trạng thái và thêm tiến độ</span></th>
          </tr>
        </thead>
        <tbody className="divide-y [&_td]:px-3 [&_td]:py-2">
          {items.map((item) => (
            <tr key={item.id} className="relative transition-colors hover:bg-hover/60 has-[[data-item]:focus-visible]:bg-wash">
              <td>
                <div className="flex items-center gap-3">
                  <Cover item={item} className="w-11 md:w-8" />
                  <div className="min-w-0 flex-1">
                    <OpenItem item={item} />
                    <p className="truncate text-muted">
                      {FORMAT_LABEL[item.format]}
                      {item.creator && `, ${item.creator}`}
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2 md:hidden">
                      <ProgressText item={item} />
                      <Rating value={item.rating} />
                    </div>
                    <ProgressFrames item={item} className="mt-1 md:hidden" />
                  </div>
                </div>
              </td>
              <td className="hidden md:table-cell">
                <ProgressText item={item} />
                <ProgressFrames item={item} className="mt-1" />
              </td>
              <td className="hidden md:table-cell"><Rating value={item.rating} /></td>
              <td className="hidden truncate text-muted xl:table-cell">{item.tags.join(", ")}</td>
              <td className="w-20 md:w-32">
                <div className="flex flex-col-reverse items-center md:flex-row md:justify-end md:gap-1">
                  <StatusSelect item={item} />
                  <BumpButton item={item} compact className="w-full md:w-14" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Grid({ items }: { items: Item[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((item) => (
        <li key={item.id} className="group relative flex min-w-0 flex-col">
          <Cover item={item} className="w-full rounded-md group-has-[[data-item]:focus-visible]:outline-2 group-has-[[data-item]:focus-visible]:outline-offset-2 group-has-[[data-item]:focus-visible]:outline-accent" />
          <OpenItem item={item} className="mt-2 text-sm group-hover:text-accent" />
          <div className="flex items-center justify-between gap-2 text-sm text-muted">
            <span className="truncate">{FORMAT_LABEL[item.format]}</span>
            <Rating value={item.rating} />
          </div>
          <ProgressFrames item={item} className="mt-2" />
          <div className="mt-1 flex min-h-11 items-center md:min-h-9">
            <ProgressText item={item} className="mr-auto" />
            <BumpButton item={item} compact className="px-2.5" />
          </div>
          <div className="absolute top-1.5 right-1.5 z-10 rounded-md bg-surface"><StatusSelect item={item} /></div>
        </li>
      ))}
    </ul>
  );
}
