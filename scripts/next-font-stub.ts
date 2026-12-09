/**
 * BA-005 (build step A.3): `next/font/*` is resolved by the Next.js compiler. Outside a build its exports are not
 * callable, so a database check that loads a real page (`scripts/verify-*.ts`) died at import time as soon as that page
 * reached a component with a font face (`components/brand/wordmark.tsx`).
 *
 * Every named face (`Manrope`, …) and the default export of `next/font/local` resolve to an inert face. The catch-all
 * lives on the prototype because the CommonJS interop copies own properties onto an object that shares the module's
 * prototype; a face added to the product later needs no change here.
 */
const inertFace = () => ({ className: '', variable: '', style: { fontFamily: 'sans-serif' } });

const FACE_EXPORT = /^(default|[A-Z][A-Za-z0-9_]*)$/;

export const nextFontStub: unknown = Object.create(
  new Proxy(
    {},
    { get: (_target, name) => (typeof name === 'string' && FACE_EXPORT.test(name) ? inertFace : undefined) },
  ),
  { __esModule: { value: true } },
);

/** The module requests a page-loading script must answer itself. */
export const NEXT_FONT_REQUESTS = ['next/font/google', 'next/font/local'] as const;
