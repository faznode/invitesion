'use server';

import { reviewChoices } from './review-library';

export async function checkReviewChoices(operation: 'export' | 'import' | 'upgrade', input: unknown) {
  if (process.env.NODE_ENV !== 'development') return null;
  return reviewChoices(operation, input);
}
