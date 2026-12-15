'use client';

import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import {
  addOption,
  addQuestion,
  canMove,
  conditionValuesOf,
  isChoiceType,
  moveQuestion,
  OFFERED_TYPES,
  QUESTION_LIMITS,
  QUESTION_TYPE_LABELS,
  questionName,
  removeOption,
  removeQuestion,
  renameOption,
  setCondition,
  setType,
  sourceCandidates,
  updateQuestion,
  validateQuestions,
  type AuthoringResult,
  type QuestionIssue,
  type QuestionType,
} from '@/lib/invitation/question-authoring';
import type { CustomQuestion } from '@/lib/invitation/rsvp-questions';
import { cn } from '@/lib/utils';

const input =
  'mt-1.5 h-11 w-full rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 aria-[invalid=true]:border-destructive';
const iconButton =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40';

type Props = {
  questions: CustomQuestion[];
  onChange: (next: CustomQuestion[]) => void;
  /** After a save attempt: show what still blocks saving next to each field. */
  showIssues: boolean;
};

/**
 * The host's custom questions (E-031): wording, answer type, "required for guests who attend", choices, a condition on an
 * earlier choice question, order and removal. Every edit goes through `question-authoring.ts`, which keeps conditions
 * valid and reports what an edit changed elsewhere; the guest page shows every question with its condition in words.
 */
