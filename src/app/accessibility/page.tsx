import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = { title: "Accessibility Statement" };

export default function AccessibilityPage() {
  return (
    <LegalPageShell
      title="Accessibility Statement"
      subtitle={`Our commitment to inclusive, keyboard-friendly, and WCAG 2.2 AA-aligned design across ${BRAND.name}.`}
      badge="WCAG 2.2 AA Target"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Accessibility Features</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Light, Dark, and System theme options with clear contrast tokens.</li>
          <li>Keyboard navigation and explicit labels (`htmlFor` / `id` / `aria-label`) across forms and controls.</li>
          <li>Semantic headings, landmark regions, and responsive layouts for desktop, tablet, and mobile.</li>
          <li>Clear text disclosures that do not rely on color alone.</li>
        </ul>
        <p>If you encounter an accessibility barrier, please contact <strong>{BRAND.supportEmail}</strong> so we can address it promptly.</p>
      </section>
    </LegalPageShell>
  );
}
