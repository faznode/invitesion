'use client';

import { Canvas } from '@react-three/fiber';
import { useEffect, useState, type ComponentType } from 'react';
import * as THREE from 'three';
import type { SceneConfig } from './kit';
import { SCENES, type SceneName, type SceneProps } from './scenes/registry';
import { StageContext } from './use-stage';

type Loaded = { Scene: ComponentType<Record<string, unknown>>; config: SceneConfig };

export type CanvasHostProps<N extends SceneName = SceneName> = {
  scene: N;
  props?: SceneProps[N];
  reduced: boolean;
  active: boolean;
  onReady: () => void;
  onFail: () => void;
};

/**
 * The only module that imports three.js and React Three Fiber's renderer. The stage loads it on demand, so pages
 * without a scene, and visitors who never scroll to one, never download either.
 */
export default function CanvasHost({ scene, props, reduced, active, onReady, onFail }: CanvasHostProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let alive = true;
    SCENES[scene]()
      .then((module) => {
        if (alive) setLoaded({ Scene: module.default as ComponentType<Record<string, unknown>>, config: module.config });
      })
      .catch(onFail);
    return () => {
      alive = false;
    };
  }, [scene, onFail]);

  if (!loaded) return null;
  const { Scene, config } = loaded;

  return (
    <Canvas
      dpr={[1, config.maxDpr ?? 1.75]}
      // Hidden or off screen: no frames at all. Reduced motion: a still picture, redrawn only when something changes.
      frameloop={reduced ? 'demand' : active ? 'always' : 'never'}
      flat={config.flat}
      orthographic={config.orthographic}
      camera={config.camera}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color(0x000000), 0);
        gl.domElement.addEventListener('webglcontextlost', onFail, { once: true });
        gl.domElement.setAttribute('aria-hidden', 'true');
        // Two frames: the first compiles the shaders, the second is what the visitor sees fading in.
        requestAnimationFrame(() => requestAnimationFrame(onReady));
      }}
    >
      <StageContext.Provider value={{ reduced, active }}>
        <Scene {...(props as Record<string, unknown>)} />
      </StageContext.Provider>
    </Canvas>
  );
}
