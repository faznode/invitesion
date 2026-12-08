'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, MessageSquareText, TriangleAlert } from 'lucide-react';
import { saveResultOf, type SaveResult } from '@/lib/invitation/autosave';
import { WHATSAPP_TEMPLATE_MAX, WHATSAPP_TONES, WHATSAPP_TONE_PRESETS, whatsAppMessage, whatsAppToneOf } from '@/lib/invitation/whatsapp';

/**
 * B.16 part 2 (D-098): the message a host sends from the roster, edited where it is used. Three tone presets fill the
 * field; the preview is the message one guest receives, built by the one builder (`whatsAppMessage`); Save writes
 * `whatsappTemplate` through the detail route with the version this page loaded, the same door as the editor's WhatsApp
 * tab, and refreshes the page so every row's button carries the saved text.
 *
 * Only this one key is sent, so a save over a newer version replaces nothing else: when the invitation changed
 * elsewhere, the host is told and may save the template on top of it.
 *
 * An empty field is not saved: the stored config keeps a key a save leaves out, so an emptied template would look
 * removed here while the old one stayed in force.
 */

type Notice = { kind: 'saved' | 'problem'; text: string };

function problemText(result: Exclude<SaveResult, { kind: 'saved' } | { kind: 'conflict' }>): string {
  if (result.kind === 'refused') {
    if (result.reason === 'signin') return 'Your session has ended. Sign in again, then save.';
    if (result.reason === 'notfound') return 'This invitation is no longer available to your account.';
    return 'The message was not accepted. Keep it within the limit and try again.';
  }
  if (result.reason === 'network') return 'Not saved: the connection was interrupted. Try again.';
  return 'Not saved: the server did not confirm the change. Try again in a moment.';
}

export function WhatsAppTemplateEditor({
  invitationId,
  initialTemplate,
  initialVersion,
  sample,
}: {
  invitationId: number;
  initialTemplate: string;
  initialVersion: number;
  /** The guest the preview is written for: a guest of the list, or a sample name when the list is empty. */
  sample: { name: string; link: string };
}) {
  const router = useRouter();
  const fieldId = useId();
  const [text, setText] = useState(initialTemplate);
  const [stored, setStored] = useState(initialTemplate.trim());
  const [version, setVersion] = useState(initialVersion);
  const [newerVersion, setNewerVersion] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const trimmed = text.trim();
  const tone = whatsAppToneOf(text);
  const dirty = trimmed !== stored;
  const canSave = dirty && trimmed.length > 0 && !saving;
  const storedTone = whatsAppToneOf(stored);
  const summary = stored ? (storedTone ? WHATSAPP_TONE_PRESETS[storedTone].label : 'Your own text') : 'Default message';

  async function save(expectedVersion: number) {
    if (!trimmed || saving) return;
    setSaving(true);
    setNotice(null);
    let result: SaveResult;
    try {
      const response = await fetch(`/api/invitations/${invitationId}/detail`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ whatsappTemplate: trimmed, expectedVersion }),
      });
      result = saveResultOf(response.status, await response.json().catch(() => null));
    } catch {
      result = { kind: 'retry', reason: 'network' };
    }
    setSaving(false);
    if (result.kind === 'saved') {
      setVersion(result.version);
      setNewerVersion(null);
      setStored(trimmed);
      setNotice({ kind: 'saved', text: 'Saved. Every WhatsApp button in the list sends this message now.' });
      router.refresh();
      return;
    }
    if (result.kind === 'conflict') {
      setNewerVersion(result.currentVersion);
      setNotice({ kind: 'problem', text: 'Not saved: this invitation was changed somewhere else after this page loaded. Saving now replaces the message template only.' });
      return;
    }
    setNotice({ kind: 'problem', text: problemText(result) });
  }

  return (
    <details className="group rounded-xl border bg-white">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
        <MessageSquareText className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-slate-900">WhatsApp message</span>
          <span className="mt-0.5 block text-sm text-slate-500">
            In use: <span className="font-semibold text-slate-700">{summary}</span>
          </span>
        </span>
        <span className="shrink-0 rounded-lg border px-3 py-2 text-xs font-bold text-slate-700 group-open:hidden">Edit</span>
        <span className="hidden shrink-0 rounded-lg border px-3 py-2 text-xs font-bold text-slate-700 group-open:inline">Close</span>
      </summary>

      <div className="grid gap-5 border-t p-5 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <fieldset>
            <legend className="text-xs font-semibold text-slate-700">Start from a tone</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {WHATSAPP_TONES.map((value) => {
                const preset = WHATSAPP_TONE_PRESETS[value];
                const chosen = tone === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={chosen}
                    title={preset.hint}
                    onClick={() => {
                      setText(preset.message);
                      setNotice(null);
                    }}
                    className={`inline-flex min-h-10 items-center rounded-full px-4 text-xs font-semibold ring-1 transition ${
                      chosen ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 min-h-5 text-xs text-slate-500">{tone ? WHATSAPP_TONE_PRESETS[tone].hint : 'Your own text. Choose a tone to start over from it.'}</p>
          </fieldset>

          <div>
            <label htmlFor={fieldId} className="text-xs font-semibold text-slate-700">
              Message
            </label>
            <textarea
              id={fieldId}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setNotice(null);
              }}
              rows={7}
              maxLength={WHATSAPP_TEMPLATE_MAX}
              placeholder={whatsAppMessage(null, { name: '{name}', link: '{link}' })}
              aria-describedby={`${fieldId}-help`}
              className="mt-1.5 w-full rounded-lg border px-3 py-2 text-sm leading-relaxed outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
            <div id={`${fieldId}-help`} className="mt-1 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-slate-500">
              <p>
                Write <code className="font-mono text-slate-700">{'{name}'}</code> for the guest&apos;s name and <code className="font-mono text-slate-700">{'{link}'}</code> for their personal link.
                Without <code className="font-mono text-slate-700">{'{link}'}</code>, the link is added at the end.
              </p>
              <p className="tabular-nums">
                {trimmed.length} / {WHATSAPP_TEMPLATE_MAX}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!canSave}
              onClick={() => save(version)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {saving ? 'Saving' : 'Save message'}
            </button>
            {newerVersion !== null && !saving && trimmed.length > 0 && (
              <button type="button" onClick={() => save(newerVersion)} className="inline-flex min-h-11 items-center rounded-lg border border-amber-300 bg-amber-50 px-4 text-sm font-bold text-amber-900">
                Save the template anyway
              </button>
            )}
            {dirty && !saving && (
              <button
                type="button"
                onClick={() => {
                  setText(stored);
                  setNotice(null);
                }}
                className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Discard changes
              </button>
            )}
          </div>
          <p role="status" className={`flex min-h-5 items-start gap-1.5 text-sm ${notice?.kind === 'problem' ? 'text-red-700' : 'text-emerald-700'}`}>
            {notice?.kind === 'saved' && <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            {notice?.kind === 'problem' && <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            {notice?.text ?? (dirty && trimmed.length === 0 ? 'Write a message or choose a tone: an empty message is not saved.' : '')}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-700">Preview, as {sample.name} receives it</p>
          <div className="mt-2 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
            <p className="whitespace-pre-wrap break-words rounded-lg bg-white p-3 text-sm leading-relaxed text-slate-800 shadow-sm">{whatsAppMessage(text, sample)}</p>
          </div>
          <p className="mt-2 text-xs text-slate-500">{trimmed ? (dirty ? 'Not saved yet: the list still sends the saved message.' : 'This is what the list sends.') : 'No message of your own: the default message is sent.'}</p>
        </div>
      </div>
    </details>
  );
}
