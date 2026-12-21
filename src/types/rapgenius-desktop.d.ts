export {};

declare global {
  interface Window {
    rapgenius?: {
      saveStudio: (
        folder: string | null,
        files: Record<string, string | Uint8Array>,
      ) => Promise<{ folder: string } | null>;
      openStudio: () => Promise<{
        folder: string;
        files: Record<string, string | Uint8Array>;
      } | null>;
    };
  }
}
