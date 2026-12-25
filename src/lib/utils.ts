import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Case- and accent-insensitive text, so "tam dung" finds "Tạm dừng". */
export function fold(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/đ/gi, "d").toLowerCase();
}

export const formatNumber = (value: number) => value.toLocaleString("vi-VN");
