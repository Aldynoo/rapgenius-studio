/** Empty in local dev and the desktop app. Set to `/rapgenius-studio` for GitHub Pages. */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function withBase(path: string) {
  return `${basePath}${path}`;
}
