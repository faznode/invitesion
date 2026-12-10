/**
 * The application's root not-found boundary, kept plain on purpose (step A.7 (a); owner's yes to Q-O19, 2026-12-10).
 *
 * Next.js ships this file's styles, scripts and markup with every route, a guest's invitation page included, so it
 * imports nothing at all: not the public site, and not the framework's link component either, whose script would
 * travel with every invitation page for a link a guest never sees (fortieth session, D-129). The way home is a plain
 * anchor. The site's designed screen is `components/site/not-found-screen.tsx`, and the public segments name it as
 * their own boundary. This page is what a wrong invitation link answers with.
 */
const copy = {
  title: 'This page is not here.',
  lead: 'The link may have a typo, or the page is no longer available.',
  home: 'Go to the homepage',
} as const;

export default async function NotFound() {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="text-balance text-2xl font-semibold text-foreground">{copy.title}</h1>
      <p className="text-pretty leading-relaxed text-muted-foreground">{copy.lead}</p>
      <a href="/" className="font-medium text-foreground underline underline-offset-4">
        {copy.home}
      </a>
    </main>
  );
}
