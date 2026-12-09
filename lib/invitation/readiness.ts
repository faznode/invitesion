import { publishBlockers } from './publish-rules';

/**
 * B.14: whether an invitation's details are filled in, for the dashboard's readiness strip.
 *
 * One rule with publishing: the details are ready exactly when `publishBlockers` names nothing, which is what the
 * invitations page shows beside its publish control. A draft as creation stores it has no name and no schedule, so it
 * starts not ready; a stored config a reader would drop part of is not ready either, because the editor has to save it
 * again first. Pure: reads the stored config through the lenient read (`normalizeStoredConfig`) and touches nothing.
 */
export function detailsReady(eventType: string, storedConfig: unknown): boolean {
  return publishBlockers(eventType, storedConfig).length === 0;
}
