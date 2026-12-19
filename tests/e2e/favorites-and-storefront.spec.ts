import { expect, test } from "@playwright/test";
import {
  assertVisibleImagesLoaded,
  attachPageErrorCollectors,
  clearFavoritesStorage,
  openRackGarment,
  waitForPercheroReady,
} from "./helpers";

test.describe("Favorites and storefront surfaces", () => {
  test.beforeEach(async ({ page }) => {
    await clearFavoritesStorage(page);
  });

  test("favorites persist across rack, modal, cards, and the drawer", async ({
    page,
  }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    const firstGarmentId = await page
      .getByTestId("rack-garment-item")
      .first()
      .getAttribute("data-garment-id");
    expect(firstGarmentId).toBeTruthy();

    await page.getByTestId("rack-spotlight-favorite").click();
    await expect(page.getByTestId("navbar-favorites-count")).toHaveText("1");

    await openRackGarment(page, 1);
    await page.getByTestId("modal-favorite-btn").click();
    await expect(page.getByTestId("navbar-favorites-count")).toHaveText("2");
    await page.getByTestId("modal-close-btn").click();
    await expect(page.getByTestId("garment-detail-modal")).not.toBeVisible();

    const thirdCardFav = page.locator('[data-testid^="garment-card-fav-"]').nth(2);
    await thirdCardFav.scrollIntoViewIfNeeded();
    await thirdCardFav.click();
    await expect(page.getByTestId("navbar-favorites-count")).toHaveText("3");

    await page.getByTestId("navbar-favorites-btn").click();
    await expect(page.getByTestId("favorites-drawer")).toBeVisible();

    const drawerImages = page.getByTestId("favorites-drawer").locator("img");
    await expect(drawerImages).toHaveCount(3);
    const imageCount = await drawerImages.count();
    for (let index = 0; index < imageCount; index += 1) {
      const image = drawerImages.nth(index);
      await expect(image).toHaveClass(/object-contain/);
      await expect
        .poll(async () =>
          image.evaluate(
            (element) =>
              (element as HTMLImageElement).complete &&
              (element as HTMLImageElement).naturalWidth > 0,
          ),
        )
        .toBe(true);
    }

    const removeButtons = page.locator('[data-testid^="favorites-remove-"]');
    const firstRemoveId = await removeButtons
      .first()
      .getAttribute("data-testid");
    expect(firstRemoveId).toBeTruthy();
    const removedGarmentId = (firstRemoveId ?? "").replace(
      "favorites-remove-",
      "",
    );
    await removeButtons.first().click();
    await expect(
      page.getByTestId(`favorites-item-${removedGarmentId}`),
    ).toHaveCount(0);
    await expect(page.getByTestId("navbar-favorites-count")).toHaveText("2");

    await page.getByTestId("favorites-drawer-close").click();
    await expect(page.getByTestId("favorites-drawer")).not.toBeVisible();
  });

  test("home storefront cards open the bokeh detail modal", async ({ page }) => {
    const errors = attachPageErrorCollectors(page);
    await page.goto("/");
    const firstCard = page.locator('[data-testid^="garment-card-"]').first();
    await firstCard.scrollIntoViewIfNeeded();
    await expect(firstCard).toBeVisible();
    await assertVisibleImagesLoaded(page);

    const cardImages = page.locator('[data-testid^="garment-card-"] img');
    const cardImageCount = await cardImages.count();
    expect(cardImageCount).toBeGreaterThan(0);
    for (let index = 0; index < cardImageCount; index += 1) {
      await expect
        .poll(async () =>
          cardImages.nth(index).evaluate((element) => {
            const image = element as HTMLImageElement;
            return image.complete && image.naturalWidth > 0;
          }),
        )
        .toBe(true);
    }

    await firstCard.getByRole("button", { name: "Ver detalle" }).click();
    await expect(page.getByTestId("garment-detail-modal")).toBeVisible();
    await expect(page.getByTestId("modal-chrome-rod")).toBeVisible();
    await expect(page.getByTestId("modal-neighbor-prev")).toBeVisible();
    await expect(page.getByTestId("modal-active-garment")).toBeVisible();
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("workshop storefront cards open the detail modal", async ({ page }) => {
    const errors = attachPageErrorCollectors(page);
    await page.goto("/talleres/taller-martha");
    const firstCard = page.locator('[data-testid^="garment-card-"]').first();
    await firstCard.scrollIntoViewIfNeeded();
    await expect(firstCard).toBeVisible();
    await assertVisibleImagesLoaded(page);

    const cardImages = page.locator('[data-testid^="garment-card-"] img');
    const cardImageCount = await cardImages.count();
    expect(cardImageCount).toBeGreaterThan(0);
    for (let index = 0; index < cardImageCount; index += 1) {
      await expect
        .poll(async () =>
          cardImages.nth(index).evaluate((element) => {
            const image = element as HTMLImageElement;
            return image.complete && image.naturalWidth > 0;
          }),
        )
        .toBe(true);
    }

    await firstCard.getByRole("button", { name: "Ver detalle" }).click();
    await expect(page.getByTestId("garment-detail-modal")).toBeVisible();
    await expect(page.getByTestId("modal-chrome-rod")).toBeVisible();
    expect(errors, errors.join("\n")).toEqual([]);
  });
});
