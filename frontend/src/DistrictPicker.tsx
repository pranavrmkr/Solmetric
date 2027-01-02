import { ChevronDown } from "lucide-react";
import { districts } from "./tamilNadu";
import type { Place } from "./data";

export function DistrictPicker({
  choose,
  disabled,
}: {
  choose: (place: Place) => void;
  disabled: boolean;
}) {
  return (
    <label className="districtPicker">
      <span className="fullLabel">Tamil Nadu districts</span>
      <span className="shortLabel">TN districts</span>
      <ChevronDown aria-hidden="true" />
      <select
        aria-label="Tamil Nadu district"
        disabled={disabled}
        value=""
        onChange={(e) => choose(districts[Number(e.target.value)].site)}
      >
        <option disabled value="">
          Choose a district headquarters
        </option>
        {districts.map(({ district, tamil, town }, i) => (
          <option key={district} value={i}>
            {district}
            {town !== district && " · " + town} — {tamil}
          </option>
        ))}
      </select>
    </label>
  );
}
