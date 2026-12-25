import type { Item } from "@/lib/media";
import { unitOf } from "@/lib/media";
import { percent } from "@/lib/progress";
import { cn, formatNumber } from "@/lib/utils";

const MAX_FRAMES = 40;

/** One frame per episode while they still fit, a plain bar for long runs. */
export function ProgressFrames({ item, className }: { item: Item; className?: string }) {
  const value = percent(item);
  if (value === null || item.total === null) {
    return <div aria-hidden className={cn("h-2 border-b border-dashed border-muted/50", className)} />;
  }

  const bar = {
    role: "progressbar",
    "aria-label": `Tiến độ ${item.title}`,
    "aria-valuemin": 0,
    "aria-valuemax": item.total,
    "aria-valuenow": item.progress,
    "aria-valuetext": `${item.progress} trên ${item.total} ${unitOf(item.kind)}`,
  };

  if (item.total > MAX_FRAMES) {
    return (
      <div {...bar} className={cn("h-2 overflow-hidden rounded-[2px] bg-line", className)}>
        <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${value}%` }} />
      </div>
    );
  }
  return (
    <div {...bar} className={cn("flex h-2 gap-px", item.total <= 20 && "gap-0.5", className)}>
      {Array.from({ length: item.total }, (_, i) => {
        const filled = i < item.progress;
        return (
          <span
            key={`${i}-${filled}`}
            className={cn("min-w-0 flex-1 rounded-[1px]", filled ? "bg-accent" : "bg-line", i === item.progress - 1 && "frame-new")}
          />
        );
      })}
    </div>
  );
}

export function ProgressText({ item, className }: { item: Item; className?: string }) {
  return (
    <span className={cn("text-sm whitespace-nowrap text-muted tabular-nums", className)}>
      <span className="font-medium text-ink">{formatNumber(item.progress)}</span>
      {item.total !== null && `/${formatNumber(item.total)}`} {unitOf(item.kind)}
    </span>
  );
}
