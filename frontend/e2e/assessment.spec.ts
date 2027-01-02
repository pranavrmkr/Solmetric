import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("a sample city starts a personal assessment using only the available roof share", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Example city").selectOption({ label: "Delhi" });
  await page.getByRole("button", { name: "Choose my roof in Delhi" }).click();
  await expect(page.locator(".selected")).toContainText("Delhi");
  const next = page.getByRole("button", { name: "Continue" });
  await next.click();
  const totalMode = page.getByRole("button", { name: "Total area and share" });
  await totalMode.click();
  const total = page.getByLabel("Total roof area");
  const share = page.getByLabel("Share available for panels");
  await total.fill("60");
  for (const invalid of ["101", "4"]) {
    await share.fill(invalid);
    await next.click();
    await expect(share).toBeVisible();
    await expect(share).toBeFocused();
  }
  await share.fill("70");
  await expect(page.locator(".roofFit")).toContainText("42 m² usable");
  await expect(page.locator(".roofFit")).toContainText("7 kWp");
  await page.getByLabel("Area unit").selectOption("ft²");
  await expect(page.locator(".roofFit")).toContainText("452.1 ft²");
  await page.getByLabel("Area unit").selectOption("m²");
  await page.getByRole("button", { name: "Usable area" }).click();
  await expect(page.getByLabel("Usable roof area")).toHaveValue("42");
  await totalMode.click();
  await expect(total).toHaveValue("60");
  await expect(share).toHaveValue("70");
  await next.click();
  await expect(page.getByLabel("Electricity provider")).toHaveValue("Other");
  await expect(page.getByLabel("Monthly consumption")).toHaveValue("400");
  await page.route("**/api/assess", (route) =>
    route.fulfill({ status: 422, json: { detail: "Test complete" } }),
  );
  const request = page.waitForRequest("**/api/assess");
  await page.getByRole("button", { name: "Run assessment" }).click();
  const body = (await request).postDataJSON();
  expect(body.area).toBe(42);
  expect(body).not.toHaveProperty("ui");
});

