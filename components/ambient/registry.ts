import type { AmbientScene } from '@/lib/catalog/dna';
import type { PainterFactory } from './types';

/**
 * Every living scene, each its own chunk: a world page downloads only its own painter, and the homepage fetches each
 * one the first time its occasion is shown.
 */
export const PAINTERS: Record<AmbientScene, () => Promise<{ default: PainterFactory }>> = {
  bloom: () => import('./painters/bloom'),
  party: () => import('./painters/party'),
  grove: () => import('./painters/grove'),
  ribbons: () => import('./painters/ribbons'),
  lanterns: () => import('./painters/lanterns'),
  planes: () => import('./painters/planes'),
};
