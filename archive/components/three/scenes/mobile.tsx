'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WORLD_DNA } from '@/lib/catalog/dna';
import { damp, FitCamera, step, type SceneConfig } from '../kit';
import { useStage } from '../use-stage';

export const config: SceneConfig = { camera: { position: [0, 0.1, 6], fov: 34 } };

const [MOON, CLAY, CLOUD, ROSE, INK] = WORLD_DNA['family-private'].palette.objects;
const WOOD = '#c9a27e';
const THREAD = '#7b8a7f';
const HUB_Y = 1.25;
const ARM = 1.1;

const soft = (shape: THREE.Shape, depth = 0.09) => {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 6, curveSegments: 28 });
  geometry.center();
  return geometry;
};

/** A crescent: the outer circle's long arc, then back along the inner circle that bites into it. */
function moonShape(): THREE.Shape {
  const R = 0.34;
  const r = 0.3;
  const cx = 0.16;
  const cy = 0.08;
  const d = Math.hypot(cx, cy);
  const a = (R * R - r * r + d * d) / (2 * d);
  const h = Math.sqrt(R * R - a * a);
  const ux = cx / d;
  const uy = cy / d;
  const p1 = { x: a * ux - h * uy, y: a * uy + h * ux };
  const p2 = { x: a * ux + h * uy, y: a * uy - h * ux };
  const outer1 = Math.atan2(p1.y, p1.x);
  const outer2 = Math.atan2(p2.y, p2.x);
  const inner1 = Math.atan2(p1.y - cy, p1.x - cx);
  const inner2 = Math.atan2(p2.y - cy, p2.x - cx);
  const shape = new THREE.Shape();
  shape.moveTo(p1.x, p1.y);
  shape.absarc(0, 0, R, outer1, outer2, false);
  shape.absarc(cx, cy, r, inner2, inner1, true);
  return shape;
}

function starShape(outer = 0.3, inner = 0.14, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return shape;
}

function heartShape(): THREE.Shape {
  const s = 0.3;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.62 * s);
  shape.bezierCurveTo(-0.55 * s, -0.2 * s, -0.95 * s, 0.25 * s, -0.55 * s, 0.6 * s);
  shape.bezierCurveTo(-0.3 * s, 0.82 * s, 0, 0.62 * s, 0, 0.38 * s);
  shape.bezierCurveTo(0, 0.62 * s, 0.3 * s, 0.82 * s, 0.55 * s, 0.6 * s);
  shape.bezierCurveTo(0.95 * s, 0.25 * s, 0.55 * s, -0.2 * s, 0, -0.62 * s);
  return shape;
}

type Hanger = { at: [number, number]; length: number; piece: 'moon' | 'star' | 'cloud' | 'heart' | 'cap'; phase: number };

/** Four arms and the centre: the moon and the cloud for the new baby, a star and a heart, a cap for the graduate. */
const HANGERS: Hanger[] = [
  { at: [ARM, 0], length: 1.05, piece: 'moon', phase: 0 },
  { at: [-ARM, 0], length: 1.4, piece: 'star', phase: 1.9 },
  { at: [0, ARM], length: 0.85, piece: 'cloud', phase: 3.1 },
  { at: [0, -ARM], length: 1.25, piece: 'heart', phase: 4.4 },
  { at: [0, 0], length: 1.75, piece: 'cap', phase: 5.3 },
];

/**
 * The family world's object: a nursery mobile. It turns slowly on its thread and every piece swings at its own
 * pace (longer threads swing slower, as they do). Moving the pointer across it is a breath of air.
 */
