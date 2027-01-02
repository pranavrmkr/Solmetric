import type { Options } from "./data";

export function TariffGuide({ data: d }: { data: Options }) {
  if (d.provider !== "TNPDCL") return null;
  const home = d.property === "Residential",
    regulated = d.metering === "net" || d.metering === "feed_in";
  return (
    <>
      {regulated && (
        <p>
          {d.sanctioned_load
            ? "Capacity is limited to the load you entered."
            : "Sanctioned load unknown. Check your connection limit before choosing a size."}{" "}
          We assume 1 kW AC per kWp. Confirm your arrangement with TNPDCL.
        </p>
      )}
      <details>
        <summary>How Tamil Nadu billing works</summary>
        {d.slabs &&
          (home ? (
            <p>
              Every two months, the first 200 units are free up to 500 total
              units. Above 500 only the first 100 are free. Pay ₹4.70 per
              chargeable unit through 400, then ₹6.30 through 500, ₹8.40 through
              600, ₹9.45 through 800, ₹10.50 through 1,000 and ₹11.55
              thereafter. For a zero bill, enter units.
            </p>
          ) : (
            <p>
              For LT V, all units cost ₹6.65 up to 100 units per two months, or
              ₹10.45 above 100. Fixed fees stay unchanged. Check any time-of-day
              charges separately.
            </p>
          ))}
        {d.metering === "net" && (
          <p>
            Domestic net metering offsets imports with solar units. Unused units
            carry forward every two months and lapse on 31 March. Daytime use
            changes direct consumption but leaves the net bill unchanged.
          </p>
        )}
        {d.metering === "feed_in" && (
          <p>
            Net feed-in values exports at ₹3.61/kWh for 1–10 kW and ₹3.37 above
            10 kW within this calculator. We estimate a 20% premium for 6–9 pm
            exports using the solar production profile.
          </p>
        )}
        {regulated ? (
          <p>
            Network charges apply to generation, including on-site use.{" "}
            {home ? "₹0.32/kWh through 10 kW and ₹1.20 above." : "₹1.60/kWh."}{" "}
            For loads up to 10 kW we cap chargeable generation at 21% capacity
            utilisation.
          </p>
        ) : (
          <p>
            Custom exports use a flat credit and exclude network charges and
            banking.
          </p>
        )}
        <p>
          Check the FY 2026–27 rates against your bill. Taxes are excluded. See{" "}
          <a href="https://tnerc.tn.gov.in/Orders/files/TO-Order%20No%20280420261156.pdf">
            consumer rates
          </a>
          ,{" "}
          <a href="https://tnerc.tn.gov.in/Orders/files/TO-Order%20No%20270520261449.pdf">
            domestic relief from 10 May 2026
          </a>
          ,{" "}
          <a href="https://www.tnpdcl.org/static/tnpdcl/assets/files/tariff/2026/TO122026.pdf">
            July tariff order
          </a>{" "}
          and{" "}
          <a href="https://www.tnebltd.gov.in/usrp/Salientfeatures.pdf">
            rooftop rules
          </a>
          .
        </p>
      </details>
    </>
  );
}
