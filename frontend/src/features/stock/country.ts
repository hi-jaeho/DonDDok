const countryNames: Readonly<Record<string, string>> = {
  KR: "한국",
  US: "미국",
  JP: "일본",
};

export function stockCountryName(country: string) {
  return countryNames[country] ?? country;
}
