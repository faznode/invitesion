import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { reviewDerivative } from '../review-library';

export async function GET(_request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const file = reviewDerivative((await params).asset);
  if (!file) return new Response(null, { status: 404 });
  const bytes = await readFile(join(process.cwd(), 'tools/template-harness/fixtures/royal-garden/preview', file.name)).catch(() => null);
  if (!bytes || createHash('sha256').update(bytes).digest('hex') !== file.sha256) {
    return new Response(null, { status: 404 });
  }
  return new Response(new Uint8Array(bytes), { headers: {
    'Content-Type': file.type, 'Content-Length': String(bytes.length), 'Cache-Control': 'private, max-age=60',
    'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex',
  } });
}
