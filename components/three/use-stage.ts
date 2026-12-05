'use client';

import { createContext, useContext, useEffect, useState } from 'react';

/** What a scene needs to know about its stage: hold still (reduced motion), and whether anyone can see it. */
export type StageState = { reduced: boolean; active: boolean };

export const StageContext = createContext<StageState>({ reduced: false, active: true });

export function useStage(): StageState {
  return useContext(StageContext);
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduced;
}

/**
 * Whether this device should get a 3D scene at all: WebGL must exist, and a visitor who asked to save data gets the
 * still poster instead of three.js and its textures.
 */
export function canRender3d(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
