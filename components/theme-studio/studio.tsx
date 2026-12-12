'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, ChevronRight, Crown, Expand, FileUp, LockKeyhole, Minimize, Pause, Play, RotateCcw } from 'lucide-react';
import { z } from 'zod';
import { checkReviewChoices } from '@/app/theme-studio/actions';
import { previewSelection, type PreviewChoices, type ThemePreview } from '@/lib/invitation/theme-preview';
import { AssetPicker, price } from './asset-picker';
import { Cover, useReducedMotion, type CoverCopy } from './cover';
import { ReviewDialog } from './review-dialog';
import styles from './studio.module.css';

const initialCopy = { first: 'Aditya', second: 'Laras', date: '2027-09-18' };
const wording = z.object({ first: z.string().trim().min(1).max(24), second: z.string().trim().min(1).max(24), date: z.string().date() }).strict();
const versionNote = z.string().trim().min(1).max(500);
const proof = z.union([
  z.object({ selection: z.unknown(), versionNote, copy: wording }).strict(),
  z.object({ revision: z.object({ versionNote, scope: z.unknown(), placements: z.unknown() }).strict(), copy: wording }).strict(),
]);

export function ThemeStudio({ preview, name, mood, brand }: { preview: ThemePreview; name: string; mood: string; brand: ReactNode }) {
  const initial = () => preview.slots.map((slot) => slot.initial);
  const [choices, setChoices] = useState<PreviewChoices>(initial);
  const [previousNote, setPreviousNote] = useState<string>();
  const [opening, setOpening] = useState(false);
  const [copy, setCopy] = useState<CoverCopy>(initialCopy);
  const [showCopy, setShowCopy] = useState(false);
  const [playing, setPlaying] = useState<boolean>();
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');
  const reduced = useReducedMotion();
  const motion = playing ?? !reduced;
  const dialog = useRef<HTMLDialogElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const tabs = useId();
  const draft = previewSelection(preview, choices);
  const valid = wording.safeParse(copy).success;
  const changed = previousNote || choices.some((code, i) => code !== preview.slots[i].initial) || copy !== initialCopy;

  function reset() {
    setPreviousNote(undefined); setChoices(initial()); setCopy(initialCopy); setError(''); setShowCopy(false);
  }

  async function openRevision(file: File) {
    setOpening(true);
    try {
      if (file.size > 32768) throw new Error('File too large');
      const parsed = proof.parse(JSON.parse(await file.text()));
      const checked = 'revision' in parsed
        ? await checkReviewChoices('upgrade', { ...parsed.revision, versionNote: 'Import' })
        : await checkReviewChoices('import', parsed.selection);
      if (!checked) throw new Error('Incompatible revision.');
      previewSelection(preview, checked.codes);
      setPreviousNote('revision' in parsed ? parsed.revision.versionNote : parsed.versionNote);
      setChoices(checked.codes); setCopy(parsed.copy); setShowCopy(true); setError('');
    } catch {
      setError(`Choose a matching ${name} revision file. Your current draft has not changed.`);
    } finally {
      setOpening(false);
    }
  }

  return (
    <main className={styles.studio} data-expanded={expanded} onKeyDown={(event) => { if (event.key === 'Escape') setExpanded(false); }}>
      <header className={styles.header} inert={expanded}>
        <div className={styles.path}>{brand}<ChevronRight size={16} aria-hidden="true" /><span>Theme studio</span></div>
        <div className={styles.actions}>
          <input ref={upload} type="file" hidden accept="application/json,.json" aria-label="Open a revision file" onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void openRevision(file);
            event.currentTarget.value = '';
          }} />
          <button type="button" aria-label="Open revision" title="Open revision" disabled={opening} onClick={() => upload.current?.click()}>
            <FileUp size={17} aria-hidden="true" /><span>Open revision</span>
          </button>
          <button type="button" aria-label="Reset draft" title="Reset draft" disabled={opening || !changed} onClick={reset}>
            <RotateCcw size={16} aria-hidden="true" /><span>Reset</span>
          </button>
          <button type="button" className={styles.primary} disabled={opening || !valid} onClick={() => dialog.current?.showModal()}>
            Review<span> selection</span><ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className={styles.workspace}>
        <aside className={styles.sidebar} aria-label="Theme options" inert={expanded}>
          <div className={styles.controls}>
            <div className={styles.intro}>
              <p>Wedding <span>·</span> {mood}</p>
              <h1>{name}</h1>
            </div>
            <div className={styles.tabs} aria-label="Edit invitation" role="group">
              {['Assets', 'Wording'].map((text, index) => (
                <button key={text} type="button" aria-pressed={showCopy === Boolean(index)} aria-controls={tabs} onClick={() => setShowCopy(Boolean(index))}>{text}</button>
              ))}
            </div>
            {error && <p className={styles.notice} role="alert">{error}</p>}
            {opening && <p className={styles.notice} role="status">Checking revision…</p>}
            {previousNote && <p className={styles.notice} role="status"><LockKeyhole size={16} aria-hidden="true" />The artwork is locked for this revision. Reset to start a new design.</p>}
            <div id={tabs} inert={opening}>
              <div hidden={showCopy}>
                <AssetPicker preview={preview} locked={!!previousNote} choices={choices} onPick={setChoices} />
              </div>
              {showCopy && <div className={styles.fields}>
                {(['first', 'second', 'date'] as const).map((key, index) => (
                  <label key={key}>{['First name', 'Second name', 'Wedding date'][index]}
                    <input type={key === 'date' ? 'date' : 'text'} value={copy[key]} maxLength={24} required
                      onChange={(event) => setCopy({ ...copy, [key]: event.target.value })} />
                  </label>
                ))}
                {!valid && <p role="alert">Enter both names and a valid date before review.</p>}
              </div>}
            </div>
          </div>
          <div className={styles.totals}>
            <div aria-live="polite"><Crown aria-hidden="true" size={18} /> Premium add-ons<strong>{price(draft.extrasIdr)}</strong></div>
            <p>Sample prices only. No payment in this studio.</p>
          </div>
        </aside>
        <section className={styles.stage} aria-label="Live preview">
          <div className={styles.tools}>
            <button type="button" onClick={() => setPlaying(!motion)}>
              {motion ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              {motion ? 'Pause motion' : 'Play motion'}
            </button>
            <button type="button" aria-label={expanded ? 'Exit expanded preview' : 'Expand preview'} aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>
              {expanded ? <Minimize size={17} aria-hidden="true" /> : <Expand size={17} aria-hidden="true" />}
            </button>
          </div>
          <Cover copy={copy} playing={motion} draft={draft} />
        </section>
      </div>
      <ReviewDialog key={previousNote} dialog={dialog} baseIdr={preview.baseIdr} choices={choices} draft={draft} copy={copy} previousNote={previousNote} />
    </main>
  );
}
