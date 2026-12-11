/**
 * AR-89 (D-156): the RSVP rules hold per-event answers in a map without a prototype, so an event id such as `__proto__`
 * is an entry of its own. `assert.deepEqual` in strict mode compares prototypes too, so such a map never equals an
 * object literal that holds the same entries. `plain` rebuilds every prototype-less object as a plain one, entry for
 * entry (own keys only, a key named `__proto__` included, an `undefined` value kept), and leaves every other value as it
 * is. A comparison through it says whether the entries are the same, which is what the stored JSON holds.
 */
export function plain<T>(value: T): T {
  if (Array.isArray(value)) return value.map(plain) as T;
  if (!value || typeof value !== 'object') return value;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype) return value;
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, plain(entry)])) as T;
}
