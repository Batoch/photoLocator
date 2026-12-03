import { expect, test, type Page } from "@playwright/test";

const fixture = (name: string) => `tests/fixtures/${name}`;

async function upload(page: Page, name: string) {
  await page.getByTestId("file-input").setInputFiles(fixture(name));
}

test.describe("language", () => {
  test.use({ locale: "ko-KR" });

  test("follows the browser, can be switched and is remembered", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("이 사진은 어디에서 찍었을까요?");

    await page.getByTestId("select-language").selectOption("fr");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Où cette photo a-t-elle été prise ?");
    await expect(page).toHaveTitle(/Trouvez où vos photos/);

    await page.reload();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Où cette photo a-t-elle été prise ?");
  });

  test("?lang= overrides the browser language", async ({ page }) => {
    await page.goto("/?lang=en");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("Where was this photo taken?");
  });
});

test.describe("photo", () => {
  test.use({ locale: "en-US" });

  test("shows the location and the map", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg");
    await expect(page.getByTestId("text-latitude")).toHaveText("48.858400°");
    await expect(page.getByTestId("text-longitude")).toHaveText("2.294500°");
    await expect(page.getByTestId("text-altitude")).toHaveText("35 m");
    await expect(page.getByTestId("text-datetime")).toHaveText("July 14, 2024 at 03:30 PM");
    await expect(page.getByTestId("text-camera")).toHaveText("Apple iPhone 15");
    await expect(page.getByTestId("map").locator("canvas")).toBeVisible();
  });

  test("switching language keeps the photo", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg");
    await expect(page.getByTestId("map").locator("canvas")).toBeVisible();
    await page.getByTestId("select-language").selectOption("ko");
    await expect(page.getByTestId("text-datetime")).toHaveText("2024년 7월 14일 오후 03:30");
    await expect(page.getByTestId("map").locator("canvas")).toBeVisible();
  });

  test("the map comes back after 'New photo' (regression)", async ({ page }) => {
    await page.goto("/");
    await upload(page, "paris.jpg");
    await expect(page.getByTestId("map").locator("canvas")).toBeVisible();
    await page.getByTestId("button-reset").click();
    await upload(page, "rio.jpg");
    await expect(page.getByTestId("text-latitude")).toHaveText("-22.951900°");
    await expect(page.getByTestId("map").locator("canvas")).toBeVisible();
  });

  test("explains when a photo has no GPS data", async ({ page }) => {
    await page.goto("/");
    await upload(page, "no-gps.jpg");
    await expect(page.getByTestId("error-message")).toContainText("This photo has no GPS data");
    await expect(page.getByText("No location available")).toBeVisible();
  });

  test("the upload zone works from the keyboard", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("upload-zone").focus();
    const chooser = page.waitForEvent("filechooser");
    await page.keyboard.press("Enter");
    await (await chooser).setFiles(fixture("paris.jpg"));
    await expect(page.getByTestId("text-latitude")).toHaveText("48.858400°");
  });
});
