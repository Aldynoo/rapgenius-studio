import { LegalShell } from "@/components/marketing/legal-shell";
import Link from "next/link";

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service">
      <p>
        By using RapGenius Studio you agree to these terms. If you do not
        agree, do not use the software.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">The service</h2>
      <p>
        RapGenius provides browser-based tools for lyric structuring, beat
        analysis, coaching flags, and recording. Features labeled Free or Pro
        are described on the pricing page. Pro is activated by a local license
        key in the current build; music stays on your device.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">Your content & rights</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>You retain ownership of your original lyrics and recordings.</li>
        <li>
          You are responsible for having rights to any instrumental or sample
          you upload.
        </li>
        <li>
          RapGenius does not grant you rights to third-party music, and does not
          claim ownership of your exports.
        </li>
      </ul>
      <h2 className="panel-title text-lg text-[var(--ink)]">Acceptable use</h2>
      <p>
        Do not use the app to infringe copyrights, violate publicity/trademark
        rights, or misrepresent endorsement by any artist. Cadence presets are
        descriptive techniques, not artist affiliations.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">Disclaimer</h2>
      <p>
        The software is provided “as is.” Coaching outputs are musical
        observations from deterministic rules, not professional legal, medical,
        or career advice, and not objective talent scores.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">Refunds</h2>
      <p>
        See <Link className="text-[var(--amber)]" href="/refunds">/refunds</Link>.
      </p>
    </LegalShell>
  );
}