test("phones show the roof pin and group report actions below the estimate", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Choose on map" }).click();
  await expect(page.locator(".tiles .pin")).toBeInViewport({ ratio: 1 });
  await page.goBack();
  await page.getByRole("button", { name: "Open full report" }).click();
  await expect(page.locator(".metrics")).toBeVisible({ timeout: 65000 });
  for (const width of [320, 390, 540, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const metrics = await page.locator(".metrics").boundingBox();
    const actions = await page
      .locator(".tools button")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().top),
      );
    expect(actions).toHaveLength(3);
    expect(new Set(actions).size).toBe(1);
    expect(actions[0]).toBeGreaterThanOrEqual(metrics!.y + metrics!.height);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("a sharing copy protects the roof and two installer quotes use one household", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/search?*", (route) =>
    route.fulfill({
      json: [
        {
          name: "12 Private Road, Tondiarpet, Chennai, Tamil Nadu",
          locality: "Tondiarpet, Chennai",
          lat: 13.0827,
          lon: 80.2707,
        },
      ],
    }),
  );
  await page.goto("/");
  await page.getByLabel("City or PIN code").fill("600001");
  await page.getByRole("button", { name: "Check my roof" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Import tariff")).toHaveValue("tn");
  await expect(page.getByLabel("Solar billing arrangement")).toHaveValue("net");
  await page.getByLabel("Sanctioned load").fill("4");
  await expect(page.getByText("Full installation price")).toBeVisible();
  await page.getByLabel(/active application/).selectOption("yes");
  await page.getByLabel(/new grid-connected home/).selectOption("yes");
  await page.getByLabel(/registered vendor/).selectOption("yes");
  await page.getByLabel(/Include the Tamil Nadu/).check();
  await page.getByLabel(/Model a PM Surya/).check();
  await page
    .locator(".assistance")
    .screenshot({ path: "../.local/scheme-mobile.png" });
  await page.getByLabel(/registered vendor/).selectOption("no");
  await expect(page.getByText("Full installation price")).toBeVisible();
  await page.getByLabel(/registered vendor/).selectOption("yes");
  await expect(page.getByLabel(/Include the Tamil Nadu/)).not.toBeChecked();
  await page.getByLabel(/Include the Tamil Nadu/).check();
  await page.getByLabel(/Model a PM Surya/).check();
  await page.getByRole("button", { name: "Run assessment" }).click();
  await expect(
    page.getByText("Same system with and without support"),
  ).toBeVisible({ timeout: 65000 });
  await expect(page.locator(".assistanceSummary")).toContainText(
    "Installation after assistance",
  );
  await expect(page.locator(".assistanceSummary")).toContainText(
    "Estimated loan",
  );
  for (const precise of [true, false]) {
    await page.getByRole("button", { name: "Download PDF" }).click();
    const check = page.getByLabel("Include precise roof coordinates");
    await expect(check).not.toBeChecked();
    if (precise) await check.check();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Create PDF" }).click();
    const text = (await readFile(await (await download).path())).toString(
      "latin1",
    );
    expect(text).toContain("Tondiarpet, Chennai");
    expect(text).toContain("Solmetric");
    expect(text).not.toContain("Private Road");
    expect(text.includes("13.08270")).toBe(precise);
    expect(text.includes("80.27070")).toBe(precise);
    expect(text).not.toContain("Weather grid");
    expect(text).toContain("Network fees");
    expect(text).toContain("PM Surya Ghar loan");
    expect(text).toContain("Net metering");
  }
  await page.getByRole("button", { name: "Installer quotes" }).click();
  await page.getByRole("button", { name: "Compare quotes" }).click();
  await expect(
    page.getByText("Complete both quotes before comparing."),
  ).toBeVisible();
  for (const [i, total] of ["240000", "260000"].entries()) {
    const inputs = page.locator(".quote").nth(i).locator("input");
    for (const [j, text] of [
      "4",
      total,
      "2400",
      "8 panels",
      "4 kW",
      "10 years",
      "Included",
      "None",
    ].entries()) {
      await inputs.nth(j).fill(text);
    }
  }
  await page.getByRole("button", { name: "Compare quotes" }).click();
  await expect(page.getByText("Quote A has higher modelled NPV")).toBeVisible({
    timeout: 30000,
  });
  await expect(page.getByText("₹1,40,000").first()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  ).toBe(true);
});
test("calculate a Chennai assessment, save it and reopen it", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByLabel("City or PIN code").fill("Chennai");
  await page.getByRole("button", { name: "Check my roof" }).click();
  await expect(page).toHaveURL(/\/assessment$/);
  await expect(page).toHaveTitle("Solmetric · Rooftop solar assessment");
  await expect(page.locator(".brand")).toHaveText("Solmetric");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Usable roof area").fill("42");
  await page.getByLabel("Area unit").selectOption("ft²");
  expect(
    Number(await page.getByLabel("Usable roof area").inputValue()),
  ).toBeCloseTo(452.08, 1);
  await page.getByLabel("Area unit").selectOption("m²");
  await expect(page.getByLabel("Usable roof area")).toHaveValue("42");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("How long does").selectOption("2");
  await page.getByLabel("Import tariff").selectOption("flat");
  await page.getByLabel("Solar billing arrangement").selectOption("custom");
  await page.getByLabel("Units on this bill").fill("700");
  await expect(page.getByText("350 kWh per month")).toBeVisible();
  const mode = page.getByRole("group", { name: "Estimate usage from" });
  await mode.getByRole("button", { name: "Charges (₹)" }).click();
  await page.getByLabel("Energy charges on this bill").fill("5600");
  await mode.getByRole("button", { name: "Units (kWh)" }).click();
  await expect(page.getByLabel("Units on this bill")).toHaveValue("700");
  await mode.getByRole("button", { name: "Charges (₹)" }).click();
  await expect(page.getByLabel("Energy charges on this bill")).toHaveValue(
    "5600",
  );
  await mode.getByRole("button", { name: "Units (kWh)" }).click();
  await page.getByLabel(/I’m unsure/).check();
  await page.getByLabel("Who is home").selectOption("Usually nobody");
  await page.getByLabel(/I’ve checked my provider/).check();
  await page.getByRole("button", { name: "Run assessment" }).click();
  await expect(page.getByText("Year one net savings")).toBeVisible({
    timeout: 65000,
  });
  await expect(page.locator(".metrics").first()).toContainText("kWp");
  const comparison = page.getByRole("region", { name: "Year one comparison" });
  await expect(
    comparison.getByRole("button", { name: "Two months" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(comparison.locator(".chargeRow").first()).toContainText(
    "₹5,600",
  );
  await comparison.getByRole("button", { name: "Monthly" }).click();
  await expect(comparison.locator(".chargeRow").first()).toContainText(
    "₹2,800",
  );
  await comparison.getByRole("button", { name: "Yearly" }).click();
  await expect(comparison.locator(".chargeRow").first()).toContainText(
    "₹33,600",
  );
  await expect(page.locator(".decision")).toContainText(
    "The decision reverses",
  );
  await expect(page.locator(".decision")).toContainText("98.7%");
  await expect(page.locator(".decision")).toContainText("27,994");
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
  await expect(page.locator(".breakEven")).toContainText("Simple payback in");
  await expect(page.getByText("First year · Optimistic")).toBeVisible();
  await expect(page.getByText("Levelised energy cost")).toBeVisible();
  await page.getByRole("button", { name: "Compare sizes" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(14);
  await page.setViewportSize({ width: 390, height: 844 });
  const sizes = page.locator(".sizes");
  await expect(sizes.locator("article")).toHaveCount(3);
  await expect(sizes).toContainText("Next larger");
  await expect(sizes).toContainText("7.2 years");
  expect(await sizes.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
    true,
  );
  await sizes.screenshot({ path: "../.local/size-cards.png" });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  await expect(
    page.getByLabel("Include precise roof coordinates"),
  ).not.toBeChecked();
  await page.getByRole("button", { name: "Create PDF" }).click();
  const pdf = await download;
  expect(pdf.suggestedFilename()).toBe("Solmetric-assessment.pdf");
  await pdf.saveAs("../.local/assessment.pdf");
  expect((await readFile(await pdf.path())).toString("latin1")).toContain(
    "Year 1 average per two months",
  );
  await page.getByRole("button", { name: "Save report" }).click();
  await expect(page.locator("dialog .saved")).toHaveCount(1);
  // Simulate a returning user with only the previous storage key.
  await page.evaluate(() => {
    const saved = localStorage.getItem("solmetric:reports")!;
    localStorage.setItem("solarIQ:reports", saved);
    localStorage.removeItem("solmetric:reports");
  });
  await page.reload();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Saved reports" }).click();
  await expect(page.locator("dialog .saved")).toHaveCount(1);
  expect(
    await page.evaluate(() => localStorage.getItem("solmetric:reports")),
  ).toBeTruthy();
  expect(
    await page.evaluate(() => localStorage.getItem("solarIQ:reports")),
  ).toBeNull();
  await page.locator(".saved button").first().click();
  await expect(page.getByText("Your solar report")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".report")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Edit inputs" }).click();
  await page.getByLabel("How long does").selectOption("1");
  await page.getByLabel("Monthly consumption").fill("250");
  await page.getByRole("button", { name: "Run assessment" }).click();
  await expect(page.getByText(/250 kWh\/month/)).toBeVisible({
    timeout: 15000,
  });
});
test("scrolling over the map zooms both ways without a click", async ({
  page,
}) => {
  await page.goto("/assessment");
  const tiles = page.locator(".tiles");
  const box = (await tiles.boundingBox())!;
  await tiles.hover({ position: { x: box.width / 2 - 80, y: box.height / 2 } });
  // The pin moves away from the cursor when zooming in, even without tile imagery.
  const pinX = () =>
    tiles.locator(".pin").evaluate((el) => el.getBoundingClientRect().x);
  const start = await pinX();
  await page.mouse.wheel(0, -100);
  await expect.poll(pinX).toBeGreaterThan(start + 25);
  await expect(tiles.locator(".leaflet-map-pane")).not.toHaveClass(
    /leaflet-zoom-anim/,
  );
  await page.mouse.wheel(0, 100);
  await expect
    .poll(async () => Math.abs((await pinX()) - start))
    .toBeLessThan(3);
});

test("common facilities use their own rates and exclude prior resident capacity", async ({
  page,
}) => {
  await page.goto("/assessment");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator('details[lang="ta"]')).toHaveCount(0);
  await page.getByLabel("Property type").selectOption("Housing society");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator('details[lang="ta"]')).toHaveCount(0);
  await expect(page.getByLabel("Import rate")).toBeVisible();
  await page.getByLabel(/active application/).selectOption("yes");
  await page.getByLabel(/dedicated common/).selectOption("yes");
  await page.getByLabel(/registered vendor/).selectOption("yes");
  await page.getByLabel(/How many homes/).fill("2");
  await page.getByLabel(/Individual solar/).fill("6");
  await expect(page.locator(".assistance")).toContainText(
    "already use the full",
  );
  await page.getByLabel(/Individual solar/).fill("5");
  await expect(page.locator(".assistance")).toContainText(
    "1 kWp of remaining allowance",
  );
  await page
    .locator(".assistance")
    .screenshot({ path: "../.local/scheme.png" });
  await page.getByRole("button", { name: "Run assessment" }).click();
  await expect(page.locator(".assistanceSummary")).toContainText("₹18,000", {
    timeout: 20000,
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
