'use client';

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" style={{ colorScheme: 'light dark' }}>
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'system-ui, sans-serif', lineHeight: 1.5, textAlign: 'center' }}>
        <title>Something went wrong · Invitesion</title>
        <main>
          <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Something went wrong</h1>
          <p style={{ margin: '0 0 20px' }}>The page failed to load. Please try again.</p>
          <button type="button" onClick={() => retry()} style={{ font: 'inherit', padding: '8px 16px', cursor: 'pointer' }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
