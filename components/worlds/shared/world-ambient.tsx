import { Ambient } from '@/components/ambient/ambient';
import type { AmbientLayout } from '@/components/ambient/types';
import { dnaOf } from '@/lib/catalog/dna';
import type { WorldId } from '@/lib/catalog/worlds';

/** A world's own living scene (lib/catalog/dna.ts → `ambient`), laid out for the field it fills. */
export function WorldAmbient({
  world,
  layout,
  variant,
  seed = 1,
  density = 1,
  className = '',
}: {
  world: WorldId;
  layout: AmbientLayout;
  variant?: string;
  seed?: number;
  density?: number;
  className?: string;
}) {
  const { ambient } = dnaOf(world);
  return <Ambient scene={ambient.scene} colors={ambient.colors} layout={layout} variant={variant} seed={seed} density={density} className={className} />;
}
