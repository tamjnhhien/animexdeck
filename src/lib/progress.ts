import type { Status } from "./media";

type Tracked = { progress: number; total: number | null; status: Status };

export function canAdvance(item: Tracked) {
  return item.total === null || item.progress < item.total;
}

/** One more episode or chapter. Resumes paused works and completes finished ones. */
export function advance({ progress, total }: Tracked): Pick<Tracked, "progress" | "status"> {
  const next = total === null ? progress + 1 : Math.min(progress + 1, total);
  return { progress: next, status: next === total ? "COMPLETED" : "IN_PROGRESS" };
}

/** Moving to Completed fills the progress; leaving it keeps what was logged. */
export function withStatus(item: Tracked, status: Status): Pick<Tracked, "progress" | "status"> {
  return {
    status,
    progress: status === "COMPLETED" && item.total !== null ? item.total : item.progress,
  };
}

export function percent({ progress, total, status }: Tracked) {
  if (status === "COMPLETED") return 100;
  if (!total) return null;
  return Math.min(100, Math.round((progress / total) * 100));
}
