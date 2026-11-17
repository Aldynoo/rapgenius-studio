import { LegalShell } from "@/components/marketing/legal-shell";
import { readFile } from "fs/promises";
import path from "path";

export default async function LicensesPage() {
  let body = "See docs/THIRD_PARTY_LICENSES.md in the repository.";
  try {
    body = await readFile(
      path.join(process.cwd(), "docs/THIRD_PARTY_LICENSES.md"),
      "utf8",
    );
  } catch {
    /* fallback text above */
  }
  return (
    <LegalShell title="Third-party licenses">
      <pre className="studio-scroll max-h-[70vh] overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--line)] bg-[var(--bg-panel)] p-4 font-mono text-[11px] text-[var(--ink)]">
        {body}
      </pre>
    </LegalShell>
  );
}
