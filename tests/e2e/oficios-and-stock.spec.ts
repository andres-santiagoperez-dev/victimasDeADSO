import { expect, test } from "@playwright/test";
import {
  assertNoHorizontalOverflow,
  attachPageErrorCollectors,
  clearFavoritesStorage,
  garmentItemCount,
  gridCardCount,
  openRackGarment,
  waitForPercheroReady,
  waitForUrlQuery,
} from "./helpers";

test.describe("Oficios auto-focus and product stock", () => {
  test("clicking a craft in /oficios updates and focuses the lower craft card", async ({
    page,
  }) => {
    const errors = attachPageErrorCollectors(page);
    await page.goto("/oficios");

    const spotlightCard = page.getByTestId("oficio-spotlight-card");
    await expect(spotlightCard).toBeVisible();
    await expect(spotlightCard).toHaveAttribute("data-active-craft", "bordado");

    await page.getByTestId("craft-card-medida").click();

    await expect(spotlightCard).toHaveAttribute("data-active-craft", "medida");
    await expect(page.locator("#oficio-spotlight-heading")).toHaveText(
      "Modistería a Medida",
    );

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const active = document.activeElement as HTMLElement | null;
          return active?.dataset.testid ?? null;
        }),
      )
      .toBe("oficio-spotlight-card");

    await expect
      .poll(async () => {
        const box = await spotlightCard.boundingBox();
        const viewport = page.viewportSize();
        if (!box || !viewport) return false;
        return box.y >= 0 && box.y < viewport.height;
      })
      .toBe(true);

    await expect(
      page.getByTestId("oficio-garment-stock-gar-vestido-esmeralda"),
    ).toContainText("Bajo pedido");
    await expect(
      page.getByTestId("oficio-garment-stock-gar-chaleco-mostaza"),
    ).toContainText("3 en stock");

    await page.getByTestId("craft-card-arreglos").click();
    await expect(spotlightCard).toHaveAttribute(
      "data-active-craft",
      "arreglos",
    );
    await expect(page.locator("#oficio-spotlight-heading")).toHaveText(
      "Arreglos y Transformaciones",
    );
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const active = document.activeElement as HTMLElement | null;
          return active?.dataset.testid ?? null;
        }),
      )
      .toBe("oficio-spotlight-card");

    await assertNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("displays product stock across cards, rack spotlight, modal, drawer, and filters by stock", async ({
    page,
  }) => {
    const errors = attachPageErrorCollectors(page);
    await clearFavoritesStorage(page);
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    await expect(page.getByTestId("rack-spotlight-stock")).toContainText(
      "4 en stock",
    );
    await expect(
      page.getByTestId("garment-stock-gar-blusa-deshilada"),
    ).toContainText("4 en stock");
    await expect(
      page.getByTestId("garment-stock-gar-blusa-indigo"),
    ).toContainText("Última unidad");
    await expect(
      page.getByTestId("garment-stock-gar-vestido-esmeralda"),
    ).toContainText("Bajo pedido");

    await openRackGarment(page, 0);
    await expect(page.getByTestId("modal-stock-badge")).toContainText(
      "4 en stock",
    );
    await page.getByTestId("modal-tab-ficha").click();
    await expect(page.getByTestId("modal-ficha-stock")).toContainText(
      "4 unidades disponibles en taller",
    );
    await page.getByTestId("modal-favorite-btn").click();
    await page.getByTestId("modal-close-btn").click();

    await page.getByTestId("navbar-favorites-btn").click();
    await expect(
      page.getByTestId("favorites-stock-gar-blusa-deshilada"),
    ).toContainText("4 en stock");
    await page.getByTestId("favorites-drawer-close").click();

    await page.getByTestId("advanced-filters-toggle").click();
    await page.getByTestId("filter-in-stock").click();
    await expect(page.getByTestId("filter-in-stock")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await waitForUrlQuery(page, (params) => params.get("stock") === "true");
    await expect.poll(() => garmentItemCount(page)).toBe(6);
    await expect.poll(() => gridCardCount(page)).toBe(6);
    await expect(page.getByTestId("active-filter-chips")).toContainText(
      "Con stock",
    );

    await page.getByTestId("clear-filters-btn").click();
    await waitForUrlQuery(page, (params) => params.toString() === "");
    await expect.poll(() => garmentItemCount(page)).toBe(12);

    expect(errors).toEqual([]);
  });
});
