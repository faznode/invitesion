'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error('Dashboard error'); }, []);
  return <div className="flex min-h-[70vh] items-center justify-center p-6"><div className="max-w-md rounded-xl border bg-white p-8 text-center shadow-sm"><h2 className="text-lg font-semibold">The console ran into a problem</h2><p className="mt-2 text-sm text-muted-foreground">The data could not be loaded. Try again without leaving the admin console.</p><Button className="mt-6 bg-brand-600" onClick={() => reset()}>Try again</Button></div></div>;
}