export default function Mobile() {
  const { reduced } = useStage();
  const invalidate = useThree((state) => state.invalidate);
  const hub = useRef<THREE.Group>(null);
  const swings = useRef<(THREE.Group | null)[]>([]);
  const turns = useRef<(THREE.Group | null)[]>([]);
  const breeze = useRef({ value: 0, x: 0, y: 0 });

  const geometry = useMemo(
    () => ({
      moon: soft(moonShape()),
      star: soft(starShape()),
      heart: soft(heartShape()),
      bar: new THREE.CylinderGeometry(0.022, 0.022, ARM * 2 + 0.12, 12),
      knob: new THREE.SphereGeometry(0.045, 16, 12),
      puff: new THREE.SphereGeometry(1, 24, 16),
      board: new THREE.BoxGeometry(0.46, 0.032, 0.46),
      crown: new THREE.CylinderGeometry(0.15, 0.165, 0.13, 28),
      tassel: new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6),
      tasselEnd: new THREE.CylinderGeometry(0.02, 0.03, 0.07, 10),
    }),
    [],
  );
  const material = useMemo(() => {
    const make = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0 });
    return { moon: make(MOON), star: make(CLAY), cloud: make(CLOUD), heart: make(ROSE), cap: make(INK), wood: make(WOOD), tassel: make(MOON) };
  }, []);
  const threads = useMemo(() => {
    const thread = new THREE.LineBasicMaterial({ color: THREAD, transparent: true, opacity: 0.75 });
    const line = (from: THREE.Vector3, to: THREE.Vector3) => new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), thread);
    return {
      top: line(new THREE.Vector3(0, HUB_Y, 0), new THREE.Vector3(0, HUB_Y + 4, 0)),
      hangers: HANGERS.map((hanger) => line(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -hanger.length + 0.22, 0))),
    };
  }, []);

  useEffect(() => {
    if (reduced) invalidate();
  }, [reduced, invalidate]);

  useFrame((state, delta) => {
    const dt = step(delta);
    const air = breeze.current;
    const moved = Math.hypot(state.pointer.x - air.x, state.pointer.y - air.y);
    air.x = state.pointer.x;
    air.y = state.pointer.y;
    air.value = Math.min(1, damp(air.value, 0, 0.8, dt) + moved * 2.2);
    if (reduced) return;
    const time = state.clock.elapsedTime;
    if (hub.current) hub.current.rotation.y = time * 0.12 + Math.sin(time * 0.3) * 0.15;
    HANGERS.forEach((hanger, index) => {
      const swing = swings.current[index];
      const turn = turns.current[index];
      const omega = 1.5 / Math.sqrt(hanger.length);
      const amplitude = 0.05 + air.value * 0.14;
      if (swing) {
        swing.rotation.x = Math.sin(time * omega + hanger.phase) * amplitude;
        swing.rotation.z = Math.sin(time * omega * 0.83 + hanger.phase * 1.3) * amplitude * 0.8;
      }
      if (turn) turn.rotation.y = Math.sin(time * 0.35 + hanger.phase) * 0.9;
    });
  });

  const piece = (kind: Hanger['piece']) => {
    switch (kind) {
      case 'moon':
        return <mesh geometry={geometry.moon} material={material.moon} rotation={[0, 0, 0.4]} />;
      case 'star':
        return <mesh geometry={geometry.star} material={material.star} />;
      case 'heart':
        return <mesh geometry={geometry.heart} material={material.heart} />;
      case 'cloud':
        return (
          <group scale={[1, 1, 0.62]}>
            {(
              [
                [-0.19, -0.02, 0, 0.16],
                [0, 0.07, 0, 0.21],
                [0.2, 0, 0, 0.15],
                [0.06, -0.08, 0.02, 0.15],
                [-0.08, -0.09, 0.04, 0.13],
              ] as const
            ).map(([x, y, z, r], index) => (
              <mesh key={index} geometry={geometry.puff} material={material.cloud} position={[x, y, z]} scale={r} />
            ))}
          </group>
        );
      case 'cap':
        return (
          <group rotation={[0.18, 0, 0]}>
            <mesh geometry={geometry.board} material={material.cap} position={[0, 0.08, 0]} rotation={[0, Math.PI / 4, 0]} />
            <mesh geometry={geometry.crown} material={material.cap} />
            <mesh geometry={geometry.knob} material={material.tassel} position={[0, 0.11, 0]} scale={0.6} />
            <mesh geometry={geometry.tassel} material={material.tassel} position={[0.26, -0.02, 0]} />
            <mesh geometry={geometry.tasselEnd} material={material.tassel} position={[0.26, -0.14, 0]} />
          </group>
        );
    }
  };

  return (
    <>
      <FitCamera width={3.5} height={3.9} />
      <hemisphereLight args={['#ffffff', '#cfe0cf', 2.4]} />
      <directionalLight position={[-3, 4, 5]} intensity={2.3} />
      <directionalLight position={[3, 1, -3]} intensity={0.8} />
      <primitive object={threads.top} />
      <group ref={hub} position={[0, HUB_Y, 0]}>
        <mesh geometry={geometry.bar} material={material.wood} rotation={[0, 0, Math.PI / 2]} />
        <mesh geometry={geometry.bar} material={material.wood} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={geometry.knob} material={material.wood} />
        {HANGERS.map((hanger, index) => (
          <group key={hanger.piece} position={[hanger.at[0], 0, hanger.at[1]]}>
            <group
              ref={(element) => {
                swings.current[index] = element;
              }}
            >
              <primitive object={threads.hangers[index]} />
              <group
                position={[0, -hanger.length, 0]}
                ref={(element) => {
                  turns.current[index] = element;
                }}
              >
                {piece(hanger.piece)}
              </group>
            </group>
          </group>
        ))}
      </group>
    </>
  );
}
