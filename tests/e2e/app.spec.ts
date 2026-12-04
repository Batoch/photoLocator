import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { readPhoto } from "../../src/lib/exif";

const fixture = (name: string) => `tests/fixtures/${name}`;

async function upload(page: Page, ...names: string[]) {
  await page.getByTestId("file-input").setInputFiles(names.map(fixture));
}

/** Answers Nominatim requests locally and records them. */
async function mockNominatim(page: Page) {
  const requests: string[] = [];
  await page.route("https://nominatim.openstreetmap.org/**", (route) => {
    requests.push(route.request().url());
    return route.fulfill({
      json: {
        display_name: "Avenue Gustave Eiffel, Paris, Île-de-France, France",
        address: { road: "Avenue Gustave Eiffel", city: "Paris", country: "France" },
      },
    });
  });
  return requests;
}

const map = (page: Page) => page.getByTestId("map").locator("canvas");

async function centerOf(page: Page, testId: string) {
  const box = (await page.getByTestId(testId).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Waits until the markers are (or are not) inside the visible map area. */
async function expectInView(page: Page, testIds: string[], inView = true) {
  await expect(async () => {
    const area = (await page.getByTestId("map").boundingBox())!;
    for (const id of testIds) {
      const { x, y } = await centerOf(page, id);
      const inside = x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height;
      expect(inside, id).toBe(inView);
    }
  }).toPass({ timeout: 5000 });
}

/** Waits until the map has flown to the marker (it sits in the middle of the map). */
async function expectCentered(page: Page, testId: string) {
  await expect(async () => {
    const area = (await page.getByTestId("map").boundingBox())!;
    const { x, y } = await centerOf(page, testId);
    expect(Math.abs(x - (area.x + area.width / 2))).toBeLessThan(20);
    expect(Math.abs(y - (area.y + area.height / 2))).toBeLessThan(20);
  }).toPass({ timeout: 5000 });
}

test.describe("language", () => {
  test.use({ locale: "ko-KR" });

  test("follows the browser, can be switched and is remembered", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("이 사진들은 어디에서 찍었을까요?");

    await page.getByTestId("select-language").selectOption("fr");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Où ces photos ont-elles été prises ?");
    await expect(page).toHaveTitle(/Trouvez où vos photos/);

    await page.reload();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Où ces photos ont-elles été prises ?");
  });

  test("?lang= overrides the browser language", async ({ page }) => {
    await page.goto("/?lang=en");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Where were these photos taken?");
  });
});

test.describe("photos", () => {
  test.use({ locale: "en-US", permissions: ["clipboard-read", "clipboard-write"] });

  test("shows the location and the map", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg");
    await expect(page.getByTestId("text-latitude")).toHaveText("48.858400°");
    await expect(page.getByTestId("text-longitude")).toHaveText("2.294500°");
    await expect(page.getByTestId("text-altitude")).toHaveText("35 m");
    // Same time zone as this device (Europe/Paris): no second time.
    await expect(page.getByTestId("text-datetime")).toHaveText("July 14, 2024 at 03:30 PM GMT+2");
    await expect(page.getByTestId("text-camera")).toHaveText("Apple iPhone 15");
    await expect(map(page)).toBeVisible();
    await expect(page.locator(".maplibregl-ctrl-fullscreen")).toBeVisible();
    // A single photo doesn't need a list.
    await expect(page.getByTestId("photo-list")).toHaveCount(0);
  });

  test("several photos: list, numbered markers, selection", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg", "rio.jpg", "no-gps.jpg");
    await expect(page.getByTestId("photo-count")).toHaveText("3 photos");
    await expect(page.getByTestId("photo-item-3")).toContainText("No GPS data");
    await expect(page.getByTestId("marker-1")).toBeVisible();
    await expect(page.getByTestId("marker-2")).toBeVisible();
    await expect(page.getByTestId("marker-3")).toHaveCount(0);

    // The first added photo is selected; clicking a marker or a list item selects another.
    await expect(page.getByTestId("text-latitude")).toHaveText("48.858400°");
    await page.getByTestId("marker-2").click();
    await expect(page.getByTestId("text-latitude")).toHaveText("-22.951900°");
    await expect(page.getByTestId("marker-2")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("photo-item-1").getByRole("button").first().click();
    await expect(page.getByTestId("text-latitude")).toHaveText("48.858400°");

    // Photos can be added and removed.
    await page.getByTestId("file-input").setInputFiles(fixture("seoul.jpg"));
    await expect(page.getByTestId("photo-count")).toHaveText("4 photos");
    await expect(page.getByTestId("marker-4")).toBeVisible();
    await page
      .getByTestId("photo-item-1")
      .getByRole("button", { name: /Remove/ })
      .click();
    await expect(page.getByTestId("photo-count")).toHaveText("3 photos");
  });

  test("clicking a photo zooms on it, even when it is already selected", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg", "rio.jpg");
    await expect(page.getByTestId("marker-2")).toBeVisible();
    // Both photos are framed; photo 1 (Paris) is selected.
    await expectInView(page, ["marker-1", "marker-2"]);
    await expect(page.getByTestId("marker-1")).toHaveAttribute("aria-pressed", "true");

    // Clicking the selected photo in the list zooms on it (Rio is then out of view).
    await page.getByTestId("photo-item-1").getByRole("button").first().click();
    await expectCentered(page, "marker-1");
    await expectInView(page, ["marker-2"], false);

    // Adding a photo frames everything again…
    await page.getByTestId("file-input").setInputFiles(fixture("seoul.jpg"));
    await expect(page.getByTestId("marker-3")).toBeVisible();
    await expectInView(page, ["marker-1", "marker-2", "marker-3"]);
    // …and clicking the new (already selected) photo's marker zooms on it.
    await expect(page.getByTestId("marker-3")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("marker-3").click();
    await expectCentered(page, "marker-3");
    await expectInView(page, ["marker-1", "marker-2"], false);
  });

  test("the map comes back after 'Clear all' (regression)", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg");
    await expect(map(page)).toBeVisible();
    await page.getByTestId("button-reset").click();
    await upload(page, "rio.jpg");
    await expect(page.getByTestId("text-latitude")).toHaveText("-22.951900°");
    await expect(map(page)).toBeVisible();
  });

  test("explains why a photo has no location", async ({ page }) => {
    await page.goto("/");
    await upload(page, "exif-no-gps.jpg");
    await expect(page.getByTestId("no-gps-help")).toContainText(
      "This photo has metadata (Canon EOS R6) but no position",
    );
    await expect(page.getByTestId("no-gps-help")).toContainText("as a document");
    await page.getByTestId("button-reset").click();
    await upload(page, "no-gps.jpg");
    await expect(page.getByTestId("no-gps-help")).toContainText("no metadata at all");
    await expect(page.getByText("No location available")).toBeVisible();
  });

  test("says when the location was removed, and has no Android tip elsewhere", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('input[type="file"]')).not.toHaveAttribute("accept", /octet-stream/);
    await upload(page, "android-picker.jpg");
    await expect(page.getByTestId("no-gps-help")).toContainText("The position was removed from this photo");
    await expect(page.getByTestId("tip-android")).toHaveCount(0);
    await expect(page.getByTestId("map")).toHaveCount(0);
  });

  test("HEIC: location, direction and a decoded preview", async ({ page }) => {
    await page.goto("/");
    await upload(page, "seoul.heic");
    await expect(page.getByTestId("text-latitude")).toHaveText("37.579600°");
    await expect(page.getByTestId("text-heading")).toHaveText("226° SW");
    // Chromium can't display HEIC: the preview is decoded with libheif.
    const preview = page.getByTestId("photo-preview").locator("img");
    await expect(preview).toBeVisible({ timeout: 20_000 });
    expect(await preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(96);
    await expect(page.locator(".pl-cone")).toHaveCount(1);
  });

  test("technical details", async ({ page }) => {
    await page.goto("/");
    await upload(page, "seoul.jpg");
    await page.getByTestId("tech-details").locator("summary").click();
    const details = page.getByTestId("tech-details");
    for (const text of [
      "iPhone 15 Pro back triple camera",
      "6.8 mm (24 mm equiv.)",
      "f/1.8",
      "1/120 s",
      "ISO 50",
      "96 × 64",
    ]) {
      await expect(details).toContainText(text);
    }
  });

  test("copy coordinates and map links", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg");
    await page.getByTestId("copy-dms").click();
    await expect(page.getByTestId("copy-dms")).toContainText("Copied!");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`48°51'30.2"N 2°17'40.2"E`);
    await page.getByTestId("copy-decimal").click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("48.858400, 2.294500");
    await expect(page.getByTestId("link-google")).toHaveAttribute("href", /query=48\.858400,2\.294500/);
    await expect(page.getByTestId("link-apple")).toHaveAttribute("href", /maps\.apple\.com/);
    await expect(page.getByTestId("link-osm")).toHaveAttribute("href", /mlat=48\.858400&mlon=2\.294500/);
  });

  test("share link opens the location without the photo", async ({ page, context }) => {
    await page.goto("/");
    await upload(page, "rio.jpg");
    await page.getByTestId("button-share").click();
    await expect(page.getByTestId("button-share")).toContainText("Link copied");
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(link).toMatch(/#lat=-22\.951900&lon=-43\.210500$/);

    const other = await context.newPage();
    await other.goto(link);
    await expect(other.getByTestId("text-latitude")).toHaveText("-22.951900°");
    await expect(map(other)).toBeVisible();
    await expect(other.getByTestId("photo-preview")).toHaveCount(0);
  });

  test("addresses are only looked up after opting in", async ({ page }) => {
    const requests = await mockNominatim(page);
    await page.goto("/");
    await upload(page, "paris.jpg", "rio.jpg");
    await expect(page.getByTestId("text-latitude")).toBeVisible();
    await page.waitForTimeout(500);
    expect(requests).toHaveLength(0);

    await page.getByTestId("button-show-address").click();
    await expect(page.getByTestId("text-address")).toHaveText("Avenue Gustave Eiffel, Paris, Île-de-France, France");
    await expect(page.getByTestId("photo-item-1")).toContainText("Paris, France");
    expect(requests[0]).toContain("accept-language=en");

    // The choice is remembered.
    await page.reload();
    await upload(page, "paris.jpg");
    await expect(page.getByTestId("text-address")).toContainText("Paris");
    await page.getByTestId("button-hide-addresses").click();
    await expect(page.getByTestId("button-show-address")).toBeVisible();
  });

  test("after a language change, the selected photo's address is looked up first", async ({ page }) => {
    const requests = await mockNominatim(page);
    await page.goto("/?lang=en");
    await upload(page, "paris.jpg", "rio.jpg", "seoul.jpg");
    await page.getByTestId("photo-item-3").getByRole("button").first().click();
    await page.getByTestId("button-show-address").click();
    for (const n of [1, 2, 3]) await expect(page.getByTestId(`photo-item-${n}`)).toContainText("Paris, France");
    expect(requests).toHaveLength(3);
    expect(requests[0]).toContain("lat=37.5796");

    await page.getByTestId("select-language").selectOption("fr");
    await expect.poll(() => requests.length).toBe(4);
    expect(requests[3]).toContain("lat=37.5796");
    expect(requests[3]).toContain("accept-language=fr");
    await expect.poll(() => requests.length, { timeout: 5000 }).toBe(6);
  });

  test("shows the capture time where it was taken, and on this device", async ({ page }) => {
    await page.goto("/");
    await upload(page, "new-york.jpg");
    await expect(page.getByTestId("text-datetime")).toHaveText(
      "December 31, 2024 at 11:30 PM GMT-5 (your time: January 1, 2025 at 05:30 AM GMT+1)",
    );
    await page.getByTestId("select-language").selectOption("fr");
    await expect(page.getByTestId("text-datetime")).toHaveText(
      "31 décembre 2024 à 23:30 UTC−5 (chez vous : 1 janvier 2025 à 05:30 UTC+1)",
    );
  });

  test("download without GPS", async ({ page }) => {
    await page.goto("/");
    await upload(page, "seoul.jpg");
    const download = page.waitForEvent("download");
    await page.getByTestId("button-strip-gps").click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("seoul-no-gps.jpg");
    const bytes = await readFile(await file.path());
    const result = await readPhoto(new Blob([bytes]));
    expect(result.ok && result.meta.location).toBeUndefined();
    expect(result.ok && result.meta.make).toBe("Apple");
  });

  test("paste an image with Ctrl+V", async ({ page }) => {
    await page.goto("/");
    const bytes = [...(await readFile(fixture("paris.jpg")))];
    await page.evaluate((data) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array(data)], "pasted.jpg", { type: "image/jpeg" }));
      window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: transfer }));
    }, bytes);
    await expect(page.getByTestId("text-latitude")).toHaveText("48.858400°");
  });

  test("the upload zone works from the keyboard", async ({ page }) => {
    // Listen before loading: Playwright enables file chooser interception asynchronously.
    const chooser = page.waitForEvent("filechooser");
    await page.goto("/");
    await page.getByTestId("upload-zone").focus();
    await page.keyboard.press("Enter");
    await (await chooser).setFiles(fixture("paris.jpg"));
    await expect(page.getByTestId("text-latitude")).toHaveText("48.858400°");
  });
});

