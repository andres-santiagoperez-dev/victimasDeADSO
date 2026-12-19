import { expect, test } from "@playwright/test";
import {
  CATALOG_COUNTS,
  assertVisibleImagesLoaded,
  attachPageErrorCollectors,
  computedTransformX,
  garmentItemCount,
  gridCardCount,
  waitForPercheroReady,
  waitForUrlQuery,
} from "./helpers";

test.describe("Perchero rail, filters, and geometry", () => {
  test("loads /perchero with healthy images and no console errors", async ({
    page,
  }) => {
    const errors = attachPageErrorCollectors(page);
    await page.goto("/perchero");
    await waitForPercheroReady(page);
    await assertVisibleImagesLoaded(page);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("craft pills show catalog counts and filter the rail", async ({
    page,
  }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    await expect(page.getByTestId("craft-pill-all")).toHaveAttribute(
      "data-count",
      String(CATALOG_COUNTS.all),
    );
    await expect(page.getByTestId("craft-pill-bordado")).toHaveAttribute(
      "data-count",
      String(CATALOG_COUNTS.bordado),
    );
    await expect(page.getByTestId("craft-pill-medida")).toHaveAttribute(
      "data-count",
      String(CATALOG_COUNTS.medida),
    );
    await expect(page.getByTestId("craft-pill-lotes")).toHaveAttribute(
      "data-count",
      String(CATALOG_COUNTS.lotes),
    );
    await expect(page.getByTestId("craft-pill-arreglos")).toHaveAttribute(
      "data-count",
      String(CATALOG_COUNTS.arreglos),
    );

    await expect(page.getByTestId("craft-pill-all")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(await garmentItemCount(page)).toBe(CATALOG_COUNTS.all);
    expect(await gridCardCount(page)).toBe(CATALOG_COUNTS.all);

    await page.getByTestId("craft-pill-bordado").click();
    await expect(page.getByTestId("craft-pill-bordado")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await waitForUrlQuery(page, (params) => params.get("oficio") === "bordado");
    await expect(page.getByTestId("rack-garment-item")).toHaveCount(
      CATALOG_COUNTS.bordado,
    );
    expect(await gridCardCount(page)).toBe(CATALOG_COUNTS.bordado);

    await page.getByTestId("craft-pill-all").click();
    await expect(page.getByTestId("craft-pill-all")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await waitForUrlQuery(page, (params) => !params.has("oficio"));
    await expect(page.getByTestId("rack-garment-item")).toHaveCount(
      CATALOG_COUNTS.all,
    );
    expect(await gridCardCount(page)).toBe(CATALOG_COUNTS.all);
  });

  test("advanced filters panel searches, facets, syncs the URL, and clears", async ({
    page,
  }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    await expect(page.getByTestId("advanced-filters-panel")).not.toBeVisible();
    await page.getByTestId("advanced-filters-toggle").click();
    await expect(page.getByTestId("advanced-filters-panel")).toBeVisible();

    await page.getByTestId("filter-search").fill("esmeralda");
    await waitForUrlQuery(page, (params) => params.get("q") === "esmeralda");
    await expect(page.getByTestId("active-filter-chips")).toBeVisible();
    await expect(page.getByTestId("active-filter-chips")).toContainText(
      "esmeralda",
    );
    expect(await garmentItemCount(page)).toBeGreaterThan(0);
    expect(await garmentItemCount(page)).toBeLessThan(CATALOG_COUNTS.all);

    await page.getByTestId("clear-filters-btn").click();
    await expect(page.getByTestId("rack-garment-item")).toHaveCount(
      CATALOG_COUNTS.all,
    );

    if (!(await page.getByTestId("advanced-filters-panel").isVisible())) {
      await page.getByTestId("advanced-filters-toggle").click();
    }

    await page.getByTestId("filter-workshop").selectOption("taller-martha");
    await waitForUrlQuery(
      page,
      (params) => params.get("taller") === "taller-martha",
    );
    await expect(page.getByTestId("active-filter-chips")).toContainText(
      "Taller Doña Martha",
    );
    expect(await garmentItemCount(page)).toBeGreaterThan(0);
    expect(await garmentItemCount(page)).toBeLessThan(CATALOG_COUNTS.all);

    await page.getByTestId("clear-filters-btn").click();
    await expect(page.getByTestId("rack-garment-item")).toHaveCount(
      CATALOG_COUNTS.all,
    );

    if (!(await page.getByTestId("advanced-filters-panel").isVisible())) {
      await page.getByTestId("advanced-filters-toggle").click();
    }

    await page.getByTestId("filter-size-L").click();
    await waitForUrlQuery(page, (params) => params.get("talla") === "L");
    await expect(page.getByTestId("filter-size-L")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("active-filter-chips")).toContainText("Talla: L");
    expect(await garmentItemCount(page)).toBeGreaterThan(0);
    expect(await garmentItemCount(page)).toBeLessThan(CATALOG_COUNTS.all);

    await page.getByTestId("clear-filters-btn").click();
    await expect(page.getByTestId("rack-garment-item")).toHaveCount(
      CATALOG_COUNTS.all,
    );

    if (!(await page.getByTestId("advanced-filters-panel").isVisible())) {
      await page.getByTestId("advanced-filters-toggle").click();
    }

    await page.getByTestId("filter-color-Esmeralda").click();
    await waitForUrlQuery(page, (params) => params.get("color") === "Esmeralda");
    await expect(page.getByTestId("filter-color-Esmeralda")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("active-filter-chips")).toContainText(
      "Color: Esmeralda",
    );
    expect(await garmentItemCount(page)).toBeGreaterThan(0);
    expect(await garmentItemCount(page)).toBeLessThan(CATALOG_COUNTS.all);

    await page.getByTestId("clear-filters-btn").click();
    await expect(page.getByTestId("rack-garment-item")).toHaveCount(
      CATALOG_COUNTS.all,
    );

    if (!(await page.getByTestId("advanced-filters-panel").isVisible())) {
      await page.getByTestId("advanced-filters-toggle").click();
    }

    await page.getByTestId("filter-ready").click();
    await waitForUrlQuery(page, (params) => params.get("entrega") === "true");
    await expect(page.getByTestId("filter-ready")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("active-filter-chips")).toContainText(
      "Entrega inmediata",
    );
    expect(await garmentItemCount(page)).toBeGreaterThan(0);
    expect(await garmentItemCount(page)).toBeLessThan(CATALOG_COUNTS.all);

    await page.getByTestId("clear-filters-btn").click();
    await waitForUrlQuery(page, (params) => params.toString() === "");
    await expect(page.getByTestId("rack-garment-item")).toHaveCount(
      CATALOG_COUNTS.all,
    );
    expect(await gridCardCount(page)).toBe(CATALOG_COUNTS.all);
    await expect(page.getByTestId("active-filter-chips")).toHaveCount(0);
  });

  test("garments hang on the chrome rod and part around the featured piece", async ({
    page,
  }) => {
    await page.goto("/perchero");
    await waitForPercheroReady(page);

    const rod = page.getByTestId("rack-chrome-rod");
    const rodBox = await rod.boundingBox();
    expect(rodBox).not.toBeNull();

    const garments = page.getByTestId("rack-garment-item");
    const garmentTotal = await garments.count();
    expect(garmentTotal).toBe(CATALOG_COUNTS.all);

    let visibleChecked = 0;
    for (let index = 0; index < garmentTotal; index += 1) {
      const item = garments.nth(index);
      const box = await item.boundingBox();
      if (!box || !rodBox) {
        continue;
      }
      const intersectsViewport =
        box.x + box.width > 0 &&
        box.x < (page.viewportSize()?.width ?? 0) &&
        box.y + box.height > 0 &&
        box.y < (page.viewportSize()?.height ?? 0);
      if (!intersectsViewport) {
        continue;
      }
      visibleChecked += 1;
      expect(box.y).toBeLessThanOrEqual(rodBox.y + rodBox.height);
      expect(box.y).toBeGreaterThanOrEqual(rodBox.y - 30);
    }
    expect(visibleChecked).toBeGreaterThan(0);

    const third = garments.nth(2);
    await third.scrollIntoViewIfNeeded();
    await third.hover();
    await page.waitForTimeout(450);

    const featuredTitle = await third.locator("img").getAttribute("alt");
    expect(featuredTitle).toBeTruthy();
    await expect(page.getByTestId("rack-spotlight-title")).toHaveText(
      featuredTitle ?? "",
    );
    await expect(third).toHaveAttribute("data-featured", "true");

    const left = garments.nth(1);
    const right = garments.nth(3);
    const leftParting = Number(await left.getAttribute("data-parting-x"));
    const rightParting = Number(await right.getAttribute("data-parting-x"));
    expect(leftParting).toBeLessThan(0);
    expect(rightParting).toBeGreaterThan(0);

    const leftShift = await computedTransformX(page, "rack-garment-item", 1);
    const rightShift = await computedTransformX(page, "rack-garment-item", 3);
    expect(leftShift).toBeLessThan(0);
    expect(rightShift).toBeGreaterThan(0);

    const previousTitle = await page
      .getByTestId("rack-spotlight-title")
      .innerText();
    await page.getByTestId("rack-scroll-next").click();
    await page.waitForTimeout(450);
    await expect(page.getByTestId("rack-spotlight-title")).not.toHaveText(
      previousTitle,
    );
  });
});
