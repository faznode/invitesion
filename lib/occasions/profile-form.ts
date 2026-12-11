import { resolveEventType, type CoreEventType } from '../invitation/template-event-types';
import { activeProfileFor } from './profiles';
import { OCCASIONS, type NicheProfileId } from './registry';

type Env = Record<string, string | undefined>;

// A storage form identifies the names the publish rule checks. Family arrivals use the ceremony
// storage, but never its category picker. Community invitations get the programme and the lineup.
const forms: Record<NicheProfileId, CoreEventType> = {
  couple: 'wedding', celebrant: 'birthday', 'family-arrival': 'tasyakuran',
  organisation: 'corporate', community: 'corporate',
};

export function creationEventType(category: string, env: Env = process.env): CoreEventType | null {
  const profile = activeProfileFor(category, env);
  return profile ? forms[profile.id] : resolveEventType(category);
}

export function profileFormFor(category: string | undefined, env: Env = process.env) {
  if (!category) return null;
  const profile = activeProfileFor(category, env);
  const occasion = OCCASIONS.find((entry) => entry.id === category);
  if (!profile || !occasion) return null;
  const fields = profile.fields.filter((field) => !field.occasions || field.occasions.includes(occasion.id));
  const label = (id: string) => {
    const field = fields.find((entry) => entry.id === id);
    if (!field) throw new Error(`Missing ${profile.id} field: ${id}`);
    return field.label;
  };
  const names = {
    couple: ['first-partner-name', 'second-partner-name'],
    celebrant: ['person-name', null],
    'family-arrival': ['parents-names', 'announcement'],
    organisation: ['event-name', 'organiser-name'],
    community: ['event-name', 'group-name'],
  } as const;
  const [first, second] = names[profile.id];
  const fact = fields.find((entry) => ['years-together', 'school-and-class', 'years-of-service'].includes(entry.id));
  return {
    id: profile.id,
    category: occasion.id,
    title: occasion.label,
    eventType: forms[profile.id],
    fields: {
      first: label(first),
      second: second ? label(second) : null,
      secondRequired: profile.id === 'couple',
      ...(fact ? { fact: fact.label } : {}),
    },
  };
}

export type ProfileForm = NonNullable<ReturnType<typeof profileFormFor>>;
