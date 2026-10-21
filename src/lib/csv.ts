import type { BarRow } from "./types";

export function barsToCsv(bars: BarRow[]): string {
  const header = [
    "Bar",
    "Beat 1 label",
    "Beat 1 words",
    "Beat 1 breath",
    "Beat 2 label",
    "Beat 2 words",
    "Beat 2 breath",
    "Beat 3 label",
    "Beat 3 words",
    "Beat 3 breath",
    "Beat 4 label",
    "Beat 4 words",
    "Beat 4 breath",
    "Syllables",
    "Rhyme",
    "End word",
    "Flow",
    "Lyric line",
  ];

  const rows = bars.map((bar) => {
    const cells = bar.beats.flatMap((beat) => [
      beat.label,
      beat.isBreath ? "" : beat.words.join(" "),
      beat.breathLabel ||
        (beat.openSlots.length ? `BREATH ${beat.openSlots.join(" ")}` : ""),
    ]);
    return [
      String(bar.index + 1),
      ...cells,
      String(bar.totalSyllables),
      bar.rhymeLetter,
      bar.endWord,
      bar.flowPattern,
      bar.line,
    ].map(csvEscape);
  });

  return [header.map(csvEscape).join(","), ...rows.map((r) => r.join(","))].join(
    "\n",
  );
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
