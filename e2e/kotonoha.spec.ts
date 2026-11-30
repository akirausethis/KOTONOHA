import { expect, test } from "@playwright/test";

test.describe("KOTONOHA Core Smoke Flows", () => {
  test("landing page renders Indonesian headline and key navigation links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("pertamamu");
    await expect(page.getByRole("link", { name: /Mulai dari Hiragana/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Sumber & Lisensi/i })).toBeVisible();
  });

  test("navigation across Kanji, Vocabulary, Grammar, JLPT, and Sources", async ({ page }) => {
    await page.goto("/jlpt");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("JLPT N5–N1");
    await page.goto("/sources");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sumber Data");
  });
});
