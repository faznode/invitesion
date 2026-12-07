/**
 * Runs once when a server instance starts. Everything it does needs Node.js, so the work is in
 * `instrumentation-node.ts`, loaded on that runtime only. This file is also compiled for the Edge runtime and must hold
 * no Node.js API: the build warns about one, and job `app` fails on a build warning.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { registerNode } = await import('./instrumentation-node');
    await registerNode();
  }
}
