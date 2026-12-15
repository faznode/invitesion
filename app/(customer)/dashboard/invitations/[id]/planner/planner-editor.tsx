'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Check, Loader2, Plus, Save, Trash2, Users } from 'lucide-react';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import {
  DashboardEmptyState,
  DashboardMetricStrip,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
} from '@/components/dashboard/dashboard-primitives';
import type { Locale } from '@/lib/i18n';

type ChecklistItem = { title: string; done: boolean };
type Planner = {
  enabled?: boolean;
  eventName?: string;
  coordinatorName?: string;
  coordinatorPhone?: string;
  notes?: string;
  checklist?: ChecklistItem[];
};

type Props = {
  invitationId: number;
  slug: string;
  eventType: string;
  locale: Locale;
  initial: Planner;
};

type TaskFilter = 'all' | 'open' | 'done';

const INPUT_CLASS =
  'h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm text-foreground transition-[border-color] duration-150 ease-[var(--ease-out-soft)] placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

const LABEL_CLASS = 'text-xs font-medium text-muted-foreground';

function formatEventType(value: string): string {
  const clean = value.trim().replace(/[-_]+/g, ' ');
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : 'Event';
}

export function PlannerEditor({ invitationId, slug, eventType, locale: _locale, initial }: Props) {
  const [planner, setPlanner] = useState<Planner>(initial ?? {});
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'yes' | 'no'; text: string } | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  const items = planner.checklist ?? [];
  const doneCount = items.filter((item) => item.done).length;
  const openCount = items.length - doneCount;
  const progressRatio = items.length > 0 ? doneCount / items.length : 0;

  function updatePlanner(updater: (current: Planner) => Planner) {
    setPlanner(updater);
    setDirty(true);
    setNotice(null);
  }

  function updateItems(next: ChecklistItem[]) {
    updatePlanner((current) => ({ ...current, checklist: next }));
  }

  function addTask(rawTitle?: string) {
    const title = (rawTitle ?? newTaskTitle).trim();
    updatePlanner((current) => ({
      ...current,
      enabled: true,
      checklist: [...(current.checklist ?? []), { title, done: false }],
    }));
    setNewTaskTitle('');
    setFilter('all');
  }

  async function save() {
    setSaving(true);
    setNotice(null);
    // Drop blank checklist rows before saving so the stored schema stays tidy.
    const payload: Planner = { ...planner, checklist: items.filter((item) => item.title.trim()) };
    try {
      const response = await fetch(`/api/invitations/${invitationId}/detail`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ eventPlanner: payload }),
      });
      if (response.ok) {
        setPlanner(payload);
        setDirty(false);
        setNotice({ tone: 'yes', text: 'Changes saved.' });
      } else {
        setNotice({ tone: 'no', text: 'Could not save your changes. Check the fields and try again.' });
      }
    } catch {
      setNotice({ tone: 'no', text: 'Could not reach the server. Check your connection and try again.' });
    } finally {
      setSaving(false);
    }
  }

  const visibleEntries = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      if (filter === 'open') return !item.done;
      if (filter === 'done') return item.done;
      return true;
    });

  const phoneTrimmed = planner.coordinatorPhone?.trim() ?? '';

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <DashboardPageHeader
          backHref="/dashboard/invitations"
          backLabel="My invitations"
          slug={slug}
          badge={
            <DashboardStatusBadge tone={planner.enabled ? 'yes' : 'neutral'}>
              {planner.enabled ? 'Active' : 'Draft'}
            </DashboardStatusBadge>
          }
          title={planner.eventName?.trim() || 'Event planner'}
          description="Private prep notes and tasks for this event. Guests never see this page."
          actions={
            <Link
              href={`/dashboard/invitations/${invitationId}/guests`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              <Users className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              Guests &amp; RSVP
            </Link>
          }
        />

        <DashboardMetricStrip
          items={[
            { label: 'Event type', value: formatEventType(eventType) },
            {
              label: 'Tasks done',
              value: `${doneCount}/${items.length}`,
              note:
                items.length === 0
                  ? 'No tasks added yet'
                  : openCount === 0
                    ? 'Everything checked off'
                    : `${openCount} ${openCount === 1 ? 'task' : 'tasks'} left`,
            },
            { label: 'Coordinator', value: planner.coordinatorName?.trim() || null },
            { label: 'Planner status', value: planner.enabled ? 'Active' : 'Draft' },
          ]}
        />

        <DashboardSurface as="section" id="planner-tasks" aria-labelledby="planner-tasks-heading" className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <h2 id="planner-tasks-heading" className="text-base font-semibold text-foreground">
                Preparation checklist
              </h2>
              <p className="text-sm leading-6 text-muted-foreground">
                Track what still needs to happen before the event starts.
              </p>
            </div>
            {items.length > 0 && (
              <DashboardStatusBadge tone={openCount === 0 ? 'yes' : 'accent'} className="tabular-nums">
                {doneCount} of {items.length} done
              </DashboardStatusBadge>
            )}
          </div>

          {items.length > 0 && (
            <div className="mt-4 space-y-3">
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label="Checklist completion"
                aria-valuenow={doneCount}
                aria-valuemin={0}
                aria-valuemax={items.length}
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-yes transition-transform duration-200 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
                  style={{ transform: `scaleX(${progressRatio})` }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter tasks">
                {(
                  [
                    ['all', 'All', items.length],
                    ['open', 'Open', openCount],
                    ['done', 'Done', doneCount],
                  ] as const
                ).map(([key, label, count]) => {
                  const active = filter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(key)}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${
                        active
                          ? 'border-foreground bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:border-foreground/20 hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <span>{label}</span>
                      <span className="tabular-nums opacity-80">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-4">
            {items.length === 0 ? (
              <DashboardEmptyState
                title="No tasks yet"
                description="Add your first prep task below to start keeping track."
                action={
                  <button
                    type="button"
                    onClick={() => addInputRef.current?.focus()}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Add first task
                  </button>
                }
              />
            ) : visibleEntries.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border bg-muted/40 px-4 py-5 text-sm text-muted-foreground">
                {filter === 'open' ? 'No open tasks left.' : 'No completed tasks yet.'}
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {visibleEntries.map(({ item, index }) => (
                  <li
                    key={index}
                    className="flex items-center gap-2 px-2 py-1.5 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/40 motion-reduce:transition-none"
                  >
                    <label className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted motion-reduce:transition-none">
                      <input
                        type="checkbox"
                        checked={item.done}
                        aria-label={`Mark "${item.title || `task ${index + 1}`}" as ${item.done ? 'not done' : 'done'}`}
                        onChange={(event) =>
                          updateItems(
                            items.map((entry, idx) =>
                              idx === index ? { ...entry, done: event.target.checked } : entry,
                            ),
                          )
                        }
                        className="h-4 w-4 rounded border-input accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      />
                    </label>
                    <input
                      type="text"
                      dir="auto"
                      value={item.title}
                      aria-label={`Task ${index + 1} title`}
                      placeholder="Task title"
                      onChange={(event) =>
                        updateItems(
                          items.map((entry, idx) =>
                            idx === index ? { ...entry, title: event.target.value } : entry,
                          ),
                        )
                      }
                      className={`h-11 min-w-0 flex-1 rounded-md bg-transparent px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                        item.done ? 'text-muted-foreground line-through' : 'text-foreground'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => updateItems(items.filter((_, idx) => idx !== index))}
                      aria-label={`Remove ${item.title || `task ${index + 1}`}`}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-blush/50 hover:text-destructive active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              addTask();
            }}
            className="mt-4 flex flex-col gap-2 sm:flex-row"
          >
            <label htmlFor="planner-new-task" className="sr-only">
              New task title
            </label>
            <input
              ref={addInputRef}
              id="planner-new-task"
              type="text"
              dir="auto"
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
              placeholder="Add a prep task (e.g. Confirm sound check)"
              className={INPUT_CLASS}
            />
            <button
              type="submit"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Add task
            </button>
          </form>
        </DashboardSurface>

        <DashboardSurface as="section" id="planner-details" aria-labelledby="planner-details-heading" className="p-5 sm:p-6">
          <div className="space-y-1">
            <h2 id="planner-details-heading" className="text-base font-semibold text-foreground">
              Coordinator &amp; notes
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Keep who is running the day and any rundown notes in one place.
            </p>
          </div>

          <label
            htmlFor="planner-enabled"
            className="mt-5 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm font-medium text-foreground transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/70 motion-reduce:transition-none"
          >
            <span>Enable event planner</span>
            <input
              id="planner-enabled"
              type="checkbox"
              checked={!!planner.enabled}
              onChange={(event) => updatePlanner((current) => ({ ...current, enabled: event.target.checked }))}
              className="h-5 w-5 shrink-0 rounded border-input accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </label>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="planner-event-name" className={LABEL_CLASS}>
                Event name
              </label>
              <input
                id="planner-event-name"
                type="text"
                dir="auto"
                className={INPUT_CLASS}
                placeholder="e.g. Budi & Sari Wedding"
                value={planner.eventName ?? ''}
                onChange={(event) => updatePlanner((current) => ({ ...current, eventName: event.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="planner-coordinator-name" className={LABEL_CLASS}>
                Coordinator name
              </label>
              <input
                id="planner-coordinator-name"
                type="text"
                dir="auto"
                autoComplete="name"
                className={INPUT_CLASS}
                placeholder="e.g. Dina (event coordinator)"
                value={planner.coordinatorName ?? ''}
                onChange={(event) => updatePlanner((current) => ({ ...current, coordinatorName: event.target.value }))}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="planner-coordinator-phone" className={LABEL_CLASS}>
                Coordinator phone
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="planner-coordinator-phone"
                  type="tel"
                  autoComplete="tel"
                  className={INPUT_CLASS}
                  placeholder="e.g. 0812 3456 7890"
                  value={planner.coordinatorPhone ?? ''}
                  onChange={(event) =>
                    updatePlanner((current) => ({ ...current, coordinatorPhone: event.target.value }))
                  }
                />
                {phoneTrimmed && (
                  <DashboardCopyButton
                    value={phoneTrimmed}
                    label="Copy phone"
                    copiedLabel="Copied"
                    ariaLabel="Copy coordinator phone number"
                    statusText="Coordinator phone copied."
                  />
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <label htmlFor="planner-notes" className={LABEL_CLASS}>
              Notes
            </label>
            <textarea
              id="planner-notes"
              dir="auto"
              rows={4}
              className="min-h-28 w-full rounded-lg border border-input bg-background px-3.5 py-3 text-sm leading-6 text-foreground transition-[border-color] duration-150 ease-[var(--ease-out-soft)] placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
              placeholder="Rundown times, vendor contacts, reminders..."
              value={planner.notes ?? ''}
              onChange={(event) => updatePlanner((current) => ({ ...current, notes: event.target.value }))}
            />
          </div>
        </DashboardSurface>

        {notice && <DashboardNotice tone={notice.tone}>{notice.text}</DashboardNotice>}

        <DashboardSurface className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
          <div role="status" className="text-sm text-muted-foreground">
            {notice?.tone === 'yes' ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-yes">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                {notice.text}
              </span>
            ) : dirty ? (
              <span className="font-medium text-foreground">You have unsaved changes.</span>
            ) : (
              <span>Save your changes when you are done.</span>
            )}
          </div>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform,opacity] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </DashboardSurface>
      </div>
    </section>
  );
}
