import { readFile } from "node:fs/promises";
import { addWork, expect, row, searchFor, test, unique } from "./fixtures";

// These run on both the desktop and the phone layout.

test("shows the seeded library", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Tiếp tục" })).toBeVisible();
  await page.goto("/library");
  await searchFor(page, "than dong dat viet");
  await expect(row(page, "Thần Đồng Đất Việt")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("1 tác phẩm");
});

test("keeps the chosen theme after a reload", async ({ page }) => {
  await page.goto("/library");
  const html = page.locator("html");
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await expect(html).not.toHaveClass(/dark/);
  const light = await background();
  await page.getByRole("button", { name: "Đổi giao diện sáng hoặc tối" }).filter({ visible: true }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  expect(await background()).not.toBe(light);
});

test("adds a work, counts to the end and saves it", async ({ page }) => {
  const title = unique("Phim mới");
  await page.goto("/library");
  await addWork(page, title, { progress: "10", total: "12" });
  await searchFor(page, title);
  const work = row(page, title);
  const plusOne = work.getByRole("button", { name: `Thêm 1 tập cho ${title}` });

  await plusOne.click();
  await expect(work.getByText("11/12 tập").filter({ visible: true })).toBeVisible();
  await plusOne.click();
  await expect(plusOne).toBeHidden();
  await expect(work.getByLabel("Trạng thái của")).toHaveValue("COMPLETED");
  await expect(page.getByText(`Đã hoàn thành ${title}`)).toBeVisible();

  await page.reload();
  await searchFor(page, title);
  await expect(work.getByText("12/12 tập").filter({ visible: true })).toBeVisible();
});

test("combines filters and exports only what is shown", async ({ page }) => {
  await page.goto("/library");
  const toggle = page.getByRole("button", { name: "Bộ lọc" });
  if (await toggle.isVisible()) await toggle.click();
  await page.getByLabel("Lọc theo loại").selectOption("MANGA");
  await page.getByLabel("Lọc theo thẻ").selectOption("bản in");
  await page.getByLabel("Lọc theo điểm").selectOption("9");
  // Tags, format and rating together leave three seeded manga.
  await expect(page.getByRole("status")).toHaveText("3 tác phẩm");
  await expect(page).toHaveURL(/format=MANGA&tag=/);

  const download = async (name: RegExp) => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name }).click()]);
    return { name: file.suggestedFilename(), text: await readFile(await file.path(), "utf8") };
  };
  const json = await download(/ra JSON/);
  expect(json.name).toMatch(/^animexdeck-.*\.json$/);
  expect(JSON.parse(json.text).items.map((item: { title: string }) => item.title).sort()).toEqual(["Akira", "Berserk", "Vinland Saga"]);
  const csv = await download(/ra CSV/);
  expect(csv.name).toMatch(/\.csv$/);
  expect(csv.text).toContain("ベルセルク");

  await page.getByRole("button", { name: "Bỏ lọc" }).click();
  await expect(page).toHaveURL(/\/library$/);
});

test("previews a CSV, leaves out bad rows and imports the rest", async ({ page }) => {
  const title = unique("Nhập từ file");
  const csv = ["title,format,status,progress,total", `"${title}, phần 2",ANIME,PLANNED,0,12`, `=1+1 ${title},ANIME,PLANNED,0,12`, `Âm ${title},ANIME,PLANNED,-3,12`].join("\n");
  await page.goto("/settings");
  await page.getByLabel("File cần nhập").setInputFiles({ name: "phim.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(page.getByRole("status")).toHaveText("1 tác phẩm mới, 0 đã có trong thư viện, 2 mục lỗi");
  await expect(page.getByText("bắt đầu như công thức bảng tính")).toBeVisible();
  await expect(page.getByText("Tiến độ phải là số nguyên từ 0")).toBeVisible();

  await page.getByRole("button", { name: "Nhập 1 tác phẩm" }).click();
  await expect(page.getByText("Đã thêm 1, cập nhật 0 tác phẩm")).toBeVisible();
  await page.goto("/library");
  await searchFor(page, title);
  await expect(page.getByRole("status")).toHaveText("1 tác phẩm");
  await expect(row(page, `${title}, phần 2`)).toBeVisible();
});

test("rejects every bad row of the invalid fixture", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("File cần nhập").setInputFiles("fixtures/import-invalid-cases.csv");
  await expect(page.getByRole("status")).toContainText("19 mục lỗi");
  await expect(page.getByRole("button", { name: "Nhập 1 tác phẩm" })).toBeVisible();
});
