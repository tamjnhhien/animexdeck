import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { NotFoundError } from "./errors";
import { parseFilters } from "./filters";
import { ImportFileError } from "./transfer";

/** An error the caller can fix, sent with its status code. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

const problem = (status: number, error: string, details?: unknown) =>
  Response.json({ error, ...(details === undefined ? {} : { details }) }, { status });

/** Runs a route and turns known failures into JSON errors. */
export async function respond(work: () => Promise<Response>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ApiError) return problem(error.status, error.message, error.details);
    if (error instanceof NotFoundError) return problem(404, error.message);
    if (error instanceof ImportFileError) return problem(400, error.message);
    if (error instanceof z.ZodError) {
      return problem(400, "Dữ liệu không hợp lệ.", error.issues.map(({ path, message }) => ({ field: path.join("."), message })));
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return problem(409, "Thư viện đã có tác phẩm cùng tên và cùng loại.");
      if (error.code === "P2025") return problem(404, new NotFoundError().message);
    }
    console.error(error);
    return problem(500, "Máy chủ chưa xử lý được yêu cầu.");
  }
}

/** Requiring the header makes browsers preflight requests from other sites, which are then refused. */
export function contentType(request: Request) {
  return (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
}

export async function readJsonBody(request: Request): Promise<unknown> {
  if (contentType(request) !== "application/json") throw new ApiError(415, "Gửi dữ liệu với Content-Type: application/json.");
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "Nội dung không phải JSON hợp lệ.");
  }
}

export function readFilters(params: URLSearchParams) {
  const filters = parseFilters(params);
  if (!filters.success) throw filters.error;
  return filters.data;
}

export const refreshPages = () => revalidatePath("/", "layout");
