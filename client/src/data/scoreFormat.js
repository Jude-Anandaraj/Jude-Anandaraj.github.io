/* Shared by the leaderboard and profile pages: how each kind of result is written */
export function formatScore(value, unit) {
  if (value == null) return "-";
  if (unit === "time") {
    const m = Math.floor(value / 60);
    const s = value - m * 60;
    return `${m}:${s < 10 ? "0" : ""}${s.toFixed(1)}`;
  }
  const n = Number(value).toLocaleString();
  if (unit === "points") return n;
  return `${n} ${value === 1 ? unit.replace(/s$/, "") : unit}`;
}

export function ordinal(n) {
  const t = n % 100;
  const d = n % 10;
  return `${n}${t > 10 && t < 14 ? "th" : d === 1 ? "st" : d === 2 ? "nd" : d === 3 ? "rd" : "th"}`;
}

/** What wins on a board, in a few words */
export function boardRule(board) {
  if (board.order === "asc") return "Fastest time wins";
  if (board.kind === "total") return "Added up over every match";
  return "Best single run";
}
