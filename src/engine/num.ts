import Decimal from "break_infinity.js";

// All resource math goes through Decimal from day one (spec §4) so numbers can
// grow past float64 safely without a painful retrofit later.

export { Decimal };

export function D(v: number | string | Decimal): Decimal {
  return v instanceof Decimal ? v : new Decimal(v);
}

const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

/** Human formatting: 1234 -> "1.23K", small numbers keep sensible decimals. */
export function fmt(v: Decimal | number, decimals = 2): string {
  const d = D(v);
  if (d.lt(0)) return "-" + fmt(d.neg(), decimals);
  if (d.eq(0)) return "0";
  if (d.lt(1)) return d.toNumber().toFixed(decimals).replace(/\.?0+$/, "") || "0";
  const e = Math.floor(d.log10());
  if (e < 3) {
    const n = d.toNumber();
    return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
  }
  const tier = Math.floor(e / 3);
  if (tier < SUFFIXES.length) {
    const scaled = d.div(new Decimal(10).pow(tier * 3)).toNumber();
    return scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2) + SUFFIXES[tier];
  }
  return d.toExponential(2);
}

/** Format in-loop seconds as a compact clock string ("1d 4h", "12m 30s"). */
export function fmtLoopTime(sec: number): string {
  sec = Math.max(0, Math.round(sec));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
