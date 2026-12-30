import { test, expect } from "@playwright/test";
test("calculate a Chennai assessment, save it and reopen it", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("http://127.0.0.1:5173/");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Usable roof area").fill("42");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Monthly consumption").fill("350");
  await page.getByRole("button", { name: "Run assessment" }).click();
  await expect(page.getByText("Year one net savings")).toBeVisible({
    timeout: 65000,
  });
  await expect(page.locator(".metrics").first()).toContainText("kWp");
  await page.getByRole("button", { name: "Save report" }).click();
  await expect(page.locator("dialog .saved")).toHaveCount(1);
  await page.locator(".saved button").first().click();
  await expect(page.getByText("Your solar report")).toBeVisible();
});
test("measure the roof and adjust its area", async ({ page }) => {
  await page.goto("http://127.0.0.1:5173/");
  await page.getByText("Draw rooftop").click();
  const map = page.locator(".tiles");
  for (const [x, y] of [
    [120, 120],
    [175, 120],
    [175, 170],
    [120, 170],
  ])
    await map.click({ position: { x, y } });
  await page.locator(".draw button").last().click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/Your outline covers/)).toBeVisible();
});
