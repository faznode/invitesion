'use client';

import { Sparkles } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WORLD_DNA } from '@/lib/catalog/dna';
import { damp, FitCamera, SoftStudio, step, type SceneConfig } from '../kit';
import { useStage } from '../use-stage';

export const config: SceneConfig = { camera: { position: [0, 0, 6], fov: 30 } };

const [GOLD, ROSE, PEARL] = WORLD_DNA.weddings.palette.objects;
const R = 0.74;
const TUBE = 0.088;

/**
 * The wedding world's object: two bands, linked the way two lives are, turning slowly in soft light. Drag sideways
 * to turn them yourself; they ease back to their own pace when you let go.
 */
export default function Rings() {
  const { reduced } = useStage();
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const group = useRef<THREE.Group>(null);
  const spin = useRef({ velocity: 0.3, dragging: false, x: 0, angle: 0.55 });

  const band = useMemo(() => new THREE.TorusGeometry(R, TUBE, 48, 200), []);
  const gold = useMemo(() => new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.15 }), []);
  const rose = useMemo(() => new THREE.MeshPhysicalMaterial({ color: ROSE, metalness: 1, roughness: 0.19, clearcoat: 0.5, clearcoatRoughness: 0.15 }), []);
  const stone = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.2, roughness: 0.02, clearcoat: 1, envMapIntensity: 2.8, flatShading: true }),
    [],
  );
  const crown = useMemo(() => new THREE.CylinderGeometry(0.085, 0.13, 0.055, 8, 1), []);
  const pavilion = useMemo(() => new THREE.ConeGeometry(0.13, 0.15, 8, 1), []);
  const collet = useMemo(() => new THREE.CylinderGeometry(0.07, 0.09, 0.08, 20), []);

  useEffect(() => {
    const element = gl.domElement;
    element.style.cursor = 'grab';
    const down = (event: PointerEvent) => {
      spin.current.dragging = true;
      spin.current.x = event.clientX;
      element.style.cursor = 'grabbing';
      element.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      const state = spin.current;
      if (!state.dragging) return;
      const dx = event.clientX - state.x;
      state.x = event.clientX;
      state.angle += dx * 0.012;
      state.velocity = THREE.MathUtils.clamp(dx * 0.6, -6, 6);
      invalidate();
    };
    const up = (event: PointerEvent) => {
      spin.current.dragging = false;
      element.style.cursor = 'grab';
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
    };
  }, [gl, invalidate]);

  useFrame((state, delta) => {
    const rings = group.current;
    if (!rings) return;
    const dt = step(delta);
    const motion = spin.current;
    if (!reduced && !motion.dragging) {
      motion.velocity = damp(motion.velocity, 0.3, 1.1, dt);
      motion.angle += motion.velocity * dt;
    }
    rings.rotation.y = motion.angle;
    if (reduced) return;
    rings.rotation.x = damp(rings.rotation.x, 0.3 - state.pointer.y * 0.12, 2.4, dt);
    rings.rotation.z = damp(rings.rotation.z, -0.2 + state.pointer.x * 0.08, 2.4, dt);
    rings.position.y = Math.sin(state.clock.elapsedTime * 0.75) * 0.05;
  });

  return (
    <>
      <FitCamera width={3.3} height={2.8} />
      <SoftStudio warm="#ffe3bd" />
      <directionalLight position={[2, 3, 4]} intensity={0.7} />
      <group ref={group} rotation={[0.3, 0.55, -0.2]}>
        <mesh geometry={band} material={gold} position={[-R / 2, 0, 0]} />
        {/* The second band stands at right angles through the first: each passes through the other's centre. */}
        <group position={[R / 2, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={band} material={rose} />
          <group position={[0, R + TUBE * 0.6, 0]}>
            <mesh geometry={collet} material={rose} position={[0, 0.03, 0]} />
            <mesh geometry={crown} material={stone} position={[0, 0.115, 0]} />
            <mesh geometry={pavilion} material={stone} position={[0, 0.0125, 0]} rotation={[Math.PI, 0, 0]} />
          </group>
        </group>
      </group>
      {reduced ? null : <Sparkles count={28} scale={[3.2, 2.4, 1.6]} size={2.4} speed={0.3} opacity={0.9} color={PEARL} noise={0.6} />}
    </>
  );
}
