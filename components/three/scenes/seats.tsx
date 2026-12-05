'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WORLD_DNA } from '@/lib/catalog/dna';
import { seeded, step, type SceneConfig } from '../kit';
import { useStage } from '../use-stage';

export type SeatsProps = { filled: number };

export const config: SceneConfig = { camera: { position: [7, 7.5, 9], zoom: 70, near: 0.1, far: 100 }, orthographic: true, flat: true };

const [ACCENT, EMPTY, INK] = WORLD_DNA['business-organizations'].palette.objects;
/** Seats per row, front to back: 112 in all, the capacity the business hero's counter shows. */
const ROWS = [12, 14, 16, 16, 18, 18, 18] as const;
const CENTRE = new THREE.Vector3(0, 0, -2.4);
const SPACING = 0.37;

type Seat = { position: THREE.Vector3; angle: number };

function layout(): { seats: Seat[]; order: number[] } {
  const seats: Seat[] = [];
  ROWS.forEach((count, row) => {
    const radius = 2.0 + row * 0.47;
    for (let index = 0; index < count; index++) {
      const angle = (index - (count - 1) / 2) * (SPACING / radius);
      seats.push({ position: new THREE.Vector3(CENTRE.x + Math.sin(angle) * radius, row * 0.13, CENTRE.z + Math.cos(angle) * radius), angle });
    }
  });
  // People take the good seats first: nearest the stage and the aisle centre, with some human disorder.
  const random = seeded(42);
  const stage = new THREE.Vector3(0, 0, CENTRE.z + 0.6);
  const order = seats
    .map((seat, index) => ({ index, score: seat.position.distanceTo(stage) + random() * 1.4 }))
    .sort((a, b) => a.score - b.score)
    .map((entry) => entry.index);
  return { seats, order };
}

/** Fits the plan to the canvas, keeps the camera on the room, and drifts it a few degrees while the room fills. */
function PlanCamera({ reduced }: { reduced: boolean }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    if (!(camera instanceof THREE.OrthographicCamera)) return;
    camera.zoom = Math.min(size.width / 6.1, size.height / 4.3);
    camera.lookAt(0, 0.2, 0.3);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  useFrame((state) => {
    if (reduced) return;
    const time = state.clock.elapsedTime;
    const angle = 0.66 + Math.sin(time * 0.12) * 0.06;
    camera.position.set(Math.sin(angle) * 11.4, 7.5 + Math.sin(time * 0.09) * 0.18, Math.cos(angle) * 11.4);
    camera.lookAt(0, 0.2, 0.3);
  });
  return null;
}

/**
 * The business world's object: the room, seen from above the way an organiser sees it. Each seat lights up as a
 * guest checks in, front rows first, in step with the arrivals list beside it.
 */
export default function Seats({ filled }: SeatsProps) {
  const { reduced } = useStage();
  const invalidate = useThree((state) => state.invalidate);
  const { seats, order } = useMemo(layout, []);
  const rank = useMemo(() => {
    const byIndex = new Array<number>(seats.length);
    order.forEach((seat, position) => {
      byIndex[seat] = position;
    });
    return byIndex;
  }, [seats, order]);
  const mesh = useMemo(() => {
    const instanced = new THREE.InstancedMesh(new RoundedBoxGeometry(0.3, 0.22, 0.28, 2, 0.06), new THREE.MeshStandardMaterial({ roughness: 0.6 }), seats.length);
    const color = new THREE.Color(EMPTY);
    for (let index = 0; index < seats.length; index++) instanced.setColorAt(index, color);
    return instanced;
  }, [seats]);
  const stage = useMemo(() => new RoundedBoxGeometry(3.2, 0.18, 0.9, 2, 0.05), []);
  const lit = useRef<number[]>(seats.map(() => -1));
  const clock = useRef(0);
  const scratch = useMemo(() => ({ object: new THREE.Object3D(), empty: new THREE.Color(EMPTY), accent: new THREE.Color(ACCENT), color: new THREE.Color() }), []);

  useEffect(() => {
    order.forEach((seat, position) => {
      if (position < filled && lit.current[seat] < 0) lit.current[seat] = reduced ? -10 : clock.current + (position % 3) * 0.04;
      if (position >= filled) lit.current[seat] = -1;
    });
    invalidate();
  }, [filled, order, reduced, invalidate]);

  useFrame((_, delta) => {
    clock.current += step(delta);
    const now = clock.current;
    seats.forEach((seat, index) => {
      const since = lit.current[index] === -1 ? -1 : now - lit.current[index];
      const on = since >= 0;
      const t = on ? Math.min(since, 1) : 0;
      const pop = on && since < 0.6 ? Math.exp(-7 * since) * Math.sin(since * 16) * 0.28 : 0;
      scratch.object.position.copy(seat.position);
      scratch.object.position.y += 0.11 + Math.max(pop, 0) * 0.15;
      scratch.object.rotation.set(0, seat.angle, 0);
      scratch.object.scale.set(1, 1 + pop, 1);
      scratch.object.updateMatrix();
      mesh.setMatrixAt(index, scratch.object.matrix);
      mesh.setColorAt(index, scratch.color.copy(scratch.empty).lerp(scratch.accent, on ? Math.min(1, t * 7) : 0));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  // Rank is kept so a future hover can name the seat's order; reading it here keeps the memo honest.
  void rank;

  return (
    <>
      <PlanCamera reduced={reduced} />
      <ambientLight intensity={2.2} />
      <directionalLight position={[4, 9, 5]} intensity={1.7} />
      <directionalLight position={[-6, 3, -2]} intensity={0.45} />
      <primitive object={mesh} />
      <mesh geometry={stage} position={[CENTRE.x, 0.09, CENTRE.z + 0.75]}>
        <meshStandardMaterial color={INK} roughness={0.5} />
      </mesh>
      <mesh position={[CENTRE.x, 0.19, CENTRE.z + 1.21]}>
        <boxGeometry args={[3.0, 0.02, 0.04]} />
        <meshBasicMaterial color={ACCENT} />
      </mesh>
    </>
  );
}
