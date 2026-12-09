'use client';

import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';

/** How a scene wants its canvas set up. Read by the canvas host before the scene mounts. */
export type SceneConfig = {
  camera: { position: [number, number, number]; fov?: number; zoom?: number; near?: number; far?: number };
  orthographic?: boolean;
  /** No tone mapping, so brand colours and drawn textures render as authored. Metals and glossy latex want it off. */
  flat?: boolean;
  maxDpr?: number;
};

/** Frame time, capped so a tab returning from the background does not fling everything at once. */
export const step = (delta: number) => Math.min(delta, 1 / 30);

/** Frame-rate independent easing toward a target (exponential decay). */
export const damp = THREE.MathUtils.damp;

export function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const r = Math.min(radius, width / 2, height / 2);
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - r);
  shape.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + height);
  shape.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/**
 * A card with real thickness. Its two faces carry a 0–1 UV square for a drawn texture (material 0); the bevelled edge
 * takes material 1. Centred on the origin, facing +z.
 */
export function cardGeometry(width: number, height: number, radius: number, depth: number): THREE.ExtrudeGeometry {
  const bevel = Math.min(depth * 0.4, radius * 0.3);
  const geometry = new THREE.ExtrudeGeometry(roundedRectShape(width, height, radius), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -depth / 2);
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const caps = geometry.groups[0];
  // The caps' UVs are the shape's own x/y; map them onto the unit square the face texture is drawn in.
  for (let i = caps.start; i < caps.start + caps.count; i++) {
    uv.setXY(i, (uv.getX(i) + width / 2) / width, (uv.getY(i) + height / 2) / height);
  }
  uv.needsUpdate = true;
  return geometry;
}

/** A soft round blot (a contact shadow, a bulb's halo) as a texture; lighting in a scene, not a page gradient. */
export function softDotTexture(size = 128, rgb = '0,0,0', alpha = 0.55): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const fall = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fall.addColorStop(0, `rgba(${rgb},${alpha})`);
  fall.addColorStop(0.45, `rgba(${rgb},${alpha * 0.45})`);
  fall.addColorStop(1, `rgba(${rgb},0)`);
  context.fillStyle = fall;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Deterministic pseudo-random numbers, so a scene looks the same on every visit and in every screenshot. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Moves a perspective camera back until a `width` × `height` box at the origin fits the canvas, whatever its aspect.
 * Lets one scene sit in a tall phone slot and a wide desktop column without cropping its object.
 */
export function FitCamera({ width, height, min = 0 }: { width: number; height: number; min?: number }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    camera.position.z = Math.max(height / 2 / tan, width / 2 / (tan * aspect), min);
    camera.updateProjectionMatrix();
  }, [camera, size, width, height, min]);
  return null;
}

/**
 * A studio made of light panels, rendered once into an environment map. Gives metal and gloss something to reflect
 * without fetching an HDR file (the CSP allows no third-party connections, and a file would cost more than this).
 */
export function SoftStudio({ warm = '#fff1d6', cool = '#ffffff', intensity = 1 }: { warm?: string; cool?: string; intensity?: number }) {
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer form="rect" intensity={2.6 * intensity} color={cool} position={[0, 5, 2]} scale={[10, 3, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.8 * intensity} color={warm} position={[-6, 1, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.2 * intensity} color={cool} position={[6, 0, 1]} scale={[3, 7, 1]} target={[0, 0, 0]} />
      <Lightformer form="ring" intensity={1.4 * intensity} color={warm} position={[2, 2, 7]} scale={1.6} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={0.5 * intensity} color={cool} position={[0, -5, 0]} scale={[10, 10, 1]} target={[0, 0, 0]} />
    </Environment>
  );
}
