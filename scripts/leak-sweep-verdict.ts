/**
 * Step B.9 (D-083): what a report of the discovery leak sweep means for a release. Pure, so the unit suite holds it
 * without a running instance (`tests/b9-leak-sweep.test.ts`); `scripts/discovery-leak-sweep.ts --reviewed <file>`
 * applies it to a real crawl, and job `app` runs that as a step (`scripts/ci/leak-sweep.sh`).
 *
 * Five classes are counted and must be 0: a LINK, a TEXT, a PAYLOAD, a PAGE or a LISTING finding is a leak by itself.
 * A WORD match needs a person's reading, so the reading is done once and pinned (`leak-register.md` §2): the reviewed
 * list names each word with the pages it was read on and the register line that owns it. A word outside the list
 * fails, a listed word on a page it was not read on fails, and a listed word or page nothing shows any more fails too,
 * so the list only shrinks. A crawl that read too few pages, or could not read one, proves nothing and fails.
 */

/** The words that denote an excluded category, by category. A match is a pointer for a person, not proof of a listing. */
export const EXCLUDED_CATEGORY_WORDS = [
  ['aqiqah-khitanan', ['aqiqah', 'akikah', 'khitan', 'khitanan', 'sunatan']],
  ['tahlilan', ['tahlil', 'tahlilan', 'memorial']],
  ['syukuran', ['syukuran', 'tasyakuran', 'thanksgiving']],
  ['holiday-gathering', ['hari raya', 'halal bihalal', 'halalbihalal', 'lebaran', 'natal', 'holiday', 'holidays', 'christmas']],
] as const;

/**
 * The Indonesian name each excluded category carried in the occasion registry until step B.17. The registry holds one
 * label now, in English (ADR-O25), so the sweep keeps these spellings itself and goes on searching for them as names:
 * a mock design or an older text can still carry one, and a name is searched as TEXT and PAYLOAD, two counted classes
 * (D-117). One entry per excluded category; a category that becomes active leaves this list with its words above.
 */
export const EXCLUDED_CATEGORY_NAMES = [
  ['aqiqah-khitanan', ['Aqiqah & Khitanan']],
  ['tahlilan', ['Tahlilan & Doa']],
  ['syukuran', ['Syukuran']],
  ['holiday-gathering', ['Hari raya']],
] as const;

/**
 * The names the sweep searches for one excluded category: the registry's label and the names above, each once. Only a
 * name of more than one word is a name term; a single word is held by the word table above, where a person reads it.
 */
export function excludedNameTerms(category: string, label: string): string[] {
  const own: readonly string[] = EXCLUDED_CATEGORY_NAMES.find(([id]) => id === category)?.[1] ?? [];
  return [...new Set([label, ...own])].filter((name) => name.includes(' ') || name.includes('&'));
}

export const COUNTED_KINDS = ['LINK', 'TEXT', 'PAYLOAD', 'PAGE', 'LISTING'] as const;

export type SweepFinding = { kind: string; locale: string; term: string; category: string; pages: readonly string[]; count: number; snippet?: string };
export type SweepCrawl = Record<string, { pages: number; failures: readonly string[] }>;
export type ReviewedWord = {
  term: string;
  category: string;
  /** Every page the word was read on, as path and query. The word is accepted there and nowhere else. */
  pages: readonly string[];
  /** The line of `docs/build/leak-register.md` that owns the word. */
  register: string;
  reason: string;
};
export type ReviewedWords = {
  about: string;
  reviewedOn: string;
  /** The fewest pages a crawl of one language may read and still count as a sweep of the site. */
  minimumPages: number;
  words: readonly ReviewedWord[];
};
export type SweepVerdict = { ok: boolean; failures: string[] };

const sameTerm = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function judgeSweep(findings: readonly SweepFinding[], reviewed: ReviewedWords, crawl: SweepCrawl = {}): SweepVerdict {
  const failures: string[] = [];

  for (const [locale, state] of Object.entries(crawl)) {
    if (state.pages < reviewed.minimumPages) {
      failures.push(`crawl ${locale}: ${state.pages} pages read, fewer than the ${reviewed.minimumPages} a sweep of the site reads`);
    }
    for (const failure of state.failures) failures.push(`crawl ${locale}: a page could not be read and was not swept: ${failure}`);
  }

  for (const kind of COUNTED_KINDS) {
    for (const finding of findings.filter((candidate) => candidate.kind === kind)) {
      failures.push(`${kind} (${finding.locale}, ${finding.category}): ${finding.term} on ${finding.pages.slice(0, 3).join(' ')}`);
    }
  }

  const words = findings.filter((finding) => finding.kind === 'WORD');
  for (const finding of words) {
    const entry = reviewed.words.find((word) => sameTerm(word.term, finding.term));
    if (!entry) {
      failures.push(`WORD (${finding.locale}, ${finding.category}): "${finding.term}" is not on the reviewed list; seen on ${finding.pages.slice(0, 3).join(' ')}`);
      continue;
    }
    const unread = finding.pages.filter((page) => !entry.pages.includes(page));
    if (unread.length > 0) {
      failures.push(`WORD (${finding.locale}, ${finding.category}): "${finding.term}" was reviewed on other pages, not on ${unread.slice(0, 3).join(' ')}`);
    }
  }

  // The list only shrinks: an entry nothing shows any more leaves it, so a word cannot come back unread.
  for (const entry of reviewed.words) {
    const seen = new Set(words.filter((finding) => sameTerm(finding.term, entry.term)).flatMap((finding) => [...finding.pages]));
    if (seen.size === 0) {
      failures.push(`reviewed list: no page shows "${entry.term}" any more; remove its entry (${entry.register})`);
      continue;
    }
    const gone = entry.pages.filter((page) => !seen.has(page));
    if (gone.length > 0) failures.push(`reviewed list: "${entry.term}" is no longer on ${gone.slice(0, 3).join(' ')}; remove the page from its entry (${entry.register})`);
  }

  return { ok: failures.length === 0, failures };
}
