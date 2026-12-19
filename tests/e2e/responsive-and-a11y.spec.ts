import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  attachPageErrorCollectors,
  clearFavoritesStorage,
  ensureVisualAuditDir,
  openRackGarment,
  waitForPercheroReady,
} from "./helpers";

const OVERFLOW_ROUTES = ["/", "/perchero", "/talleres/taller-martha"] as const;

test.describe("Responsive layout, reduced motion, and visual audit", () => {
  test.beforeEach(async ({ page }) => {
    await clearFavoritesStorage(page);
  });

  test("pages keep zero horizontal overflow including the open modal", async ({
    page,
  }) => {
    for (const route of OVERFLOW_ROUTES) {
      await page.goto(route);
      if (route === "/perchero") {
        await waitForPercheroReady(page);
      } else {
        await expect(page.locator("main")).toBeVisible();
      }
      await assertNoHorizontalOverflow(page);
    }

    await page.goto("/perchero");
    await waitForPercheroReady(page);
    await openRackGarment(page, 0);
    await assertNoHorizontalOverflow(page);
  });

  test("prefers-reduced-motion keeps perchero, rack, and modal usable", async ({
    page,
  }) => {
    const errors = attachPageErrorCollectors(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    await page.getByTestId("craft-pill-bordado").click();
    await expect(page.getByTestId("craft-pill-bordado")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("rack-garment-item").first()).toBeVisible();

    await page.getByTestId("rack-scroll-next").click();
    await expect(page.getByTestId("rack-spotlight-title")).toBeVisible();

    await page.getByTestId("rack-spotlight-detail").click();
    await expect(page.getByTestId("garment-detail-modal")).toBeVisible();

    await page.getByTestId("modal-tab-ficha").click();
    await expect(page.getByTestId("modal-ficha-panel")).toBeVisible();
    await page.getByTestId("modal-tab-vista").click();
    await expect(page.getByTestId("modal-active-garment")).toBeVisible();

    const sizeButtons = page
      .getByTestId("modal-size-selector")
      .locator("button");
    if ((await sizeButtons.count()) > 1) {
      await sizeButtons.nth(1).click();
      await expect(sizeButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    }

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("garment-detail-modal")).not.toBeVisible();
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("captures visual audit screenshots for the active viewport", async ({
    page,
  }) => {
    ensureVisualAuditDir();
    const width = page.viewportSize()?.width ?? 0;

    await page.goto("/perchero");
    await waitForPercheroReady(page);
    await page.waitForTimeout(400);

    if (width >= 1200) {
      await page.screenshot({
        path: "test-results/visual-audit/perchero-desktop.png",
        fullPage: false,
      });

      await page.evaluate(() => window.scrollTo(0, 120));
      await page.getByTestId("rack-garment-item").nth(2).hover();
      await page.waitForTimeout(450);
      await page.screenshot({
        path: "test-results/visual-audit/perchero-parting-hover.png",
        fullPage: false,
      });

      await page.getByTestId("rack-spotlight-detail").click();
      await expect(page.getByTestId("garment-detail-modal")).toBeVisible();
      await page.waitForTimeout(400);
      await page.screenshot({
        path: "test-results/visual-audit/modal-bokeh-desktop.png",
        fullPage: false,
      });
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("garment-detail-modal")).not.toBeVisible();

      const cardFavorites = page.locator('[data-testid^="garment-card-fav-"]');
      await cardFavorites.nth(0).scrollIntoViewIfNeeded();
      await cardFavorites.nth(0).click();
      await expect(page.getByTestId("navbar-favorites-count")).toHaveText("1");
      await cardFavorites.nth(1).scrollIntoViewIfNeeded();
      await cardFavorites.nth(1).click();
      await expect(page.getByTestId("navbar-favorites-count")).toHaveText("2");
      await page.getByTestId("navbar-favorites-btn").click();
      await expect(page.getByTestId("favorites-drawer")).toBeVisible();
      const drawerImages = page.getByTestId("favorites-drawer").locator("img");
      await expect(drawerImages).toHaveCount(2);
      for (let index = 0; index < 2; index += 1) {
        await expect
          .poll(async () =>
            drawerImages.nth(index).evaluate((element) => {
              const image = element as HTMLImageElement;
              return image.complete && image.naturalWidth > 0;
            }),
          )
          .toBe(true);
      }
      await page.waitForTimeout(400);
      await page.screenshot({
        path: "test-results/visual-audit/favorites-drawer.png",
        fullPage: false,
      });
    }

    if (width <= 450) {
      await page.screenshot({
        path: "test-results/visual-audit/perchero-mobile.png",
        fullPage: false,
      });
      await openRackGarment(page, 0);
      await expect(page.getByTestId("garment-detail-modal")).toBeVisible();
      await page.waitForTimeout(400);
      await page.screenshot({
        path: "test-results/visual-audit/modal-bokeh-mobile.png",
        fullPage: false,
      });
    }

    if (width > 450 && width < 1200) {
      await page.screenshot({
        path: "test-results/visual-audit/perchero-tablet.png",
        fullPage: false,
      });
      await expect(page.getByTestId("rack-chrome-rod")).toBeVisible();
    }
  });
});
