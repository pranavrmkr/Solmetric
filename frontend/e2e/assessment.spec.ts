import { test, expect } from "@playwright/test";
test("calculate a Chennai assessment, save it and reopen it", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByLabel("City or PIN code").fill("Chennai");
  await page.getByRole("button", { name: "Check my roof" }).click();
  await expect(page).toHaveURL(/\/assessment$/);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Usable roof area").fill("42");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Monthly consumption").fill("350");
  await page.getByRole("button", { name: "Run assessment" }).click();
  await expect(page.getByText("Year one net savings")).toBeVisible({
    timeout: 65000,
  });
  await expect(page.locator(".metrics").first()).toContainText("kWp");
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await page.screenshot({
    path: "../.local/viewreport.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Cleaning & water" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(5);
  await page.getByRole("button", { name: "Finances" }).click();
  await page.getByRole("button", { name: "Optimistic" }).click();
  await expect(page.getByText("Levelised energy cost")).toBeVisible();
  await page.getByRole("button", { name: "Compare sizes" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(14);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  const pdf = await download;
  expect(pdf.suggestedFilename()).toBe("SolarIQ-assessment.pdf");
  await pdf.saveAs("../.local/assessment.pdf");
  await page.getByRole("button", { name: "Save report" }).click();
  await expect(page.locator("dialog .saved")).toHaveCount(1);
  await page.locator(".saved button").first().click();
  await expect(page.getByText("Your solar report")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".report")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Edit inputs" }).click();
  await page.getByLabel("Monthly consumption").fill("250");
  await page.getByRole("button", { name: "Run assessment" }).click();
  await expect(page.getByText(/250 kWh\/month/)).toBeVisible({
    timeout: 15000,
  });
});
test("measure the roof and adjust its area", async ({ page }) => {
  await page.goto("/assessment");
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
