import { expect, test, type Page } from "@playwright/test";
import { openRackGarment, waitForPercheroReady } from "./helpers";

async function assertBokehStage(page: Page): Promise<void> {
  await expect(page.getByTestId("garment-detail-modal")).toBeVisible();
  await expect(page.getByTestId("modal-chrome-rod")).toBeVisible();
  await expect(page.getByTestId("modal-neighbor-prev")).toBeVisible();
  await expect(page.getByTestId("modal-neighbor-next")).toBeVisible();

  const prevFilter = await page
    .getByTestId("modal-neighbor-prev")
    .evaluate((element) => window.getComputedStyle(element).filter);
  const nextFilter = await page
    .getByTestId("modal-neighbor-next")
    .evaluate((element) => window.getComputedStyle(element).filter);
  const activeFilter = await page
    .getByTestId("modal-active-garment")
    .evaluate((element) => window.getComputedStyle(element).filter);

  expect(prevFilter).toMatch(/blur\(\d+px\)/);
  expect(nextFilter).toMatch(/blur\(\d+px\)/);
  expect(["none", "blur(0px)"]).toContain(activeFilter);
}

test.describe("Garment detail modal", () => {
  test("opens from the living rack and from the Part B grid", async ({
    page,
  }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    await openRackGarment(page, 0);
    await assertBokehStage(page);
    await page.getByTestId("modal-close-btn").click();
    await expect(page.getByTestId("garment-detail-modal")).not.toBeVisible();

    const firstCard = page.locator('[data-testid^="garment-card-"]').first();
    await firstCard.scrollIntoViewIfNeeded();
    await firstCard.getByRole("button", { name: "Ver detalle" }).click();
    await assertBokehStage(page);
  });

  test("toggles Vista prenda and Ficha artesanal", async ({ page }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);
    await openRackGarment(page, 0);

    await page.getByTestId("modal-tab-ficha").click();
    await expect(page.getByTestId("modal-tab-ficha")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("modal-tab-vista")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(page.getByTestId("modal-ficha-panel")).toBeVisible();

    await page.getByTestId("modal-tab-vista").click();
    await expect(page.getByTestId("modal-tab-vista")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("modal-chrome-rod")).toBeVisible();
    await expect(page.getByTestId("modal-active-garment")).toBeVisible();
    await expect(page.getByTestId("modal-ficha-panel")).toHaveCount(0);
  });

  test("size selector updates the WhatsApp inquiry href", async ({ page }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);
    await openRackGarment(page, 0);
    await expect(page.getByTestId("modal-size-selector")).toBeVisible();

    const sizeButtons = page
      .getByTestId("modal-size-selector")
      .locator("button");
    const sizeCount = await sizeButtons.count();
    expect(sizeCount).toBeGreaterThan(1);

    const initialSize = (
      await sizeButtons.nth(0).innerText()
    ).trim();
    const nextSize = (await sizeButtons.nth(1).innerText()).trim();

    const cta = page.getByTestId("modal-whatsapp-cta");
    const initialHref = await cta.getAttribute("href");
    expect(initialHref).toBeTruthy();
    expect(initialHref?.startsWith("https://wa.me/")).toBe(true);
    expect(decodeURIComponent(initialHref ?? "")).toContain(
      `en talla ${initialSize}`,
    );

    await sizeButtons.nth(1).click();
    await expect(sizeButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(async () => decodeURIComponent((await cta.getAttribute("href")) ?? ""))
      .toContain(`en talla ${nextSize}`);
  });

  test("keyboard and buttons change garments and Escape restores focus", async ({
    page,
  }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    await openRackGarment(page, 0);

    const title = page.getByTestId("modal-garment-title");
    const originalTitle = (await title.innerText()).trim();

    await page.keyboard.press("ArrowRight");
    await expect
      .poll(async () => (await title.innerText()).trim())
      .not.toBe(originalTitle);
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(async () => (await title.innerText()).trim())
      .toBe(originalTitle);

    await page.getByTestId("modal-next-btn").click();
    await expect
      .poll(async () => (await title.innerText()).trim())
      .not.toBe(originalTitle);
    await page.getByTestId("modal-prev-btn").click();
    await expect
      .poll(async () => (await title.innerText()).trim())
      .toBe(originalTitle);

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("garment-detail-modal")).not.toBeVisible();

    const focused = await page.evaluate(() => {
      const active = document.activeElement;
      return {
        tag: active?.tagName ?? "",
        testId: active?.getAttribute("data-testid") ?? "",
      };
    });
    expect(focused.tag).not.toBe("BODY");
    expect(focused.tag.length).toBeGreaterThan(0);
  });
});
