import { NON_AFFILIATION_NOTICE } from "@tiguidou/domain";

/** On every public page (CLAUDE.md §6). The text comes from the domain, asserted exactly in tests. */
export function NonAffiliationFooter() {
  return (
    <footer className="border-t border-line bg-paper px-4 py-6">
      <p className="mx-auto max-w-prose font-text text-sm text-label">{NON_AFFILIATION_NOTICE}</p>
    </footer>
  );
}
