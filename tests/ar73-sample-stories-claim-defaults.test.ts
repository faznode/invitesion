// AR-73: a sample story on the homepage describes only what the product does by default.
//
// Found on 2026-12-10 by reading the homepage's stories against the flags, as AR-71 and AR-72 were found: the first
// sample said "I sent her the guest list link", and the only way to give someone else the guest list is to invite a
// co-host, which is team access, a limited trial by default. The section says the stories are samples, and a sample
// still tells a visitor what the product does. A story is on no claims list, so this file holds it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { claimStatus } from '../lib/marketing/capabilities';
import { TESTIMONIALS, TESTIMONIALS_ARE_PLACEHOLDERS } from '../lib/marketing/testimonials';

const SHARES_THE_GUEST_LIST = /guest list link|co-?hosts?\b|sent (?:her|him|them) the (?:guest )?list|shared? (?:the|my|our) guest list/i;

test('AR-73: while team access is a limited trial, no sample story describes sharing the guest list', () => {
  assert.equal(claimStatus(['teamAccess'], {}), 'conditional', 'team access is a limited trial by default');
  assert.equal(TESTIMONIALS_ARE_PLACEHOLDERS, true, 'when real stories replace the samples, this file is reviewed with them');
  assert.equal(TESTIMONIALS.length, 3);
  for (const story of TESTIMONIALS) {
    assert.doesNotMatch(story.quote, SHARES_THE_GUEST_LIST, `${story.id} describes sharing the guest list`);
  }
  assert.match(TESTIMONIALS[0].quote, /I showed her the guest list on my phone/, 'the host reads her own guest list, which is on by default');
});
