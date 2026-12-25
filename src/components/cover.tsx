"use client";

import { useId, useState } from "react";
import type { Item } from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * Cover art. Uses the work's own image when it has one; otherwise inks an
 * original two-tone comic panel, always the same one for the same title.
 */
const INKS = [
  { base: "#17364a", tone: "#7cc6df", light: "#e4f4f9" },
  { base: "#7a2a22", tone: "#ef9a72", light: "#fdeee2" },
  { base: "#22493c", tone: "#8fc9a0", light: "#edf6e8" },
  { base: "#43305f", tone: "#b7a0dc", light: "#f2ecfa" },
  { base: "#5a4413", tone: "#e6bd56", light: "#fbf3da" },
  { base: "#5b2546", tone: "#df8fb2", light: "#fbeaf1" },
  { base: "#262f3b", tone: "#9fb0c0", light: "#eef2f5" },
];

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.codePointAt(0)!, 16777619);
  return value >>> 0;
}

type Scene = "speed" | "peaks" | "city" | "sun" | "eye" | "burst";

function sceneFor(genres: string[], seed: number): Scene {
  const has = (...names: string[]) => names.some((name) => genres.includes(name));
  if (has("Sci-fi")) return "city";
  if (has("Romance")) return "sun";
  if (has("Mystery", "Horror")) return "eye";
  if (has("Comedy")) return "burst";
  if (has("Adventure", "Historical")) return "peaks";
  return (["speed", "burst", "sun"] as const)[seed % 3];
}

const round = (value: number) => Math.round(value * 10) / 10;

function rays(count: number, inner: number, cx: number, cy: number, seed: number) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    const width = 0.02 + (((seed >> i % 24) & 3) + 1) * 0.018;
    const start = inner + ((seed >> (i * 3) % 24) & 7) * 1.4;
    const point = (r: number, a: number) => `${round(cx + Math.cos(a) * r)},${round(cy + Math.sin(a) * r)}`;
    return `M${point(start, angle)}L${point(110, angle - width)}L${point(110, angle + width)}Z`;
  }).join("");
}

function SceneArt({ scene, seed, dots, ink }: { scene: Scene; seed: number; dots: string; ink: (typeof INKS)[number] }) {
  const shift = seed % 14;
  switch (scene) {
    case "speed":
      return (
        <>
          <path d={rays(34, 20, 30 + shift / 2, 36, seed)} fill={ink.base} />
          <circle cx={30 + shift / 2} cy="36" r="9" fill={ink.light} />
          <path d={`M${26 + shift / 2} 45 l4 -14 l5 14 l3 45 h-15z`} fill={ink.base} />
        </>
      );
    case "burst":
      return (
        <>
          <rect width="60" height="90" fill={dots} />
          <path d={rays(14, 14, 30, 40, seed)} fill={ink.light} />
          <circle cx="30" cy="40" r="15" fill={ink.base} />
          <circle cx={25 + shift / 4} cy="36" r="5" fill={ink.light} />
        </>
      );
    case "peaks":
      return (
        <>
          <circle cx={16 + shift * 2} cy="22" r="11" fill={ink.light} />
          <path d={`M-4 64 L${14 + shift} 32 L30 56 L44 ${36 + shift / 2} L66 66 V92 H-4Z`} fill={dots} />
          <path d={`M-4 78 L18 58 L${32 + shift / 2} 72 L50 54 L66 74 V92 H-4Z`} fill={ink.base} />
        </>
      );
    case "city":
      return (
        <>
          <circle cx={42 - shift} cy="30" r="17" fill={ink.light} />
          <path d={`M0 52h9v-14h8v20h6v-${26 + shift}h9v32h5v-20h10v12h6v-22h7v60H0Z`} fill={dots} />
          <path d="M0 68h7v-8h9v14h8V52h7v20h9v-10h8v14h12v18H0Z" fill={ink.base} />
          <path d="M0 84 L60 72 V75 L0 88Z" fill={ink.light} />
        </>
      );
    case "sun":
      return (
        <>
          <circle cx="30" cy={36 + shift / 2} r="20" fill={ink.light} />
          <path d="M-2 62 q8 -9 16 0 t16 0 t16 0 t16 0 V92 H-2Z" fill={dots} />
          <path d="M-8 74 q9 -9 18 0 t18 0 t18 0 t18 0 V92 H-8Z" fill={ink.base} />
        </>
      );
    case "eye":
      return (
        <>
          <rect y="54" width="60" height="36" fill={dots} />
          <path d="M-2 42 Q30 10 62 42 Q30 74 -2 42Z" fill={ink.light} />
          <circle cx={26 + shift / 2} cy="42" r="13" fill={ink.base} />
          <circle cx={30 + shift / 2} cy="37" r="4" fill={ink.light} />
          <path d="M-2 40 Q30 4 62 40 L62 32 Q30 -4 -2 32Z" fill={ink.base} />
        </>
      );
  }
}

type CoverItem = Pick<Item, "title" | "genres" | "coverUrl">;

export function Cover({ item, className }: { item: CoverItem; className?: string }) {
  const patternId = useId();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const frame = cn("block aspect-[2/3] shrink-0 overflow-hidden rounded-[3px] bg-hover", className);

  if (item.coverUrl && item.coverUrl !== failedUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- covers come from any host the user pastes
      <img
        src={item.coverUrl}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(item.coverUrl)}
        className={cn(frame, "object-cover")}
      />
    );
  }

  const seed = hash(item.title);
  const ink = INKS[(seed >>> 20) % INKS.length];
  return (
    <svg viewBox="0 0 60 90" aria-hidden className={frame} preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={patternId} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="3" height="3" fill={ink.tone} />
          <circle cx="1.5" cy="1.5" r="0.95" fill={ink.base} />
        </pattern>
      </defs>
      <rect width="60" height="90" fill={ink.tone} />
      <SceneArt scene={sceneFor(item.genres, seed)} seed={seed} dots={`url(#${patternId})`} ink={ink} />
    </svg>
  );
}