export function QuestionEditor({ questions, onChange, showIssues }: Props) {
  const [notes, setNotes] = useState<string[]>([]);
  const baseId = useId();
  const issues = showIssues ? validateQuestions(questions) : [];
  const apply = (result: AuthoringResult) => {
    setNotes(result.notes);
    onChange(result.questions);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h4 className="text-sm font-bold text-foreground">Questions for guests</h4>
        <p className="text-xs leading-5 text-muted-foreground">
          Shown in the RSVP form, in order from the top. A conditional question stays visible with a note of its condition; its answer is
          stored only when the condition is met. &quot;Required&quot; applies to guests who answer that they will attend.
        </p>
      </div>

      {questions.length === 0 && <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">No questions yet.</p>}

      <ol className="flex flex-col gap-3">
        {questions.map((question, index) => (
          <li key={question.id}>
            <QuestionCard
              baseId={`${baseId}-${question.id}`}
              index={index}
              question={question}
              questions={questions}
              issues={issues.filter((issue) => issue.index === index)}
              apply={apply}
            />
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => apply(addQuestion(questions))}
          disabled={questions.length >= QUESTION_LIMITS.questions}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border px-4 text-sm font-bold text-foreground hover:bg-muted disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add a question
        </button>
        <span className="text-xs text-muted-foreground">
          {questions.length} of {QUESTION_LIMITS.questions} questions
        </span>
      </div>

      <div aria-live="polite" className="flex flex-col gap-1">
        {notes.map((note) => (
          <p key={note} className="rounded-lg border border-maybe/30 bg-butter/45 px-3 py-2 text-xs leading-5 text-foreground">
            {note}
          </p>
        ))}
      </div>
    </div>
  );
}

function IssueText({ id, issue }: { id: string; issue?: QuestionIssue }) {
  if (!issue) return null;
  return (
    <span id={id} className="mt-1 block text-xs font-semibold text-destructive">
      {issue.message}
    </span>
  );
}

function QuestionCard({
  baseId,
  index,
  question,
  questions,
  issues,
  apply,
}: {
  baseId: string;
  index: number;
  question: CustomQuestion;
  questions: CustomQuestion[];
  issues: QuestionIssue[];
  apply: (result: AuthoringResult) => void;
}) {
  const number = index + 1;
  const issueOf = (field: QuestionIssue['field']) => issues.find((issue) => issue.field === field);
  const labelIssue = issueOf('label');
  const optionsIssue = issueOf('options');
  const conditionIssue = issueOf('conditional');
  const candidates = sourceCandidates(questions, index);
  const source = candidates.find((candidate) => candidate.id === question.conditional?.questionId);
  const values = conditionValuesOf(question);
  const types: QuestionType[] = question.type === 'multiselect' ? [...OFFERED_TYPES, 'multiselect'] : [...OFFERED_TYPES];

  return (
    <div role="group" aria-labelledby={`${baseId}-title`} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p id={`${baseId}-title`} className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Question {number}
        </p>
        <div className="flex items-center gap-1.5">
          <button type="button" className={iconButton} aria-label={`Move question ${number} up`} disabled={!canMove(questions, index, -1)} onClick={() => apply(moveQuestion(questions, index, -1))}>
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className={iconButton} aria-label={`Move question ${number} down`} disabled={!canMove(questions, index, 1)} onClick={() => apply(moveQuestion(questions, index, 1))}>
            <ArrowDown className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className={iconButton} aria-label={`Delete question ${number}`} onClick={() => apply(removeQuestion(questions, index))}>
            <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
          </button>
        </div>
      </div>

      <label className="block">
        <span className="text-xs font-semibold text-foreground">Question</span>
        <input
          className={input}
          value={question.label}
          maxLength={QUESTION_LIMITS.label}
          dir="auto"
          placeholder="For example: Menu choice"
          aria-invalid={labelIssue ? true : undefined}
          aria-describedby={labelIssue ? `${baseId}-label-issue` : undefined}
          onChange={(event) => apply(updateQuestion(questions, index, { label: event.target.value }))}
        />
        <IssueText id={`${baseId}-label-issue`} issue={labelIssue} />
      </label>

      <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
        <label className="block">
          <span className="text-xs font-semibold text-foreground">Answer type</span>
          <select className={input} value={question.type} onChange={(event) => apply(setType(questions, index, event.target.value as QuestionType))}>
            {types.map((type) => (
              <option key={type} value={type}>
                {QUESTION_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 text-sm font-semibold text-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 accent-brand-600"
            checked={question.required}
            onChange={(event) => apply(updateQuestion(questions, index, { required: event.target.checked }))}
          />
          Required for guests who attend
        </label>
      </div>

      {isChoiceType(question.type) && (
        <fieldset className="flex flex-col gap-2" aria-describedby={optionsIssue ? `${baseId}-options-issue` : undefined}>
          <legend className="mb-1 text-xs font-semibold text-foreground">Answer options</legend>
          {(question.options ?? []).map((option, optionIndex) => (
            <div key={optionIndex} className="flex items-center gap-2">
              <input
                className={cn(input, 'mt-0')}
                value={option}
                maxLength={QUESTION_LIMITS.option}
                dir="auto"
                aria-label={`Option ${optionIndex + 1} of question ${number}`}
                aria-invalid={optionsIssue && !option.trim() ? true : undefined}
                onChange={(event) => apply(renameOption(questions, index, optionIndex, event.target.value))}
              />
              <button
                type="button"
                className={iconButton}
                aria-label={`Delete option ${optionIndex + 1} of question ${number}`}
                disabled={(question.options ?? []).length <= 1}
                onClick={() => apply(removeOption(questions, index, optionIndex))}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => apply(addOption(questions, index))}
            className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-bold text-foreground hover:bg-muted"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add an option
          </button>
          <IssueText id={`${baseId}-options-issue`} issue={optionsIssue} />
        </fieldset>
      )}

      {index > 0 && (candidates.length > 0 || question.conditional) && (
        <div className="flex flex-col gap-2 rounded-lg bg-muted p-3">
          <label className="block">
            <span className="text-xs font-semibold text-foreground">Asked of</span>
            <select
              className={input}
              value={question.conditional?.questionId ?? ''}
              aria-invalid={conditionIssue ? true : undefined}
              aria-describedby={conditionIssue ? `${baseId}-condition-issue` : undefined}
              onChange={(event) => apply(setCondition(questions, index, event.target.value || null))}
            >
              <option value="">All guests</option>
              {candidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  Guests who answered {questionName(candidate)}
                </option>
              ))}
              {question.conditional && !source && <option value={question.conditional.questionId}>The earlier condition no longer applies, choose again</option>}
            </select>
          </label>
          {source && (
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1 text-xs font-semibold text-foreground">The answers that make this question count</legend>
              {(source.options ?? [])
                .filter((option) => option.trim())
                .map((option) => (
                  <label key={option} className="flex min-h-11 items-center gap-3 rounded-lg border border-border bg-card px-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-brand-600"
                      checked={values.includes(option)}
                      onChange={(event) =>
                        apply(setCondition(questions, index, source.id, event.target.checked ? [...values, option] : values.filter((value) => value !== option)))
                      }
                    />
                    <span dir="auto">{option}</span>
                  </label>
                ))}
            </fieldset>
          )}
          <IssueText id={`${baseId}-condition-issue`} issue={conditionIssue} />
        </div>
      )}
    </div>
  );
}
