import { expect, type Page } from "@playwright/test";
import fs from "node:fs";

export const FAVORITES_STORAGE_KEY = "hilvan:favorites:v1";

export const CATALOG_COUNTS = {
  all: 12,
  bordado: 5,
  medida: 3,
  lotes: 2,
  arreglos: 2,
} as const;

export function attachPageErrorCollectors(page: Page): string[] {
  const errors: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`console.error: ${message.text()}`);
    }
  });

  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });

  return errors;
}

export async function clearFavoritesStorage(page: Page): Promise<void> {
  await page.addInitScript((storageKey) => {
    window.localStorage.removeItem(storageKey);
  }, FAVORITES_STORAGE_KEY);
}

export async function waitForPercheroReady(page: Page): Promise<void> {
  await expect(page.getByTestId("craft-pill-all")).toBeVisible();
  await expect(page.getByTestId("rack-chrome-rod")).toBeVisible();
  await expect(page.getByTestId("rack-garment-item").first()).toBeVisible();
}

export async function openRackGarment(
  page: Page,
  index = 0,
): Promise<void> {
  const garment = page.getByTestId("rack-garment-item").nth(index);
  await garment.scrollIntoViewIfNeeded();
  await garment.hover();
  await garment.click();
  await expect(page.getByTestId("garment-detail-modal")).toBeVisible();
}

export async function scrollPageToLoadImages(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const pause = (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
      });
    const total = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
    );
    for (let offset = 0; offset < total; offset += Math.max(window.innerHeight, 240)) {
      window.scrollTo(0, offset);
      await pause(40);
    }
    window.scrollTo(0, 0);
    await pause(80);
  });
}

export async function assertVisibleImagesLoaded(page: Page): Promise<void> {
  const cards = page.locator('[data-testid^="garment-card-"]:not([data-testid^="garment-card-fav-"])');
  const cardCount = await cards.count();
  for (let index = 0; index < cardCount; index += 1) {
    await cards.nth(index).scrollIntoViewIfNeeded();
  }

  const images = page.locator("img");
  const imageCount = await images.count();
  for (let index = 0; index < imageCount; index += 1) {
    const image = images.nth(index);
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(async () =>
        image.evaluate((element) => {
          const img = element as HTMLImageElement;
          return img.complete && img.naturalWidth > 0;
        }),
      )
      .toBe(true);
  }

  await scrollPageToLoadImages(page);

  await expect
    .poll(async () => {
      return page.evaluate(() => {
        const pageImages = Array.from(document.querySelectorAll("img"));
        return pageImages
          .filter((image) => {
            const style = window.getComputedStyle(image);
            const rect = image.getBoundingClientRect();
            const rendered =
              style.display !== "none" &&
              style.visibility !== "hidden" &&
              Number(style.opacity) !== 0 &&
              rect.width > 0 &&
              rect.height > 0;
            return rendered && !(image.complete && image.naturalWidth > 0);
          })
          .map((image) => image.currentSrc || image.src || image.alt);
      });
    })
    .toEqual([]);
}

export async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    overflow.scrollWidth,
    `horizontal overflow: scrollWidth ${overflow.scrollWidth} > innerWidth ${overflow.innerWidth}`,
  ).toBeLessThanOrEqual(overflow.innerWidth);
}

export async function garmentItemCount(page: Page): Promise<number> {
  return page.getByTestId("rack-garment-item").count();
}

export async function gridCardCount(page: Page): Promise<number> {
  return page.locator('[data-testid^="garment-card-"]:not([data-testid^="garment-card-fav-"])').count();
}

export function parseTranslateX(transform: string): number {
  if (!transform || transform === "none") {
    return 0;
  }

  const matrix3d = transform.match(/matrix3d\((.+)\)/);
  if (matrix3d) {
    const values = matrix3d[1].split(",").map((part) => Number(part.trim()));
    return values[12] ?? 0;
  }

  const matrix = transform.match(/matrix\((.+)\)/);
  if (matrix) {
    const values = matrix[1].split(",").map((part) => Number(part.trim()));
    return values[4] ?? 0;
  }

  const translate = transform.match(/translate(?:3d|X)?\((-?[\d.]+)px/);
  if (translate) {
    return Number(translate[1]);
  }

  return 0;
}

export async function computedTransformX(
  page: Page,
  testId: string,
  index: number,
): Promise<number> {
  const transform = await page
    .getByTestId(testId)
    .nth(index)
    .evaluate((element) => window.getComputedStyle(element).transform);
  return parseTranslateX(transform);
}

export function ensureVisualAuditDir(): void {
  fs.mkdirSync("test-results/visual-audit", { recursive: true });
}

export async function waitForUrlQuery(
  page: Page,
  predicate: (params: URLSearchParams) => boolean,
): Promise<void> {
  await expect
    .poll(() => {
      const url = new URL(page.url());
      return predicate(url.searchParams);
    })
    .toBe(true);
}
