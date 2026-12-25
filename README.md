# AnimexDeck

[![CI/CD](https://github.com/tamjnhhien/animexdeck/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/tamjnhhien/animexdeck/actions/workflows/ci-cd.yml)

A minimalist full-stack tracker for anime, manga, manhwa and comics: one-tap progress, keyboard-first filtering, and JSON/CSV import and export. The interface is in Vietnamese.

![Thư viện AnimexDeck](docs/library.png)

<img src="docs/mobile.png" alt="Thư viện trên điện thoại" width="280">

## Tính năng

- **Theo dõi tiến độ:** trạng thái, điểm, thẻ riêng, ghi chú Markdown. Nút `+1` cập nhật ngay và hoàn tác được; tập cuối tự chuyển sang Hoàn thành.
- **Lọc và điều khiển nhanh:** lọc theo nhóm, loại, thể loại, thẻ, điểm và trạng thái; xem dạng bảng hoặc lưới; tìm không cần gõ dấu; thanh điều hướng dưới cho điện thoại.
- **Nhập và xuất JSON/CSV:** xem trước khi lưu, chọn cập nhật hoặc giữ mục trùng, ghi trong một transaction. Xuất toàn bộ hoặc chỉ phần đang lọc.

Ngoài ra có dashboard thống kê, bộ sưu tập, giao diện sáng/tối và cài lên màn hình chính như PWA (chưa chạy offline).

| Phím | Thao tác |
| --- | --- |
| `Ctrl/⌘ K` | Bảng lệnh |
| `/` | Tìm trong thư viện |
| `J` / `K` | Tới tác phẩm kế tiếp / trước đó |
| `Enter`, `+` | Mở, hoặc thêm 1 tập cho tác phẩm đang chọn |
| `N` | Thêm tác phẩm |
| `G` rồi `D` / `L` / `C` / `S` | Tới Dashboard / Thư viện / Bộ sưu tập / Cài đặt |
| `Shift D`, `?` | Đổi giao diện, xem phím tắt |

## Chạy bằng Docker

Chỉ cần Docker. Chạy được trên Apple Silicon, Linux x86_64/arm64 và WSL2.

```bash
git clone https://github.com/tamjnhhien/animexdeck.git && cd animexdeck
docker compose up --build -d --wait app   # database, migration, app
docker compose run --rm seed              # nạp 24 tác phẩm mẫu, chạy lại không bị trùng
```

Mở <http://localhost:3000>. Cổng bận thì đặt `APP_PORT` hoặc `DB_PORT`, ví dụ `APP_PORT=3001 docker compose up -d`.

Image có sẵn cho cả hai kiến trúc: `ghcr.io/tamjnhhien/animexdeck` (app) và `ghcr.io/tamjnhhien/animexdeck-migrate` (migration và seed). Container app không tự migrate; chạy image migrate trước mỗi lần nâng cấp:

```bash
docker run --rm -e DATABASE_URL="postgresql://..." ghcr.io/tamjnhhien/animexdeck-migrate:latest
docker run -d -p 3000:3000 -e DATABASE_URL="postgresql://..." ghcr.io/tamjnhhien/animexdeck:latest
```

Tự build cho nhiều nền tảng:

```bash
docker buildx create --use --name multi
docker buildx build --platform linux/amd64,linux/arm64 -t ten-ban/animexdeck --push .
```

Nếu máy phải đi qua proxy, khai báo proxy trong `~/.docker/config.json`; Docker tự truyền vào lúc build và Dockerfile không cần sửa.

## Phát triển

Cần Node.js 22 và Docker (cho PostgreSQL).

```bash
npm ci
cp .env.example .env
docker compose up -d --wait db
npm run setup     # migration và dữ liệu mẫu
npm run dev
```

| Lệnh | Tác dụng |
| --- | --- |
| `npm run lint`, `npm run typecheck` | Kiểm tra code |
| `npm run test:unit` | Zod, CSV, chống công thức, bộ lọc, quy tắc tiến độ |
| `npm run test:api` | REST API và server actions trên PostgreSQL thật |
| `npm run build && npm run test:e2e` | Playwright trên desktop và mobile (lần đầu: `npx playwright install chromium`) |
| `npx prisma migrate dev --name ten` | Tạo migration sau khi sửa `prisma/schema.prisma` |

Test tạo database riêng có tên kết thúc bằng `_test` và không đụng dữ liệu của bạn.

## REST API

| Đường dẫn | Tác dụng |
| --- | --- |
| `GET /api/items` | Danh sách. Lọc: `q`, `status`, `kind`, `format`, `genre`, `tag`, `minRating`, `sort`; lặp lại `status` hoặc `format` để chọn nhiều giá trị |
| `POST /api/items` | Thêm |
| `GET`, `PATCH`, `DELETE /api/items/:id` | Đọc, sửa một phần, xóa |
| `POST /api/items/:id/progress` | `+1` |
| `POST /api/import` | Body là nội dung file. `dryRun=true`, `onDuplicate=update\|skip`, `skipInvalid=true` |
| `GET /api/export?format=json\|csv` | Nhận các bộ lọc ở trên; loại tác phẩm truyền bằng `type` thay cho `format` |
| `GET /api/health` | 200 khi app và database sẵn sàng |

```bash
curl -X POST "localhost:3000/api/import?dryRun=true" -H "Content-Type: text/csv" --data-binary @fixtures/import-invalid-cases.csv
```

Mặc định, một dòng lỗi làm cả lần nhập qua API bị từ chối và không lưu gì.

**Công thức bảng tính:** khi xuất CSV, ô bắt đầu bằng `=`, `+`, `-`, `@` được thêm dấu `'` để Excel không chạy. Khi nhập CSV, ô văn bản bắt đầu như vậy mà không có dấu `'` bị từ chối.

## Dữ liệu mẫu

- [`fixtures/animexdeck-sample.json`](fixtures/animexdeck-sample.json): 24 tác phẩm, cũng là nguồn của `prisma/seed.ts`.
- [`fixtures/animexdeck-sample.csv`](fixtures/animexdeck-sample.csv): dấu phẩy, ngoặc kép, xuống dòng, tiếng Việt, Nhật, Trung, Hàn.
- [`fixtures/import-invalid-cases.csv`](fixtures/import-invalid-cases.csv): 19 dòng lỗi hoặc độc hại và 1 dòng hợp lệ.

Bìa là hình SVG do app tự vẽ, không dùng ảnh có bản quyền. Có thể dán đường dẫn ảnh `https://` cho từng tác phẩm.

## CI/CD

[`ci-cd.yml`](.github/workflows/ci-cd.yml) chạy lint, kiểu, unit, API, Playwright và build Docker trên máy amd64 và arm64. Khi mọi job đạt trên `main` hoặc tag `v*`, job `deploy` phát hành image lên GHCR rồi deploy lên Vercel nếu đã cấu hình.

### Bật deploy lên Vercel

1. Import repo tại [vercel.com/new](https://vercel.com/new), tạo database Neon trong tab **Storage** và kết nối để có `DATABASE_URL`.
2. Trên Vercel, thêm `ANIMEXDECK_PASSWORD` vào **Environment Variables**.
3. Trên GitHub, vào **Settings → Secrets and variables → Actions** và thêm:

| Tên | Loại | Lấy ở đâu |
| --- | --- | --- |
| `VERCEL_TOKEN` | Secret | vercel.com/account/tokens |
| `VERCEL_ORG_ID` | Secret | Team ID trong **Settings → General** của team |
| `VERCEL_PROJECT_ID` | Secret | Project ID trong **Settings → General** của project |
| `PRODUCTION_URL` | Variable | Địa chỉ production, để kiểm tra `/api/health` sau deploy |

GHCR dùng `GITHUB_TOKEN` có sẵn. Khi dùng workflow để deploy, tắt tự động deploy của Vercel (**Settings → Git**) để tránh deploy hai lần.

> [!IMPORTANT]
> AnimexDeck dành cho một người dùng và không có tài khoản. Nếu không đặt `ANIMEXDECK_PASSWORD`, ai có đường dẫn cũng sửa và xóa được thư viện.

## Stack

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, Radix UI, cmdk, Prisma 7, PostgreSQL 17, Zod 4, Papa Parse, Vitest, Playwright.

Tham khảo trải nghiệm từ bilibili, MangaDex, WEBTOON và Shonen Jump+; ý tưởng tính năng từ [shujia](https://github.com/techmengg/shujia) và [viewdex](https://github.com/ZeeetOne/viewdex). Dự án không dùng mã nguồn của họ.

[MIT](LICENSE)
