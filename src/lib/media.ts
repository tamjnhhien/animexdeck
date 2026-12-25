/** Domain vocabulary shared by the server and the browser. */

export const FORMATS = ["ANIME", "CARTOON", "DONGHUA", "MANGA", "MANHWA", "WEBTOON", "COMIC"] as const;
export const STATUSES = ["IN_PROGRESS", "PLANNED", "COMPLETED", "ON_HOLD"] as const;
export const KINDS = ["ANIMATION", "COMIC"] as const;

export type Format = (typeof FORMATS)[number];
export type Status = (typeof STATUSES)[number];
export type Kind = (typeof KINDS)[number];

export const FORMAT_LABEL: Record<Format, string> = {
  ANIME: "Anime",
  CARTOON: "Cartoon",
  DONGHUA: "Donghua",
  MANGA: "Manga",
  MANHWA: "Manhwa",
  WEBTOON: "Webtoon",
  COMIC: "Comic",
};

export const STATUS_LABEL: Record<Status, string> = {
  IN_PROGRESS: "Đang xem/đọc",
  PLANNED: "Dự định",
  COMPLETED: "Hoàn thành",
  ON_HOLD: "Tạm dừng",
};

export const KIND_LABEL: Record<Kind, string> = { ANIMATION: "Animation", COMIC: "Comics" };

export const FORMATS_BY_KIND: Record<Kind, readonly Format[]> = {
  ANIMATION: ["ANIME", "CARTOON", "DONGHUA"],
  COMIC: ["MANGA", "MANHWA", "WEBTOON", "COMIC"],
};

export function kindOf(format: Format): Kind {
  return FORMATS_BY_KIND.ANIMATION.includes(format) ? "ANIMATION" : "COMIC";
}

export function unitOf(kind: Kind) {
  return kind === "ANIMATION" ? "tập" : "chương";
}

export type Item = {
  id: string;
  title: string;
  originalTitle: string | null;
  kind: Kind;
  format: Format;
  status: Status;
  progress: number;
  total: number | null;
  rating: number | null;
  creator: string | null;
  year: number | null;
  genres: string[];
  tags: string[];
  note: string | null;
  coverUrl: string | null;
  updatedAt: string;
  collectionIds: string[];
};

export type CollectionSummary = { id: string; name: string; description: string | null };

export type Activity = {
  id: string;
  itemId: string;
  type: "ADDED" | "PROGRESS" | "STATUS" | "RATED";
  value: number | null;
  status: Status | null;
  createdAt: string;
};
