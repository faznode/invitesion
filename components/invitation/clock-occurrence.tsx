import { useId } from 'react';

export function ClockOccurrence({ label, choices, later, onChange }: {
  label: string;
  choices: string[];
  later: boolean;
  onChange: (later: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label} occurs twice. Which time do you mean?
      </label>
      <select id={id} value={later ? 'later' : 'earlier'} onChange={(event) => onChange(event.target.value === 'later')}
        className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-ring">
        <option value="earlier">First (UTC{choices[0].slice(-6)})</option>
        <option value="later">Second (UTC{choices[1].slice(-6)})</option>
      </select>
    </div>
  );
}
