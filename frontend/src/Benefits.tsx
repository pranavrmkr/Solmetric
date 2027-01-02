// Small spot illustrations use the same sun, panel and leaf colours as the cover.
export function Benefits() {
  return (
    <ul className="benefits wrap">
      <li>
        <svg aria-hidden="true" viewBox="0 0 76 72">
          <g stroke="#e99e12" strokeWidth="2.8">
            <circle cx="44" cy="24" r="13" fill="#ffca52" />
            <path d="M44 2v5m0 34v5M22 24h5m34 0h5M29 9l3.5 3.5M56 36l3.5 3.5m0-30.5L56 12.5M29 39.5l3.5-3.5" />
          </g>
          <path
            d="M19 29h39l10 29H9z"
            fill="#d6e8d6"
            stroke="#185746"
            strokeWidth="2.6"
          />
          <path
            d="M28 30l-5 27m15-27v27m10-27l5 27M17 38h44m-47 9h50M30 58l-2 8m18-8 2 8m-26 0h33"
            stroke="#185746"
            strokeWidth="2.2"
          />
        </svg>
        <div>
          <h2>Solar potential</h2>
          <p>See how many panels fit and how much power they could generate.</p>
        </div>
      </li>
      <li>
        <svg aria-hidden="true" viewBox="0 0 76 72">
          <g stroke="#185746" strokeWidth="2.5" fill="#d6e8d6">
            <path d="M31 42h10v22H31zm14-12h10v34H45zm14-9h9v43h-9z" />
            <path d="M10 32l16-15 10 7L57 6M45 6h12v12M6 64h66" fill="none" />
          </g>
          <circle
            cx="23"
            cy="48"
            r="17"
            fill="#ffce62"
            stroke="#d9910c"
            strokeWidth="2"
          />
          <path
            d="M17 40h12m-12 4h12m-9-4c8 0 8 9 0 9h-2l8 8"
            stroke="#234b37"
            strokeWidth="2.3"
            fill="none"
          />
        </svg>
        <div>
          <h2>Electricity savings</h2>
          <p>Weigh upfront costs against 25 years of bill savings.</p>
        </div>
      </li>
      <li>
        <svg aria-hidden="true" viewBox="0 0 76 72">
          <path
            d="M29 8C24 20 9 32 9 45a20 20 0 0 0 40 0C49 32 34 20 29 8Z"
            stroke="#185746"
            fill="#d6e8d6"
            strokeWidth="2.6"
          />
          <path
            d="M17 44q0 10 10 12"
            stroke="#185746"
            strokeWidth="2.5"
            fill="none"
          />
          <path
            d="M54 5q1 13 13 14-12 1-13 14-2-13-13-14Q52 18 54 5Z"
            stroke="#df9313"
            fill="#ffce62"
            strokeWidth="2.1"
          />
          <path
            d="M61 37q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9Z"
            stroke="#185746"
            fill="#f6fbf4"
            strokeWidth="2.2"
          />
        </svg>
        <div>
          <h2>Panel cleaning</h2>
          <p>
            Find a cleaning schedule based on local dust, rainfall and water
            costs.
          </p>
        </div>
      </li>
    </ul>
  );
}
