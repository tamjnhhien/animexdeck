import { CircleCheck, CircleDashed, CirclePause, CirclePlay } from "lucide-react";
import type { Status } from "@/lib/media";
import { cn } from "@/lib/utils";

const ICONS = { IN_PROGRESS: CirclePlay, PLANNED: CircleDashed, COMPLETED: CircleCheck, ON_HOLD: CirclePause };

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const Icon = ICONS[status];
  return (
    <Icon
      aria-hidden
      className={cn("size-4 shrink-0", status === "IN_PROGRESS" || status === "COMPLETED" ? "text-accent" : "text-muted", className)}
    />
  );
}
