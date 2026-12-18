import { LegalShell } from "@/components/marketing/legal-shell";
import Link from "next/link";

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy">
      <p>
        RapGenius Studio is built <strong>local-first</strong>. Lyrics, beats,
        and vocal takes are processed and stored in your browser (memory,
        localStorage, and IndexedDB) unless you explicitly export files to your
        device.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">What we process</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>On your device:</strong> projects, lyrics, style settings,
          entitlement/license state, recorded takes, optional project backups.
        </li>
        <li>
          <strong>Not uploaded by default:</strong> we do not receive your beats,
          lyrics, or recordings for analysis or AI training.
        </li>
        <li>
          <strong>If you contact support or buy a license later:</strong> email
          and purchase metadata needed to fulfill that request.
        </li>
      </ul>
      <h2 className="panel-title text-lg text-[var(--ink)]">Legal bases (EU/GDPR)</h2>
      <p>
        When personal data is processed (for example support email), purposes
        include providing the service, security, and legal compliance. You may
        have rights to access, rectify, erase, restrict, port, and object —
        contact the seller identity listed in Terms.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">Retention</h2>
      <p>
        Local data remains until you clear site data or delete projects/takes.
        Exported files are under your control on disk.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">Cookies</h2>
      <p>
        See <Link className="text-[var(--amber)]" href="/cookies">/cookies</Link>. We
        aim to avoid non-essential tracking.
      </p>
    </LegalShell>
  );
}
