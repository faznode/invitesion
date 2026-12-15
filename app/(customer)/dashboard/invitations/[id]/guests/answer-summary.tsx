import type { AnswerLine, QuestionSummary } from '@/lib/invitation/answer-summary';
import type { EventRsvpSummary } from '@/lib/invitation/rsvp-events';

/**
 * E-036 / D-036: what guests answered, for the host. Host and guest text (labels, options, typed answers) may be long,
 * hostile or right-to-left, so every such string wraps anywhere and resolves its own direction. Bars are decorative; the
 * counts beside them carry the information.
 */

const HOST_TEXT = '[overflow-wrap:anywhere]';
const TYPE_LABEL: Record<QuestionSummary['type'], string> = {
  text: 'Short text',
  textarea: 'Long text',
  select: 'Choice (dropdown)',
  radio: 'Single choice',
  multiselect: 'Multiple choice',
  checkbox: 'Checkbox',
  number: 'Number',
};

function share(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

function EventTable({ events }: { events: EventRsvpSummary[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <caption className="sr-only">Attendance by event</caption>
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="py-2.5 pr-4 font-medium">
              Event
            </th>
            <th scope="col" className="py-2.5 pr-4 text-right font-medium">
              Confirmed
            </th>
            <th scope="col" className="py-2.5 pr-4 text-right font-medium">
              Maybe
            </th>
            <th scope="col" className="py-2.5 pr-4 text-right font-medium">
              Declined
            </th>
            <th scope="col" className="py-2.5 text-right font-medium">
              No answer yet
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {events.map((event) => (
            <tr key={event.id} className="transition-colors duration-150 hover:bg-muted/25 motion-reduce:transition-none">
              <th scope="row" dir="auto" className={`py-3 pr-4 font-semibold text-foreground ${HOST_TEXT}`}>
                {event.title}
                {event.inviteOnly && (
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                    For {event.invited} invited guests only
                  </span>
                )}
              </th>
              <td className="py-3 pr-4 text-right tabular-nums text-foreground">
                {event.counts.CONFIRMED} <span className="text-xs text-muted-foreground">({event.seats} people)</span>
              </td>
              <td className="py-3 pr-4 text-right tabular-nums text-foreground">{event.counts.MAYBE}</td>
              <td className="py-3 pr-4 text-right tabular-nums text-foreground">{event.counts.DECLINED}</td>
              <td className="py-3 text-right tabular-nums text-muted-foreground">{event.counts.PENDING}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QuestionRow({ question }: { question: QuestionSummary }) {
  return (
    <li className="flex flex-col gap-3 py-4">
      <div className="flex flex-col gap-1">
        <h4 dir="auto" className={`text-sm font-semibold text-foreground ${HOST_TEXT}`}>
          {question.label}
        </h4>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{TYPE_LABEL[question.type]}</span>
          <span className="tabular-nums">Answered: {question.answered}</span>
          <span className="tabular-nums">Not answered: {question.unanswered}</span>
        </div>
        {question.orphaned && (
          <p className="text-xs leading-5 text-maybe">
            Not asked of guests: its condition refers to a question that was deleted. Answers already given are still shown.
          </p>
        )}
      </div>
      {question.options.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {question.options.map((option) => (
            <li key={option.option} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span dir="auto" className={`text-foreground ${HOST_TEXT}`}>
                  {option.option}
                  {option.retired && <span className="text-xs text-muted-foreground"> (retired option)</span>}
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {option.count} ({share(option.count, question.answered)}%)
                </span>
              </div>
              <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-1.5 rounded-full bg-primary" style={{ width: `${share(option.count, question.answered)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {question.numbers && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-foreground">
          <div className="flex items-baseline gap-1.5">
            <dt className="text-xs text-muted-foreground">Total</dt>
            <dd className="font-semibold">{question.numbers.total}</dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt className="text-xs text-muted-foreground">Lowest</dt>
            <dd className="font-semibold">{question.numbers.min}</dd>
          </div>
          <div className="flex items-baseline gap-1.5">
            <dt className="text-xs text-muted-foreground">Highest</dt>
            <dd className="font-semibold">{question.numbers.max}</dd>
          </div>
        </dl>
      )}
      {(question.type === 'text' || question.type === 'textarea') && question.answered > 0 && (
        <p className="text-xs text-muted-foreground">Text answers are shown per guest in the guest list.</p>
      )}
    </li>
  );
}

/** The summary card: per-event attendance (when collected), then one row per question. Nothing when neither exists. */
export function AnswerOverview({ questions, events }: { questions: QuestionSummary[]; events: EventRsvpSummary[] }) {
  if (!questions.length && !events.length) return null;
  return (
    <section aria-labelledby="answer-overview" className="rounded-xl border border-border bg-card p-5">
      <h2 id="answer-overview" className="text-base font-semibold text-foreground">
        Answer summary
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        Counted from stored replies only. Guests who have not replied yet are not counted.
      </p>
      {events.length > 0 && (
        <div className="mt-5 flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-foreground">Attendance by event</h3>
          <EventTable events={events} />
        </div>
      )}
      {questions.length > 0 && (
        <div className="mt-5 flex flex-col">
          <h3 className="text-sm font-semibold text-foreground">Additional questions</h3>
          <ul className="divide-y divide-border">
            {questions.map((question) => (
              <QuestionRow key={question.id} question={question} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** One guest's stored answers in the operational list, folded so a long list stays scannable. */
export function GuestAnswers({ lines }: { lines: AnswerLine[] }) {
  if (!lines.length) return null;
  return (
    <details className="mt-3 rounded-lg border border-border bg-muted/45 px-3.5 py-1">
      <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        Answers of this guest ({lines.length})
      </summary>
      <dl className="flex flex-col gap-2.5 pb-3 pt-1 text-sm">
        {lines.map((line) => (
          <div key={line.key} className="flex flex-col gap-0.5">
            <dt dir="auto" className={`text-xs font-medium text-muted-foreground ${HOST_TEXT}`}>
              {line.label}
            </dt>
            <dd dir="auto" className={`whitespace-pre-line text-foreground ${HOST_TEXT}`}>
              {line.value}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
