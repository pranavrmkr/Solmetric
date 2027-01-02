// Districts and headquarters: Tamil Nadu Lok Bhavan. Town points adapted
// from GeoNames (CC BY 4.0). See documentation/models.md for sources.
type DistrictRow = [
  district: string,
  tamil: string,
  lat: number,
  lon: number,
  aliases?: string[],
  headquarters?: string,
];

const rows: DistrictRow[] = [
  ["Ariyalur", "அரியலூர்", 11.13849, 79.07556],
  [
    "Chengalpattu",
    "செங்கல்பட்டு",
    12.69184,
    79.97661,
    ["Chengalpet", "Chingleput"],
  ],
  ["Chennai", "சென்னை", 13.0827, 80.2707, ["Madras"]],
  ["Coimbatore", "கோயம்புத்தூர்", 11.0168, 76.9558, ["Kovai", "கோவை"]],
  ["Cuddalore", "கடலூர்", 11.75617, 79.76693],
  ["Dharmapuri", "தருமபுரி", 12.1277, 78.15794, ["தர்மபுரி"]],
  ["Dindigul", "திண்டுக்கல்", 10.36896, 77.98036],
  ["Erode", "ஈரோடு", 11.3428, 77.72741],
  ["Kallakurichi", "கள்ளக்குறிச்சி", 11.7404, 78.959, ["Kallakkurichi"]],
  ["Kancheepuram", "காஞ்சிபுரம்", 12.83515, 79.70006, ["Kanchipuram", "Kanchi"]],
  [
    "Kanyakumari",
    "கன்னியாகுமரி",
    8.17899,
    77.43227,
    ["Kanniyakumari", "நாகர்கோவில்"],
    "Nagercoil",
  ],
  ["Karur", "கரூர்", 10.95771, 78.08095],
  ["Krishnagiri", "கிருஷ்ணகிரி", 12.51921, 78.21382],
  ["Madurai", "மதுரை", 9.919, 78.11953],
  ["Mayiladuthurai", "மயிலாடுதுறை", 11.10354, 79.655, ["Mayavaram"]],
  ["Nagapattinam", "நாகப்பட்டினம்", 10.76377, 79.84313],
  ["Namakkal", "நாமக்கல்", 11.22126, 78.16524],
  [
    "Nilgiris",
    "நீலகிரி",
    11.4134,
    76.69521,
    [
      "The Nilgiris",
      "Udhagamandalam",
      "Udagamandalam",
      "Ootacamund",
      "ஊட்டி",
      "உதகமண்டலம்",
    ],
    "Ooty",
  ],
  ["Perambalur", "பெரம்பலூர்", 11.23333, 78.88333],
  ["Pudukkottai", "புதுக்கோட்டை", 10.38128, 78.82141, ["Pudukottai"]],
  [
    "Ramanathapuram",
    "இராமநாதபுரம்",
    9.37158,
    78.83077,
    ["Ramnad", "ராமநாதபுரம்"],
  ],
  ["Ranipet", "இராணிப்பேட்டை", 12.92471, 79.33331, ["Ranipettai", "ராணிப்பேட்டை"]],
  ["Salem", "சேலம்", 11.65376, 78.15538],
  ["Sivaganga", "சிவகங்கை", 9.84701, 78.48358, ["Sivagangai"]],
  ["Tenkasi", "தென்காசி", 8.96003, 77.31525, ["Thenkasi"]],
  ["Thanjavur", "தஞ்சாவூர்", 10.78523, 79.13909, ["Tanjore"]],
  ["Theni", "தேனி", 10.01115, 77.47772, ["Theni Allinagaram"]],
  ["Thiruvallur", "திருவள்ளூர்", 13.14376, 79.90889, ["Tiruvallur"]],
  ["Thiruvarur", "திருவாரூர்", 10.77269, 79.6368, ["Tiruvarur"]],
  [
    "Thoothukudi",
    "தூத்துக்குடி",
    8.76735,
    78.13425,
    ["Tuticorin", "Thoothukkudi", "Thuthukudi"],
  ],
  [
    "Tiruchirappalli",
    "திருச்சிராப்பள்ளி",
    10.8155,
    78.69651,
    ["Trichy", "Tiruchirapalli", "Tiruchi", "திருச்சி"],
  ],
  ["Tirunelveli", "திருநெல்வேலி", 8.72742, 77.6838, ["Nellai", "நெல்லை"]],
  [
    "Tirupathur",
    "திருப்பத்தூர்",
    12.49239,
    78.56804,
    ["Tirupattur", "Thirupathur", "Tiruppattur"],
  ],
  ["Tiruppur", "திருப்பூர்", 11.11541, 77.35456, ["Tirupur"]],
  ["Tiruvannamalai", "திருவண்ணாமலை", 12.22662, 79.07461, ["Thiruvannamalai"]],
  ["Vellore", "வேலூர்", 12.9184, 79.13255],
  ["Viluppuram", "விழுப்புரம்", 11.93975, 79.49244, ["Villupuram"]],
  ["Virudhunagar", "விருதுநகர்", 9.58509, 77.95787, ["Virudunagar"]],
];

export const districts = rows.map(
  ([district, tamil, lat, lon, aliases = [], town = district]) => ({
    district,
    tamil,
    town,
    aliases: [district, tamil, town, ...aliases],
    site: { name: town + ", Tamil Nadu", lat, lon },
  }),
);

function normalize(text: string) {
  return text
    .normalize()
    .toLowerCase()
    .replace(/[\s,.-]+/g, "");
}

export function districtSite(query: string) {
  const place = normalize(query)
    .replace(/india$/, "")
    .replace(/(tamilnadu|tn|தமிழ்நாடு)$/, "");
  // The town of Kanyakumari is distinct from the district headquarters.
  if (["kanyakumari", "kanniyakumari", "கன்னியாகுமரி"].includes(place))
    return { name: "Kanyakumari, Tamil Nadu", lat: 8.09008, lon: 77.53841 };
  const key = place.replace(/(district|மாவட்டம்)$/, "");
  return districts.find((d) => d.aliases.some((a) => normalize(a) === key))
    ?.site;
}
