import { money, type FormProps, type SchemeAnswers } from "./data";

const guidelines =
  "https://mnre.gov.in/static/uploads/2025/07/5307df6a2e5fa7bdf8a5efa80a5ab29c.pdf";

export function Support({ data: d, set }: FormProps) {
  const a = d.ui?.scheme ?? {};
  const society = d.property === "Housing society";
  const tn = d.provider === "TNPDCL";
  const confirmed = (answers: SchemeAnswers) =>
    answers.application === "yes" &&
    answers.connection === "yes" &&
    answers.procurement === "yes";
  const ready = confirmed(a);
  const remaining = (answers: SchemeAnswers) =>
    Math.max(
      0,
      Math.min(500, 3 * Number(answers.homes)) - Number(answers.residentKw),
    );
  const local = tn || !!a.region;
  function change(patch: SchemeAnswers) {
    const next = { ...a, ...patch };
    const homes = Number(next.homes),
      installed = Number(next.residentKw);
    const eligible =
      confirmed(next) &&
      (tn || !!next.region) &&
      (!society ||
        (Number.isInteger(homes) &&
          homes > 0 &&
          !!next.residentKw &&
          installed >= 0 &&
          remaining(next) > 0));
    set({
      ui: { ...d.ui, scheme: next },
      subsidy: eligible,
      special_category: eligible && !tn && next.region === "special",
      society_homes: eligible && society ? homes : 0,
      resident_kw: eligible && society ? installed : 0,
      tn_subsidy: false,
      scheme_loan: false,
    });
  }
  function question(
    key: "application" | "connection" | "procurement",
    label: string,
  ) {
    return (
      <label>
        {label}
        <select
          value={a[key] ?? ""}
          onChange={(e) => change({ [key]: e.target.value })}
        >
          <option value="">Not sure</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </label>
    );
  }
  if (d.property === "Commercial")
    return (
      <>
        <h3>Government assistance</h3>
        <p>
          Commercial connections are outside the{" "}
          <a href={guidelines}>PM Surya Ghar residential scheme</a>. Your
          estimate uses the full installation price. You can enter financing
          terms below.
        </p>
      </>
    );
  return (
    <section className="assistance" aria-labelledby="support-title">
      <h3 id="support-title">PM Surya Ghar assistance</h3>
      <p>
        Answer a few optional questions to adjust your installation cost. MNRE{" "}
        <a href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2351419">
          announced a pause
        </a>{" "}
        on 18 December 2026. Check the{" "}
        <a href="https://www.pmsuryaghar.gov.in/">national portal</a> for new
        application slots.
      </p>
      <div className="fields">
        {question(
          "application",
          "Do you have an active application on the national portal?",
        )}
        {a.application === "yes" &&
          question(
            "connection",
            society
              ? "Is this a new, unsubsidised system on a dedicated common facilities meter?"
              : "Is this a new grid-connected home system with no prior rooftop subsidy?",
          )}
        {a.application === "yes" &&
          a.connection === "yes" &&
          question(
            "procurement",
            "Will a registered vendor use Indian-made solar cells and modules?",
          )}
        {ready && !tn && (
          <label>
            Which region is the installation in?
            <select
              value={a.region ?? ""}
              onChange={(e) => change({ region: e.target.value })}
            >
              <option value="">Not sure</option>
              <option value="standard">Standard state or UT</option>
              <option value="special">Special category state or UT</option>
            </select>
          </label>
        )}
        {ready && local && society && (
          <>
            <label>
              How many homes are in the society?
              <input
                type="number"
                min="1"
                max="100000"
                step="1"
                value={a.homes ?? ""}
                onChange={(e) => change({ homes: e.target.value })}
              />
            </label>
            <label>
              Individual solar already installed (kWp, enter 0 if none)
              <input
                type="number"
                min="0"
                max="10000000"
                step="any"
                value={a.residentKw ?? ""}
                onChange={(e) => change({ residentKw: e.target.value })}
              />
            </label>
          </>
        )}
      </div>
      {ready && !tn && (
        <p>
          Special rates apply in the North East including Sikkim, Himachal
          Pradesh, Uttarakhand, Jammu and Kashmir, Ladakh, Andaman and Nicobar
          Islands and Lakshadweep.
        </p>
      )}
      <div className="hint" role="status">
        {!d.subsidy ? (
          <>
            <strong>Full installation price</strong> · No assistance included.{" "}
            {ready && society && a.residentKw && a.homes && remaining(a) === 0
              ? "Individual systems already use the full common facilities allowance."
              : a.connection === "no"
                ? "Extensions and existing systems need a separate check."
                : "Confirm each applicable answer to include assistance."}
          </>
        ) : (
          <>
            <strong>
              {society ? "Common facilities" : "Household"} assistance included
            </strong>
            <div>
              {society ? (
                <>
                  Up to {money(d.special_category ? 19800 : 18000)}/kWp on{" "}
                  {remaining(a).toLocaleString("en-IN")} kWp of remaining
                  allowance. The limit is 3 kWp per home or 500 kWp, whichever
                  is lower, less residents’ installations.
                </>
              ) : (
                <>
                  {money(d.special_category ? 33000 : 30000)}/kWp for the first
                  2 kWp, then {money(d.special_category ? 19800 : 18000)} for
                  the next kWp. Maximum{" "}
                  {money(d.special_category ? 85800 : 78000)}.
                </>
              )}
            </div>
            Your report compares costs with and without assistance. Allow for
            the full price until inspection, commissioning and payment.
          </>
        )}{" "}
        <a href={guidelines}>MNRE rules</a>
      </div>
      {d.subsidy && !society && (
        <>
          {tn && d.metering === "net" && (
            <>
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!d.tn_subsidy}
                  onChange={(e) => set({ tn_subsidy: e.target.checked })}
                />
                Include the Tamil Nadu top-up if eligible
              </label>
              <p>
                Confirm registration from 5 August 2026, a qualifying vendor,
                net metering and central payment with the{" "}
                <a href="https://www.tnebltd.gov.in/usrp/index.xhtml">
                  state portal
                </a>
                . The{" "}
                <a href="https://cms.tn.gov.in/cms_migrated/document/GO/ed_e_102_2026.pdf">
                  order
                </a>{" "}
                covers one lakh households. We add ₹5,000 through 1 kW, ₹10,000
                above 1 through 2 kW or ₹22,000 from 3 through 10 kW. No top-up
                is assumed between 2 and 3 kW or above 10 kW.
              </p>
            </>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={!!d.scheme_loan}
              onChange={(e) => set({ scheme_loan: e.target.checked })}
            />
            Model a PM Surya Ghar bank loan
          </label>
          <p>
            Through 3 kWp we model 90% of the panel installation price after
            assistance, up to ₹2 lakh, at{" "}
            <a href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2290407">
              5.75% for 10 years
            </a>
            . Larger systems use cash in this comparison. The rate is an
            illustration from July 2026. Check your bank’s current offer and
            repayment terms.
          </p>
        </>
      )}
    </section>
  );
}
