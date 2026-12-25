import { expect, test } from "./fixtures";

for (const path of ["/", "/library", "/library?view=grid", "/collections", "/settings"]) {
  test(`fits the screen: ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path.includes("grid")) await page.getByRole("button", { name: "Lưới" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

    // 44px is the smallest comfortable touch target.
    const small = await page.locator("button, a, select, input").evaluateAll((controls) =>
      controls.flatMap((control) => {
        const box = control.getBoundingClientRect();
        const style = getComputedStyle(control, "::after");
        const skip = !box.width || control.closest(".sr-only") || style.position === "absolute";
        return skip || (box.height >= 44 && box.width >= 44) ? [] : [`${control.textContent || control.ariaLabel}: ${box.width}x${box.height}`];
      }),
    );
    expect(small).toEqual([]);
  });
}

test("navigates and adds from the bottom bar", async ({ page }) => {
  await page.goto("/");
  const bar = page.getByRole("navigation", { name: "Điều hướng", exact: true });
  const box = (await bar.boundingBox())!;
  expect(Math.round(box.y + box.height)).toBe(844);
  await bar.getByRole("link", { name: "Thư viện" }).tap();
  await expect(page).toHaveURL(/\/library$/);
  await expect(bar.getByRole("link", { name: "Thư viện" })).toHaveAttribute("aria-current", "page");

  // The last work stays reachable above the bar.
  // Retried because the router scrolls to the top just after the page changes.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const last = (await page.getByRole("row").last().boundingBox())!;
    expect(last.y + last.height).toBeLessThanOrEqual(box.y);
  }).toPass({ timeout: 5_000 });

  await bar.getByRole("button", { name: "Thêm tác phẩm" }).tap();
  await expect(page.getByRole("dialog", { name: "Thêm tác phẩm" })).toBeVisible();
});
