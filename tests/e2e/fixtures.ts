import { test as base, expect, type Page } from "@playwright/test";

/** Every test also fails on console errors and uncaught exceptions. */
export const test = base.extend<{ quietConsole: void }>({
  quietConsole: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
      page.on("pageerror", (error) => problems.push(error.message));
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** Tests share one database and run at the same time, so each works on titles of its own. */
export const unique = (name: string) => `${name} ${Math.random().toString(36).slice(2, 8)}`;

export async function addWork(page: Page, title: string, fields: { progress?: string; total?: string } = {}) {
  await page.getByRole("button", { name: "Thêm tác phẩm" }).filter({ visible: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "Thêm tác phẩm" });
  await dialog.getByLabel("Tên", { exact: true }).fill(title);
  await dialog.getByLabel("Đã xem").fill(fields.progress ?? "0");
  await dialog.getByLabel("Tổng số tập").fill(fields.total ?? "");
  await dialog.getByRole("button", { name: "Thêm tác phẩm" }).click();
  await expect(dialog).toBeHidden();
}

export const searchFor = (page: Page, text: string) => page.getByRole("searchbox", { name: "Tìm trong thư viện" }).fill(text);
export const row = (page: Page, title: string) => page.getByRole("row").filter({ hasText: title });
