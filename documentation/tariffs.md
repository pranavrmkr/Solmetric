# Tamil Nadu electricity and rooftop assistance

Reviewed in January 2027 for FY 2026–27. Recheck the published orders by 31 March 2027 and after any revision. Solmetric uses a static schedule. Confirm the plan and approval with TNPDCL. [View the electricity form](billing.png).

## Energy charges

Use energy charges alone or enter kWh. Demand is constant across six two-month bills from April to March. The model excludes taxes, demand penalties and time-of-day import adjustments.

- **LT I-A domestic** uses [Order 4/2026, pp. 7–9](https://tnerc.tn.gov.in/Orders/files/TO-Order%20No%20280420261156.pdf) and [Order 5/2026](https://tnerc.tn.gov.in/Orders/files/TO-Order%20No%20270520261449.pdf). From 10 May 2026 the first 200 units are free through 500 total units. Above 500 only the first 100 are free. Chargeable units through 400 cost ₹4.70 each. Subsequent marginal rates are ₹6.30 through 500, ₹8.40 through 600, ₹9.45 through 800, ₹10.50 through 1,000 and ₹11.55 thereafter. At 500 units the bill is ₹1,570. At 501 it is ₹2,048.40. Enter units for a zero bill or a charge in the tariff gap.
- **LT V general purpose** uses ₹6.65 on all units up to 100 and ₹10.45 on all units above that threshold. The temporary concession in Order 4 ended in June 2026. Fixed charges per sanctioned kW per month are ₹110 through 50 kW, ₹332 through 112 kW and ₹608 above. These remain unchanged with solar.

[Order 7/2026](https://www.tnpdcl.org/static/tnpdcl/assets/files/tariff/2026/TO122026.pdf) applies from 1 July 2026. See also [Order 6/2025](https://www.tnpdcl.org/static/tnpdcl/assets/files/tariff/2025/TO062025/TO62025.pdf) for the underlying schedule and network charges.

## Rooftop billing

[TNPDCL guidance](https://www.tnebltd.gov.in/usrp/Salientfeatures.pdf) implements [Order 8/2021](https://tnerc.tn.gov.in/Orders/files/TO-Order%20No%20251020211341.pdf), [extended until replaced](https://tnerc.tn.gov.in/Orders/files/TO-Order%20No8200320231145.pdf). Check legacy contracts separately. The calculator assumes 1 kW AC per kWp DC and caps designs at the entered sanctioned load. Zero means unknown. Solmetric tests up to 100 kWp.

- **Domestic net metering** offsets imports with production and banked units. Surplus offsets later bills until 31 March, when unused units lapse. No separate export payment is added. Confirm registration after 22 October 2021 or approved migration.
- **Net feed-in** values exports at ₹3.61/kWh from 1 through 10 kW and ₹3.37 above 10 within the model. The estimated 6–9 pm premium is 20%. Exports follow the simulated generation profile. Credits count once at full value, irrespective of payout timing.
- **Network fees** apply to generation under both plans. LT V pays ₹1.60/kWh. Homes pay 20% through 10 kW and 75% above. For sanctioned load up to 10 kW, the chargeable quantity is the lower of estimated inverter production and generation at 21% capacity utilisation per cycle. Unknown loads use system capacity for this test.

Production follows the 2023–25 mean seasonal profile. Only avoided import charges escalate. Custom export agreements use flat credits without network fees or banking.

## PM Surya Ghar assistance across India

[MNRE’s 18 December 2026 notice](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2351419) reported a pause in new direct applications. Check the [national portal](https://www.pmsuryaghar.gov.in/) for slots. The [household](assistance.png) and [housing society](society.png) questions cover an active application, a new grid-connected system with no previous rooftop assistance and a registered vendor using domestic cells and modules. Unknown answers leave assistance off. Solmetric does not verify applications with the government.

[MNRE’s guidelines, pp. 8–10](https://mnre.gov.in/static/uploads/2025/07/5307df6a2e5fa7bdf8a5efa80a5ab29c.pdf) distinguish individual homes and dedicated shared facilities. Assistance scales with fractional kWp and is capped at the installation price.

| Eligible capacity | Standard rate | Special category |
| --- | ---: | ---: |
| Home, first 2 kWp | ₹30,000/kWp | ₹33,000/kWp |
| Home, next 1 kWp | ₹18,000/kWp | ₹19,800/kWp |
| Maximum per home | ₹78,000 | ₹85,800 |
| Society common facilities | ₹18,000/kWp | ₹19,800/kWp |

Special rates apply in the North East including Sikkim, Uttarakhand, Himachal Pradesh, Jammu and Kashmir, Ladakh, Andaman and Nicobar Islands and Lakshadweep. TNPDCL uses standard rates. Elsewhere select the category explicitly.

For shared facilities, deduct individual installations from the lower of 500 kWp or 3 kWp per home. For example, two homes with 5 kWp installed leave 1 kWp eligible. Use the dedicated common meter’s tariff. The calculator itself tests designs up to 100 kWp. Commercial customers, capacity extensions and utility-led allocations require separate assessment.

## Tamil Nadu top-up

[Tamil Nadu G.O. 102, pp. 2–3](https://cms.tn.gov.in/cms_migrated/document/GO/ed_e_102_2026.pdf) covers one lakh consumers registering from 5 August 2026. Check availability, TEDA vendor eligibility, ALMM listing, domestic sourcing, net metering, commissioning and central disbursal with the [state portal](https://www.tnebltd.gov.in/usrp/index.xhtml). The estimate adds ₹5,000 through 1 kW, ₹10,000 above 1 through 2 kW or ₹22,000 from 3 through 10 kW. The order leaves the interval above 2 and below 3 unspecified. Solmetric counts zero state support there pending clarification.

## Financing and payment timing

Budget checks use the gross price. Cash flows apply assistance at installation for comparison. Actual payment follows approval, inspection and commissioning. Plan for that delay.

The optional household loan models [MNRE’s July 2026 illustration](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2290407) of 5.75% over ten years through 3 kWp, the [public bank model loan limit](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2175815) of ₹2 lakh and a [10% contribution](https://bankofbaroda.bank.in/loans/other-loans/pm-suryaghar-yojana-standalone). Solmetric finances 90% of the net installation price up to that limit. Cleaning equipment and systems above 3 kWp are self-funded in this scenario. The model groups 120 monthly repayments into ten annual totals, assumes a constant rate and omits fees and any moratorium. The no-grant comparison keeps the same loan assumptions. Actual bank terms and approval can differ.
