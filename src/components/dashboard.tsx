"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useMounted } from "@/lib/hooks";
import { FORMAT_LABEL, STATUS_LABEL, STATUSES, unitOf, type Activity, type Item } from "@/lib/media";
import { libraryStats } from "@/lib/stats";
import { formatNumber } from "@/lib/utils";
import { useApp } from "./app-state";
import { Cover } from "./cover";
import { EmptyLibrary } from "./empty-library";
import { BumpButton, OpenItem } from "./item-controls";
import { PageHeader } from "./page-header";
import { ProgressFrames, ProgressText } from "./progress-frames";
import { StatusIcon } from "./status-icon";

const GENRES_SHOWN = 8;

export function Dashboard({ activity }: { activity: Activity[] }) {
  const { items } = useApp();
  const stats = useMemo(() => libraryStats(items), [items]);

  if (items.length === 0) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <EmptyLibrary />
      </>
    );
  }

  const current = items.filter((item) => item.status === "IN_PROGRESS").slice(0, 6);
  return (
    <>
      <PageHeader title="Dashboard" />

      {current.length > 0 && (
        <section aria-labelledby="continue" className="mb-8">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="continue" className="font-semibold">Tiếp tục</h2>
            <Link href="/library?status=IN_PROGRESS" className="-my-3 py-3 text-sm text-accent hover:underline">
              Tất cả {stats.byStatus.IN_PROGRESS} tác phẩm
            </Link>
          </div>
          <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 xl:grid-cols-3">
            {current.map((item) => <ContinueCard key={item.id} item={item} />)}
          </ul>
        </section>
      )}

      <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-line lg:grid-cols-4">
        <Stat label="Tập đã xem" value={formatNumber(stats.episodes)} />
        <Stat label="Chương đã đọc" value={formatNumber(stats.chapters)} />
        <Stat label="Tác phẩm hoàn thành" value={formatNumber(stats.byStatus.COMPLETED)} detail={`trên ${items.length}`} />
        <Stat
          label="Điểm trung bình"
          value={stats.averageRating?.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) ?? "Chưa có"}
          detail={stats.ratedCount ? `từ ${stats.ratedCount} lượt chấm` : undefined}
        />
      </dl>

      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
        <div className="space-y-8">
          <GenreChart genres={stats.genres} />
          <RatingChart ratings={stats.ratings} />
        </div>
        <div className="space-y-8">
          <RecentActivity activity={activity} items={items} />
          <section aria-labelledby="by-status">
            <h2 id="by-status" className="mb-2 font-semibold">Theo trạng thái</h2>
            <ul className="divide-y">
              {STATUSES.map((status) => (
                <li key={status}>
                  <Link href={`/library?status=${status}`} className="-mx-2 flex min-h-11 items-center gap-2.5 rounded-md px-2 text-sm hover:bg-hover">
                    <StatusIcon status={status} />
                    <span className="flex-1">{STATUS_LABEL[status]}</span>
                    <span className="tabular-nums">{stats.byStatus[status]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

function ContinueCard({ item }: { item: Item }) {
  return (
    <li className="relative flex w-[84vw] max-w-sm shrink-0 snap-center gap-3.5 rounded-lg border bg-surface p-3 hover:border-muted/50 sm:w-auto sm:max-w-none">
      <Cover item={item} className="w-16" />
      <div className="flex min-w-0 flex-1 flex-col">
        <OpenItem item={item} />
        <p className="truncate text-sm text-muted">{FORMAT_LABEL[item.format]}</p>
        <div className="mt-auto flex items-center justify-between gap-2">
          <ProgressText item={item} />
          <BumpButton item={item} />
        </div>
        <ProgressFrames item={item} className="mt-1.5" />
      </div>
    </li>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="flex flex-col-reverse justify-end bg-surface px-4 py-3.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="text-2xl font-semibold tracking-tight">{value}</span>
        {detail && <span className="text-sm text-muted">{detail}</span>}
      </dd>
    </div>
  );
}

/** Each bar is a link to that genre, with its count written at the end. */
function GenreChart({ genres }: { genres: { name: string; count: number }[] }) {
  if (genres.length === 0) return null;
  const max = genres[0].count;
  return (
    <section aria-labelledby="genres">
      <h2 id="genres" className="font-semibold">Thể loại</h2>
      <p className="mb-2 text-sm text-muted">Số tác phẩm; một tác phẩm có thể thuộc nhiều thể loại.</p>
      <ul>
        {genres.slice(0, GENRES_SHOWN).map(({ name, count }) => (
          <li key={name}>
            <Link
              href={`/library?genre=${encodeURIComponent(name)}`}
              className="-mx-2 grid min-h-11 grid-cols-[7rem_1fr] items-center gap-3 rounded-md px-2 text-sm hover:bg-hover md:min-h-8"
            >
              <span className="truncate">{name}</span>
              <span className="flex items-center gap-2">
                <span className="h-3 rounded-r-[4px] bg-accent" style={{ width: `${(count / max) * 88}%` }} />
                <span className="text-muted tabular-nums">{count}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {genres.length > GENRES_SHOWN && (
        <p className="mt-1 text-sm text-muted">Và {genres.length - GENRES_SHOWN} thể loại khác.</p>
      )}
    </section>
  );
}

function RatingChart({ ratings }: { ratings: { score: number; count: number }[] }) {
  const max = Math.max(...ratings.map((rating) => rating.count));
  if (max === 0) return null;
  return (
    <section aria-labelledby="ratings">
      <h2 id="ratings" className="font-semibold">Điểm đã chấm</h2>
      <p className="mb-3 text-sm text-muted">Số tác phẩm ở mỗi mức điểm.</p>
      <ul className="flex h-36 gap-0.5 md:max-w-sm">
        {ratings.map(({ score, count }) => (
          <li
            key={score}
            title={`Điểm ${score}: ${count} tác phẩm`}
            aria-label={`Điểm ${score}: ${count} tác phẩm`}
            className="flex flex-1 flex-col items-center rounded-md text-xs text-muted tabular-nums hover:bg-hover"
          >
            <span className="flex w-full flex-1 flex-col items-center justify-end border-b">
              {count > 0 && (
                <>
                  <span className="mb-1">{count}</span>
                  <span className="w-full max-w-6 rounded-t-[4px] bg-accent" style={{ height: `${(count / max) * 80}%` }} />
                </>
              )}
            </span>
            <span className="pt-1.5">{score}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function describe(entry: Activity, item: Item) {
  switch (entry.type) {
    case "ADDED":
      return "Thêm vào thư viện";
    case "RATED":
      return `Chấm ${entry.value} điểm`;
    case "STATUS":
      return `Chuyển sang ${STATUS_LABEL[entry.status ?? item.status]}`;
    case "PROGRESS":
      return entry.status === "COMPLETED"
        ? `Hoàn thành ${entry.value} ${unitOf(item.kind)}`
        : `${item.kind === "ANIMATION" ? "Xem" : "Đọc"} tới ${unitOf(item.kind)} ${entry.value}`;
  }
}

function RecentActivity({ activity, items }: { activity: Activity[]; items: Item[] }) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const entries = activity.flatMap((entry) => {
    const item = byId.get(entry.itemId);
    return item ? [{ entry, item }] : [];
  });
  if (entries.length === 0) return null;
  return (
    <section aria-labelledby="activity">
      <h2 id="activity" className="mb-3 font-semibold">Hoạt động gần đây</h2>
      <ol className="ml-1 border-l">
        {entries.slice(0, 8).map(({ entry, item }) => (
          <li key={entry.id} className="relative pb-4 pl-5 last:pb-0">
            <span aria-hidden className="absolute top-1.5 -left-[5px] size-[9px] rounded-[2px] border-2 border-accent bg-paper" />
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <p className="min-w-0">
                <span className="font-medium">{item.title}</span>
                <span className="block text-muted">{describe(entry, item)}</span>
              </p>
              <TimeAgo iso={entry.createdAt} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function TimeAgo({ iso }: { iso: string }) {
  // Relative time depends on the visitor's clock, so it waits for the browser.
  const mounted = useMounted();
  return (
    <time dateTime={iso} className="shrink-0 text-xs text-muted">
      {mounted ? relativeTime(iso) : ""}
    </time>
  );
}

function relativeTime(iso: string) {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`;
  if (minutes < 43_200) return `${Math.floor(minutes / 1440)} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
}
