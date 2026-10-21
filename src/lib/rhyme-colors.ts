/** Stable categorical colors for rhyme letters (readable on light UI). */
const PALETTE: Record<string, { bg: string; fg: string; soft: string }> = {
  A: { bg: "#e11d48", fg: "#fff", soft: "rgba(225, 29, 72, 0.16)" },
  B: { bg: "#2563eb", fg: "#fff", soft: "rgba(37, 99, 235, 0.16)" },
  C: { bg: "#d97706", fg: "#fff", soft: "rgba(217, 119, 6, 0.18)" },
  D: { bg: "#0891b2", fg: "#fff", soft: "rgba(8, 145, 178, 0.16)" },
  E: { bg: "#c2410c", fg: "#fff", soft: "rgba(194, 65, 12, 0.16)" },
  F: { bg: "#4d7c0f", fg: "#fff", soft: "rgba(77, 124, 15, 0.16)" },
  G: { bg: "#db2777", fg: "#fff", soft: "rgba(219, 39, 119, 0.16)" },
  H: { bg: "#0f766e", fg: "#fff", soft: "rgba(15, 118, 110, 0.16)" },
  I: { bg: "#b45309", fg: "#fff", soft: "rgba(180, 83, 9, 0.18)" },
  J: { bg: "#1d4ed8", fg: "#fff", soft: "rgba(29, 78, 216, 0.16)" },
};

const FALLBACK = { bg: "#475569", fg: "#fff", soft: "rgba(71, 85, 105, 0.16)" };

export function rhymeColor(letter: string) {
  if (!letter || letter === "–") return FALLBACK;
  return PALETTE[letter.toUpperCase()] || FALLBACK;
}

export function rhymeStyle(letter: string): {
  backgroundColor: string;
  color: string;
} {
  const c = rhymeColor(letter);
  return { backgroundColor: c.bg, color: c.fg };
}

export function rhymeSoftStyle(letter: string): {
  backgroundColor: string;
  color: string;
  boxShadow: string;
} {
  const c = rhymeColor(letter);
  return {
    backgroundColor: c.soft,
    color: c.bg,
    boxShadow: `inset 0 0 0 1px ${c.bg}33`,
  };
}
