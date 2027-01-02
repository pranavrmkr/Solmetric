import type { Financial } from "./data";

export function periodEstimate(
  f: Pick<Financial, "charges" | "billSavings" | "kwh" | "selfUsed">,
  months: number,
) {
  const fraction = months / 12;
  return {
    before: f.charges == null ? null : f.charges * fraction,
    after: f.charges == null ? null : (f.charges - f.billSavings) * fraction,
    savings: f.billSavings * fraction,
    generated: f.kwh * fraction,
    direct: f.selfUsed * fraction,
    exported: (f.kwh - f.selfUsed) * fraction,
  };
}
