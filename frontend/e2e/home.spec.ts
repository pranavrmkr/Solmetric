import { expect, test } from "@playwright/test";
import examples from "../src/examples.json" with { type: "json" };

test("Tamil Nadu district and village searches reach the roof and electricity steps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const picker = page.getByLabel("Tamil Nadu district", { exact: true });
  await expect(picker.locator("option:enabled")).toHaveCount(38);
  await picker.selectOption({ label: "Nilgiris · Ooty — நீலகிரி" });
  await expect(page.locator(".selected")).toContainText("Ooty, Tamil Nadu");
  await picker.selectOption({ label: "Tenkasi — தென்காசி" });
  await expect(page.locator(".selected")).toContainText("8.96003");
  const field = page.getByLabel("Address or PIN code");
  await field.fill("Pollachi, Tamil Nadu");
  await field.press("Enter");
  await expect(page.locator(".selected")).toContainText(
    "Pollachi, Coimbatore district",
  );
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Electricity provider")).toHaveValue("TNPDCL");
});

test("district sample uses the chosen coordinates and reuses the calculated report", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  const calls: number[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/assess"))
      calls.push(request.postDataJSON().lat);
  });
  await page.getByLabel("Example city").selectOption({ label: "Madurai" });
  await expect(page.locator(".preview h3")).toHaveText("Madurai", {
    timeout: 65000,
  });
  await expect(page.locator(".bars button")).toHaveCount(12);
  await page.getByRole("button", { name: "Open full report" }).click();
  await expect(page.locator(".hero p")).toContainText("Madurai");
  expect(calls).toEqual([9.919]);
});

test("search, location validation and history work on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const field = page.getByLabel("City or PIN code");
  await field.fill("6000");
  await field.press("Enter");
  await expect(page.getByRole("alert")).toContainText("six-digit");
  await field.fill("Coimbatore");
  await field.press("Enter");
  await expect(page.locator(".selected")).toContainText("Coimbatore");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Is rooftop solar",
  );
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "FAQs" }).click();
  await page.getByText("Is Solmetric free to use?").click();
  await expect(page.getByText(/Check a roof and download/)).toBeVisible();
  await page.getByRole("link", { name: "Back to top" }).click();
  await page.getByRole("button", { name: "Saved reports" }).click();
  await expect(page.getByRole("dialog")).toContainText("No reports yet");
});

test("a sample city drives the chart and full analysis", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByRole("link", { name: "Sample report" }).click();
  const city = examples.cities.findIndex((row) => row.city === "Delhi");
  await page.getByLabel("Example city").selectOption({ label: "Delhi" });
  await page.getByRole("button", { name: /Jan:/ }).click();
  await expect(page.locator(".graphHead")).toContainText(
    examples.cities[city].monthly[0] + " kWh",
  );
  await page.getByRole("button", { name: "Open full report" }).click();
  await expect(page.getByText("Year one net savings")).toBeVisible({
    timeout: 65000,
  });
  await expect(page.locator(".hero p")).toContainText("Delhi");
  await page.getByRole("button", { name: "Save report" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Solmetric home" }).click();
  await page.getByRole("button", { name: "Saved reports" }).click();
  await page.locator("dialog .saved button").first().click();
  await expect(
    page.getByRole("heading", { name: "Sample solar report" }),
  ).toBeVisible();
});

test("a phone can switch to the map when device location is denied", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await context.grantPermissions([]);
  await page.goto("/");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByRole("alert")).toContainText("location");
  await page.getByRole("button", { name: "Choose on map" }).click();
  await expect(page.getByText("Draw rooftop")).toBeVisible();
});

test("the monthly preview follows keyboard focus and restores the annual total", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const chart = page.getByRole("group", { name: "Monthly generation in kWh" });
  const january = chart.getByRole("button", { name: /Jan:/ });
  const february = chart.getByRole("button", { name: /Feb:/ });
  const heading = page.locator(".graphHead");
  await expect(heading).toContainText("Annual generation");
  await january.focus();
  await expect(january).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Tab");
  await expect(february).toHaveAttribute("aria-pressed", "true");
  await expect(heading).toContainText("Feb generation");
  await expect(heading).toContainText(
    examples.cities.find((c) => c.city === "Chennai")!.monthly[1] + " kWh",
  );
  await page.getByLabel("Example city").focus();
  await expect(heading).toContainText("Annual generation");
});

test("homepage fits common device widths", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Solmetric · Rooftop solar planner for India");
  await expect(page.locator(".homeNav .brand")).toHaveText("Solmetric");
  await page
    .locator(".homeArt")
    .evaluate((node: HTMLImageElement) => node.decode());
  await page.evaluate(() => document.fonts.ready);
  for (const width of [
    320, 360, 390, 430, 480, 640, 700, 768, 820, 960, 1024, 1280, 1440,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    if (width === 1440 || width === 390) {
      await page.screenshot({
        path: "../.local/website-" + width + ".jpg",
        quality: 90,
        animations: "disabled",
      });
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
