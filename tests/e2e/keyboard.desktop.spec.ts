import { addWork, expect, row, searchFor, test, unique } from "./fixtures";

test("moves around with the command palette and shortcuts", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Bảng lệnh" });
  await palette.getByRole("combobox").fill("cai dat");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/settings$/);
  await expect(palette).toBeHidden();

  await page.keyboard.press("/");
  await expect(page).toHaveURL(/\/library/);
  const search = page.getByRole("searchbox", { name: "Tìm trong thư viện" });
  await expect(search).toBeFocused();
  // Letters typed in a field are text, not shortcuts.
  await page.keyboard.type("njk");
  await expect(search).toHaveValue("njk");
  await search.fill("");
  await search.blur();
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await search.blur();

  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Phím tắt" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("n");
  await expect(page.getByRole("dialog", { name: "Thêm tác phẩm" })).toBeVisible();
});

test("opens a work from the palette", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("omniscient");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Omniscient Reader's Viewpoint" })).toBeVisible();
});

test("selects works with J and K, adds progress and opens them", async ({ page }) => {
  const name = unique("Chọn bằng phím");
  await page.goto("/library");
  await addWork(page, `${name} A`, { progress: "1", total: "9" });
  await addWork(page, `${name} B`, { progress: "1", total: "9" });
  await page.goto("/library?sort=title");
  await searchFor(page, name);
  await expect(page.getByRole("status")).toHaveText("2 tác phẩm");
  await page.getByRole("searchbox").blur();

  const work = (letter: string) => page.getByRole("button", { name: `${name} ${letter}`, exact: true });
  await page.keyboard.press("j");
  await expect(work("A")).toBeFocused();
  await page.keyboard.press("j");
  await expect(work("B")).toBeFocused();
  await page.keyboard.press("j");
  await expect(work("B")).toBeFocused();
  await page.keyboard.press("k");
  await expect(work("A")).toBeFocused();
  await page.keyboard.press("+");
  await expect(row(page, `${name} A`).getByText("2/9 tập").filter({ visible: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: `${name} A` })).toBeVisible();
});

test("switches to the grid and remembers it", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("button", { name: "Lưới" }).click();
  await expect(page.getByRole("table")).toBeHidden();
  await page.reload();
  await expect(page.getByRole("button", { name: "Lưới" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("table")).toBeHidden();
});
