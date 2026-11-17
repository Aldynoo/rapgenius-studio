import { LegalShell } from "@/components/marketing/legal-shell";

export default function RefundsPage() {
  return (
    <LegalShell title="Refunds & cancellation">
      <p>
        Current Pro activation is via a local license key. When paid
        subscriptions are enabled through a payment provider, this page will
        state:
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>Billing period and renewal</li>
        <li>How to cancel</li>
        <li>Cooling-off / withdrawal rights where required (e.g. EU)</li>
        <li>Refund eligibility and timelines</li>
      </ul>
      <p>
        Until a paid checkout is live, local unlock keys are provided for
        evaluating Pro features and are not a consumer subscription contract.
      </p>
    </LegalShell>
  );
}
