import { z } from "zod";
import { FORMATS, STATUSES } from "./media";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Tối đa ${max} ký tự`)
    .nullish()
    .transform((value) => value || null);

const optionalInt = (min: number, max: number, message: string) =>
  z.number({ error: message }).int(message).min(min, message).max(max, message).nullish().transform((v) => v ?? null);

const labels = (name: string) =>
  z
    .array(z.string().trim().min(1).max(40, `Mỗi ${name} tối đa 40 ký tự`), { error: `Danh sách ${name} không hợp lệ` })
    .max(12, `Tối đa 12 ${name}`)
    .default([])
    .transform((values) => [...new Set(values)]);

export const itemSchema = z
  .object({
    title: z.string({ error: "Cần có tên tác phẩm" }).trim().min(1, "Cần có tên tác phẩm").max(200, "Tối đa 200 ký tự"),
    originalTitle: optionalText(200),
    format: z.enum(FORMATS, { error: `Loại phải là một trong: ${FORMATS.join(", ")}` }),
    status: z.enum(STATUSES, { error: `Trạng thái phải là một trong: ${STATUSES.join(", ")}` }),
    progress: z
      .number({ error: "Tiến độ phải là số nguyên từ 0" })
      .int("Tiến độ phải là số nguyên từ 0")
      .min(0, "Tiến độ phải là số nguyên từ 0")
      .max(100_000, "Tiến độ quá lớn"),
    total: optionalInt(1, 100_000, "Tổng số phải là số nguyên từ 1"),
    rating: optionalInt(1, 10, "Điểm phải từ 1 đến 10"),
    creator: optionalText(200),
    year: optionalInt(1900, 2100, "Năm phải từ 1900 đến 2100"),
    genres: labels("thể loại"),
    tags: labels("thẻ"),
    note: optionalText(20_000),
    coverUrl: z
      .union([z.literal(""), z.url({ protocol: /^https$/, error: "Ảnh bìa phải là đường dẫn https://" })])
      .nullish()
      .transform((value) => value || null),
  })
  .refine((item) => item.total === null || item.progress <= item.total, {
    path: ["progress"],
    message: "Tiến độ không được lớn hơn tổng số",
  });

export type ItemInput = z.output<typeof itemSchema>;

export const collectionSchema = z.object({
  name: z.string().trim().min(1, "Cần có tên bộ sưu tập").max(80, "Tối đa 80 ký tự"),
  description: optionalText(500),
});

export const importRowSchema = z.object({
  item: itemSchema,
  collections: z.array(z.string().trim().min(1).max(80, "Tên bộ sưu tập tối đa 80 ký tự")).max(50),
});
export type ImportRow = z.output<typeof importRowSchema>;

export const MAX_ROWS = 5000;

export const importPayloadSchema = z.object({
  rows: z.array(importRowSchema).min(1).max(MAX_ROWS),
  collections: z.array(collectionSchema).max(500),
  onDuplicate: z.enum(["update", "skip"]),
});
export type ImportPayload = z.output<typeof importPayloadSchema>;
