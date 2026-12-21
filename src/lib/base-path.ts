/** Empty during local dev. `/rapgenius-studio` on GitHub Pages. */
export function withBase(path: string) {
  return `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${path}`;
}
