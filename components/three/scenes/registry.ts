import type { ComponentType } from 'react';
import type { SceneConfig } from '../kit';
import type { BalloonsProps } from './balloons';
import type { OccasionFanProps } from './occasion-fan';
import type { SeatsProps } from './seats';
import type { StampProps } from './stamp';

/**
 * Every 3D scene on the site, one per page that shows one, each loaded as its own chunk the first time its stage comes
 * near the viewport. A scene belongs to exactly one page (the homepage's occasion fan, each world's own object), so no
 * two pages greet a visitor with the same thing.
 */
export type SceneProps = {
  fan: OccasionFanProps;
  rings: Record<string, never>;
  balloons: BalloonsProps;
  mobile: Record<string, never>;
  seats: SeatsProps;
  festoon: Record<string, never>;
  stamp: StampProps;
};

export type SceneName = keyof SceneProps;

type SceneModule<P> = { default: ComponentType<P>; config: SceneConfig };

export const SCENES: { [K in SceneName]: () => Promise<SceneModule<SceneProps[K]>> } = {
  fan: () => import('./occasion-fan'),
  rings: () => import('./rings'),
  balloons: () => import('./balloons'),
  mobile: () => import('./mobile'),
  seats: () => import('./seats'),
  festoon: () => import('./festoon'),
  stamp: () => import('./stamp'),
};
