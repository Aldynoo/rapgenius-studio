import { LegalShell } from "@/components/marketing/legal-shell";

export default function CopyrightPage() {
  return (
    <LegalShell title="Copyright & music policy">
      <h2 className="panel-title text-lg text-[var(--ink)]">User uploads</h2>
      <p>
        Users may only upload audio they own or are licensed to use for their
        intended purpose. RapGenius AI Studio does not review every upload and
        does not clear samples or beats for commercial release.
      </p>
      <h2 className="panel-title text-lg text-[var(--ink)]">Ownership</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Users keep their original lyrics and vocal recordings.</li>
        <li>The app does not claim ownership of exported WAV/MP3 files.</li>
        <li>
          Uploading a beat does not transfer any rights in that beat to
          RapGenius.
        </li>
      </ul>
      <h2 className="panel-title text-lg text-[var(--ink)]">Complaints</h2>
      <p>
        For copyright complaints about content we host publicly (if that ever
        exists), contact the designated agent listed by the business seller.
        Today’s local-first build does not host user music on our servers.
      </p>
      <p>
        US operators should review DMCA agent designation and repeat-infringer
        policies before enabling public sharing.
      </p>
    </LegalShell>
  );
}
