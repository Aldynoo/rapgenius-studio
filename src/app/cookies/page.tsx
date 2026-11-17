import { LegalShell } from "@/components/marketing/legal-shell";

export default function CookiesPage() {
  return (
    <LegalShell title="Cookies & local storage">
      <p>
        RapGenius uses browser storage to run the studio. This is necessary for
        the product to function.
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>localStorage:</strong> projects, UI section, Pro entitlement
          state.
        </li>
        <li>
          <strong>IndexedDB:</strong> vocal take blobs and optional recovery
          drafts.
        </li>
        <li>
          <strong>Essential cookies:</strong> none required for the local studio
          today; any future auth cookies will be documented here.
        </li>
      </ul>
      <p>
        We do not use advertising cookies in this build. Clear site data in your
        browser to erase local projects and takes.
      </p>
    </LegalShell>
  );
}
