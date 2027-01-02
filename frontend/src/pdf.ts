import { jsPDF } from "jspdf";
import { periodEstimate } from "./periodEstimate";
import { autoTable } from "jspdf-autotable";
import { fmt, months, publicLocation, type Saved } from "./data";

export function download(
  { site, report: r, date, data: d, example }: Saved,
  precise = false,
) {
  const doc = new jsPDF();
  const f = r.financial,
    c = r.climate;
  const inr = (v: number) => "INR " + Math.round(v).toLocaleString("en-IN");
  const heading = (title: string) => {
    doc.setFillColor("#104f3b").rect(0, 0, 210, 30, "F");
    doc
      .setTextColor("#ffcc61")
      .setFontSize(17)
      .setFont("helvetica", "bold")
      .text("Solmetric", 14, 18);
    doc
      .setTextColor("#ffffff")
      .setFontSize(13)
      .text(title, 196, 18, { align: "right" });
    doc.setTextColor("#26473b").setFont("helvetica", "normal").setFontSize(10);
  };
  const grid = (top: number, head: string[], body: string[][]) =>
    autoTable(doc, {
      startY: top,
      head: [head],
      body,
      theme: "striped",
      styles: { fontSize: 9, cellPadding: 2.3 },
      headStyles: { fillColor: "#206449" },
      alternateRowStyles: { fillColor: "#f2f6f2" },
    });
  const note = (text: string, y: number) =>
    doc
      .setTextColor("#42554c")
      .setFontSize(10)
      .text(doc.splitTextToSize(text, 180), 14, y);
  heading(
    (example ? "Sample solar report" : "Rooftop assessment") + "   /   " + date,
  );
  note(
    publicLocation(site) +
      (precise
        ? "   |   " + site.lat.toFixed(5) + " N, " + site.lon.toFixed(5) + " E"
        : "") +
      (site.confirmed ? "   |   Roof checked" : "   |   Approximate location"),
    42,
  );
  doc
    .setFontSize(17)
    .setFont("helvetica", "bold")
    .text(
      (f.npv > 0 ? "Recommended" : "Review before investing") +
        "   /   " +
        r.kw +
        " kWp",
      14,
      55,
    );
  doc.setFont("helvetica", "normal");
  note(
    r.kw * 2 +
      " panels use an estimated " +
      r.kw * 6 +
      " m². Best 25-year NPV of " +
      r.alternatives.length +
      " sizes. " +
      (r.air
        ? "Includes estimated soiling."
        : "Air unavailable. Dust and cleaning excluded."),
    63,
  );
  grid(
    74,
    ["Expected investment", "Year 1 net", "Simple payback", "25-year NPV"],
    [[inr(f.investment), inr(f.net), fmt(f.payback, " years"), inr(f.npv)]],
  );
  grid(
    100,
    [
      "Production case",
      "kWh / year",
      "Net savings, year 1",
      "Lifetime net",
      "IRR",
    ],
    r.scenarios.map((x) => [
      x.name,
      fmt(x.kwh),
      inr(x.net),
      inr(x.lifetime),
      fmt(x.irr, "%"),
    ]),
  );
  note(
    "Sensitivity cases vary output by +/-10%. Electricity use " +
      fmt(r.usage, " kWh/month") +
      ". " +
      (d.slabs
        ? r.networkRate === undefined
          ? "TN July 2024 domestic slabs."
          : "TN FY 2026-27 " +
            (d.property === "Residential" ? "LT I-A." : "LT V.")
        : (d.ui?.importEdited ? "Entered" : "Assumed") +
          " price INR " +
          d.tariff +
          "/kWh.") +
      (d.metering === "net"
        ? " Net metering."
        : d.metering === "feed_in"
          ? " Feed-in INR " + r.feedRate + "/kWh plus evening premium."
          : " Export INR " + d.export + "/kWh.") +
      " Assumed subsidy " +
      inr(r.subsidy) +
      ".",
    147,
  );
  grid(
    161,
    ["Month", "Peak sun hours", "Generated kWh"],
    months.map((m, i) => [m, fmt(c.sun[i]), fmt(r.monthly[i])]),
  );
  note(
    "Open-Meteo ERA5 and CAMS, 2023-2025. Regional model estimates require a site survey. Confirm tariffs and incentives with your provider.",
    281,
  );
  doc.addPage();
  heading("Maintenance and assumptions");
  note(
    "Daily sunlight " +
      fmt(c.ghi, " kWh/m²") +
      ", mean temperature " +
      fmt(c.temp, " C") +
      ", annual rain " +
      fmt(c.rain, " mm") +
      ". Generation " +
      fmt(f.kwh, " kWh/year") +
      ", estimated avoided grid emissions " +
      fmt(f.kwh * d.carbon, " kg CO2/year") +
      ".",
    43,
  );
  if (r.air) {
    const chosen = r.cleaning.find((x) => x.chosen)!;
    note(
      "Selected strategy: " +
        chosen.name +
        (chosen.interval
          ? " at " +
            chosen.interval +
            (chosen.name === "Weather-based wash"
              ? " dry days if rain is not due"
              : " days when due")
          : "") +
        ". Annual residual loss " +
        fmt(r.loss, " kWh") +
        " worth " +
        inr(r.lostValue) +
        ". PM2.5 / PM10: " +
        fmt(r.air.pm25) +
        " / " +
        fmt(r.air.pm10, " ug/m³") +
        ".",
      62,
    );
    grid(
      76,
      [
        "Strategy",
        "Days",
        "L/yr",
        "Setup",
        "Cost/yr",
        "kWh saved",
        "NPV change",
      ],
      r.cleaning.map((x) => [
        x.name + (x.eligible ? "" : " *"),
        String(x.interval || "-"),
        fmt(x.water),
        inr(x.setup),
        inr(x.service + x.operating),
        fmt(x.recovered),
        inr(x.delta),
      ]),
    );
    note(
      "* Excluded by water, equipment or budget constraints. Changes relative to rainfall alone. Confirm manufacturer requirements and water quality before installation.",
      143,
    );
  } else
    note(
      "Air quality history unavailable. The financial projection excludes cleaning and dust losses.",
      75,
    );
  grid(
    160,
    ["Model input", "Assumed or entered value"],
    [
      [
        "Panel orientation",
        d.tilt +
          " deg tilt, " +
          d.azimuth +
          " deg azimuth, " +
          d.shade +
          "% shade",
      ],
      [
        "Installation / non-cleaning upkeep",
        inr(d.cost) + " / " + inr(d.upkeep) + " per kWp",
      ],
      [
        "Self-use / annual degradation",
        d.self_use + "% / " + d.degradation + "%",
      ],
      [
        "Annual tariff growth / discount rate",
        d.growth + "% / " + d.discount + "%",
      ],
      d.scheme_loan
        ? [
            "PM Surya Ghar loan",
            r.kw <= 3
              ? inr(f.investment - f.equity) + " at 5.75% / 10 years"
              : "Cash above 3 kWp",
          ]
        : [
            "Loan share / interest / duration",
            d.loan + "% / " + d.interest + "% / " + d.term + " years",
          ],
      [
        "Equity / discounted payback",
        inr(f.equity) + " / " + fmt(f.discounted, " years"),
      ],
      [
        "Water and manual wash",
        inr(d.water_cost) + "/kL and " + inr(d.cleaning) + "/visit",
      ],
      ["Inverter in year 12", inr(d.inverter) + "/kWp"],
      [
        "Equity ROI / levelised cost",
        fmt(f.roi, "%") + " / INR " + fmt(f.lcoe, "/kWh", 2),
      ],
    ],
  );
  note(
    "pvlib PVWatts with Faiman temperature, HSU surface deposition and 25-year discounted cash flows. Water and maintenance costs are assumptions. Data via Open-Meteo (CC BY 4.0). A dash indicates no applicable result.",
    266,
  );
  const test = r.sensitivity;
  if (test) {
    doc.addPage();
    heading("Before you decide");
    const best = r.cleaning.find((x) => x.chosen);
    const outcome = (kw: number, npv: number) =>
      npv > 0 ? kw + " kWp" : "No positive NPV";
    note(
      "Daytime use at " +
        r.kw +
        " kWp. Each case reselects cleaning. Monthly totals cannot establish when electricity is used.",
      42,
    );
    grid(
      55,
      [
        "Solar self-use",
        "Demand met",
        "Year 1 net",
        "25-year NPV",
        "Across all sizes",
      ],
      [
        [
          d.self_use + "% base",
          fmt((100 * f.selfUsed) / (12 * r.usage), "%"),
          inr(f.net),
          inr(f.npv),
          outcome(r.kw, f.npv),
        ],
        [
          test.percent + "% test",
          fmt((100 * test.selfUsed) / (12 * r.usage), "%"),
          inr(test.net),
          inr(test.npv),
          outcome(test.bestKw, test.bestNpv),
        ],
      ],
    );
    note(
      (f.npv > 0 !== test.bestNpv > 0 ? "Decision reverses. " : "") +
        "Check daytime demand and export terms. NPV discounts future cash flows and deducts initial equity. Simple payback ignores discounting.",
      94,
    );
    grid(
      110,
      ["Size", "Investment", "Year 1 net", "Payback", "25-year NPV"],
      r.alternatives
        .filter((x) => Math.abs(x.kw - r.kw) <= 0.5)
        .map((x) => [
          x.kw + " kWp",
          inr(x.investment!),
          inr(x.net),
          fmt(x.payback ?? null, " years"),
          inr(x.npv),
        ]),
    );
    grid(
      157,
      ["Expected year one", "Amount"],
      [
        ["Energy before / after", inr(f.charges!) + " / " + inr(f.remaining!)],
        ["Fixed charges and taxes", "Excluded"],
        d.metering === "net"
          ? ["Units lapsed on 31 March", fmt(f.lapsed ?? 0, " kWh")]
          : ["Export credit", inr(f.exportCredit!)],
        ["Network fees", f.network === undefined ? "Excluded" : inr(f.network)],
        [
          "Central / state support",
          r.centralSupport === undefined
            ? "See total on page 1"
            : inr(r.centralSupport) + " / " + inr(r.stateSupport ?? 0),
        ],
        [
          "Upkeep / cleaning",
          inr(d.upkeep * r.kw) +
            " / " +
            (best ? inr(best.operating + best.service) : "Excluded"),
        ],
        ["Loan payments", inr(f.loanPayment!)],
        ["Net after expenses", inr(f.net)],
      ],
    );
    note(
      (d.ui?.confirmed
        ? "User checked billing terms. "
        : "Billing terms unconfirmed. ") +
        (d.sanctioned_load
          ? "Sanctioned load " + d.sanctioned_load + " kW. "
          : "Verify sanctioned load. ") +
        (r.withoutSubsidy
          ? "Without support at the same size, investment is " +
            inr(r.withoutSubsidy.investment) +
            " and NPV is " +
            inr(r.withoutSubsidy.npv) +
            ". "
          : "") +
        (d.subsidy
          ? "PM Surya Ghar " +
            (d.property === "Housing society"
              ? "common facilities"
              : "household") +
            (d.special_category ? ", special category. " : ". ")
          : "") +
        "Check subsidy eligibility, roof layout and written quotes before deciding.",
      248,
    );
    const months = d.ui?.months ?? 1;
    const { before, after, generated } = periodEstimate(f, months);
    if (before != null && after != null) {
      note(
        "Year 1 average " +
          (months === 2 ? "per two months" : "per month") +
          ": " +
          fmt(generated, " kWh generated") +
          ". Electricity charges before solar " +
          inr(before) +
          (after < 0 ? ", net credit " : ", with solar ") +
          inr(Math.abs(after)) +
          " including network fees and export credits. Excludes fixed charges, taxes, upkeep and loan payments.",
        270,
      );
    }
  }
  doc.save("Solmetric-assessment.pdf");
}