test.describe("android", () => {
  test.use({
    locale: "en-US",
    userAgent:
      "Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
  });

  test("avoids the photo picker that removes the location, and explains it", async ({ page }) => {
    await page.goto("/");
    // A non-image type makes Chrome open the regular file chooser instead of the photo picker.
    await expect(page.locator('input[type="file"]')).toHaveAttribute("accept", /,application\/octet-stream$/);
    await upload(page, "exif-no-gps.jpg");
    await expect(page.getByTestId("tip-android")).toContainText("choose the photo with Files");
  });
});

test.describe("theme", () => {
  test.use({ colorScheme: "light" });

  test("cycles system → light → dark and is remembered", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).not.toHaveClass(/dark/);
    await page.getByTestId("button-theme").click(); // light
    await expect(html).not.toHaveClass(/dark/);
    await page.getByTestId("button-theme").click(); // dark
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await page.getByTestId("button-theme").click(); // back to system (light)
    await expect(html).not.toHaveClass(/dark/);
  });

  test.describe("system dark", () => {
    test.use({ colorScheme: "dark" });
    test("follows the system by default", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("html")).toHaveClass(/dark/);
    });
  });
});

test.describe("offline", () => {
  test("installable, works offline after the first visit", async ({ page, context }) => {
    await page.goto("/");
    const manifest = await (await page.request.get("/manifest.webmanifest")).json();
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);

    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // now controlled by the service worker
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
    await upload(page, "exif-no-gps.jpg");
    await expect(page.getByTestId("no-gps-help")).toBeVisible();
  });
});
