import { money, fmt, months, type Saved } from "./data";
import { Save, Pencil } from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
export type Props = { item: Saved; edit: () => void; save: () => void };
export function Results({ item, edit, save }: Props) {
  const { report: r } = item,
    f = r.financial;
  return (
    <section className="surface report">
      <div className="row">
        <h2>{f.npv > 0 ? "Recommended system" : "Reconsider installation"}</h2>
        <div className="tools">
          <button className="secondary" onClick={edit}>
            <Pencil />
            Edit inputs
          </button>
          <button className="primary" onClick={save}>
            <Save />
            Save report
          </button>
        </div>
      </div>
      <div className="metrics">
        {[
          ["Capacity", fmt(r.kw, " kWp")],
          ["Investment", money(f.investment)],
          ["Year one net savings", money(f.net)],
          ["Payback", fmt(f.payback, " years")],
        ].map(([k, v]) => (
          <div key={k}>
            {k}
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <p>
        {r.kw * 2} panels use about {r.kw * 6} m². This size has the highest net
        present value of {r.alternatives.length} sizes compared.
      </p>
      <h3>Monthly generation · kWh</h3>
      <ResponsiveContainer width="100%" height={270}>
        <BarChart
          data={months.map((month, i) => ({
            month,
            kWh: Math.round(r.monthly[i]),
          }))}
        >
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="kWh" fill="#207455" />
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}
