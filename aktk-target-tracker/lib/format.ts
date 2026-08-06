export function compactNumber(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: value >= 1_000_000 ? 2 : 1,
  }).format(value);
}

export function fullNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(Math.round(value));
}

export function percent(value: number): string {
  return `${Math.max(0, value).toFixed(value >= 100 ? 0 : 1)}%`;
}
