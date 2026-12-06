'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WORLD_DNA } from '@/lib/catalog/dna';
import { FitCamera, seeded, SoftStudio, step, type SceneConfig } from '../kit';
import { useStage } from '../use-stage';

export type BalloonsProps = {
  /** Each increment pops one balloon (the page's keyboard-reachable button). */
  popSignal?: number;
  onPop?: (total: number) => void;
};

export const config: SceneConfig = { camera: { position: [0, 0.2, 6], fov: 32 } };

const COLORS = WORLD_DNA.birthdays.palette.objects;
const STRING = WORLD_DNA.birthdays.palette.inkSoft;

/** x, y, z, scale: a loose bunch, bigger in front. */
const BUNCH: readonly [number, number, number, number][] = [
  [-0.82, 0.62, 0.0, 1.0],
  [0.06, 1.04, -0.35, 1.08],
  [0.88, 0.52, 0.1, 0.96],
  [-0.3, 0.0, 0.45, 0.92],
  [0.54, -0.16, -0.18, 0.9],
  [-1.14, -0.26, -0.45, 0.86],
  [1.22, -0.36, -0.5, 0.82],
];

/** Where the strings gather: just below the stage, on the corner of the invitation the page sets there. */
const ANCHOR = new THREE.Vector3(0.2, -2.5, 0.3);
const POINTS = 22;
const CONFETTI = 180;
const REGROW_AFTER = 1.5;

function balloonGeometry(): THREE.LatheGeometry {
  const profile = new THREE.SplineCurve([
    new THREE.Vector2(0.0001, -0.66),
    new THREE.Vector2(0.07, -0.62),
    new THREE.Vector2(0.24, -0.47),
    new THREE.Vector2(0.42, -0.2),
    new THREE.Vector2(0.5, 0.08),
    new THREE.Vector2(0.46, 0.34),
    new THREE.Vector2(0.32, 0.54),
    new THREE.Vector2(0.12, 0.64),
    new THREE.Vector2(0.0001, 0.66),
  ]);
  const geometry = new THREE.LatheGeometry(
    profile.getPoints(48).map((point) => new THREE.Vector2(Math.max(point.x, 0.0001), point.y)),
    56,
  );
  geometry.computeVertexNormals();
  return geometry;
}

type Balloon = { state: 'idle' | 'swelling' | 'gone' | 'growing'; t: number; phase: number };
type Piece = { position: THREE.Vector3; velocity: THREE.Vector3; rotation: THREE.Euler; spin: THREE.Vector3; life: number };

const easeOutBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/**
 * The birthday world's object: a bunch of glossy balloons tied to the invitation. Tap one and it pops into confetti,
 * then a fresh one floats back up a moment later.
 */
export default function Balloons({ popSignal = 0, onPop }: BalloonsProps) {
  const { reduced } = useStage();
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const geometry = useMemo(balloonGeometry, []);
  const knot = useMemo(() => new THREE.ConeGeometry(0.055, 0.08, 16), []);
  const materials = useMemo(
    () =>
      BUNCH.map(
        (_, index) =>
          new THREE.MeshPhysicalMaterial({
            color: COLORS[index % COLORS.length],
            roughness: 0.3,
            metalness: 0,
            clearcoat: 1,
            clearcoatRoughness: 0.08,
            sheen: 0.35,
            sheenColor: new THREE.Color('#ffffff'),
          }),
      ),
    [],
  );
  const strings = useMemo(
    () =>
      BUNCH.map(() => {
        const line = new THREE.Line(
          new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3)),
          new THREE.LineBasicMaterial({ color: STRING, transparent: true, opacity: 0.55 }),
        );
        line.frustumCulled = false;
        return line;
      }),
    [],
  );
  const confetti = useMemo(() => {
    const mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.06, 0.11),
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55 }),
      CONFETTI,
    );
    const color = new THREE.Color();
    for (let index = 0; index < CONFETTI; index++) mesh.setColorAt(index, color.set(COLORS[index % COLORS.length]));
    mesh.frustumCulled = false;
    mesh.count = CONFETTI;
    return mesh;
  }, []);

  const groups = useRef<(THREE.Group | null)[]>([]);
  const balloons = useRef<Balloon[]>(BUNCH.map((_, index) => ({ state: 'idle', t: 0, phase: index * 1.7 })));
  const pieces = useRef<Piece[]>(
    Array.from({ length: CONFETTI }, () => ({
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      rotation: new THREE.Euler(),
      spin: new THREE.Vector3(),
      life: 0,
    })),
  );
  const nextPiece = useRef(0);
  const popped = useRef(0);
  const random = useMemo(() => seeded(17), []);
  const scratch = useMemo(() => ({ object: new THREE.Object3D(), knot: new THREE.Vector3(), control: new THREE.Vector3(), point: new THREE.Vector3() }), []);

  const burst = (origin: THREE.Vector3) => {
    for (let n = 0; n < 64; n++) {
      const piece = pieces.current[nextPiece.current];
      nextPiece.current = (nextPiece.current + 1) % CONFETTI;
      const angle = random() * Math.PI * 2;
      const lift = random() * 2 - 0.4;
      const speed = 1.2 + random() * 1.8;
      piece.position.copy(origin);
      piece.velocity.set(Math.cos(angle) * speed, lift * speed * 0.7 + 1.1, Math.sin(angle) * speed * 0.6);
      piece.rotation.set(random() * 6, random() * 6, random() * 6);
      piece.spin.set(random() * 10 - 5, random() * 10 - 5, random() * 10 - 5);
      piece.life = 1.6 + random() * 0.6;
    }
  };

  const pop = (index: number) => {
    const balloon = balloons.current[index];
    if (balloon.state !== 'idle') return;
    popped.current += 1;
    onPop?.(popped.current);
    if (reduced) {
      balloon.state = 'gone';
      balloon.t = 0;
      groups.current[index]?.scale.setScalar(0.0001);
      invalidate();
      window.setTimeout(() => {
        balloon.state = 'idle';
        groups.current[index]?.scale.setScalar(BUNCH[index][3]);
        invalidate();
      }, 1200);
      return;
    }
    balloon.state = 'swelling';
    balloon.t = 0;
  };

  useEffect(() => {
    if (popSignal === 0) return;
    const order = [3, 0, 2, 4, 1, 5, 6];
    const index = order.find((candidate) => balloons.current[candidate].state === 'idle');
    if (index !== undefined) pop(index);
    // Only a new signal should pop; `pop` reads refs and is stable in effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popSignal]);

  useFrame((state, delta) => {
    const dt = step(delta);
    const time = reduced ? 0 : state.clock.elapsedTime;
    BUNCH.forEach(([x, y, z, scale], index) => {
      const group = groups.current[index];
      const balloon = balloons.current[index];
      if (!group) return;
      balloon.t += dt;
      let size = scale;
      let rise = 0;
      if (balloon.state === 'swelling') {
        size = scale * (1 + balloon.t * 2.2);
        if (balloon.t > 0.08) {
          balloon.state = 'gone';
          balloon.t = 0;
          burst(group.position);
        }
      } else if (balloon.state === 'gone') {
        size = 0.0001;
        if (balloon.t > REGROW_AFTER) {
          balloon.state = 'growing';
          balloon.t = 0;
        }
      } else if (balloon.state === 'growing') {
        const t = Math.min(balloon.t / 0.9, 1);
        size = scale * Math.max(easeOutBack(t), 0.0001);
        rise = (1 - t) * -0.5;
        if (t >= 1) balloon.state = 'idle';
      }
      group.position.set(x + Math.sin(time * 0.5 + balloon.phase) * 0.04, y + rise + Math.sin(time * 0.9 + balloon.phase) * 0.06, z);
      group.rotation.set(Math.sin(time * 0.7 + balloon.phase) * 0.05, 0, Math.sin(time * 0.6 + balloon.phase) * 0.07);
      group.scale.setScalar(size);

      // The string: from the knot, sagging slightly, to where the bunch is tied.
      const line = strings[index];
      line.visible = balloon.state !== 'gone' && balloon.state !== 'swelling';
      scratch.knot.set(0, -0.74, 0).applyEuler(group.rotation).multiplyScalar(size).add(group.position);
      scratch.control.lerpVectors(scratch.knot, ANCHOR, 0.5).add(scratch.point.set(Math.sin(time * 0.8 + balloon.phase) * 0.12, 0, 0));
      const attribute = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let p = 0; p < POINTS; p++) {
        const t = p / (POINTS - 1);
        const a = (1 - t) * (1 - t);
        const b = 2 * (1 - t) * t;
        const c = t * t;
        attribute.setXYZ(
          p,
          a * scratch.knot.x + b * scratch.control.x + c * ANCHOR.x,
          a * scratch.knot.y + b * scratch.control.y + c * ANCHOR.y,
          a * scratch.knot.z + b * scratch.control.z + c * ANCHOR.z,
        );
      }
      attribute.needsUpdate = true;
    });

    let alive = false;
    pieces.current.forEach((piece, index) => {
      if (piece.life > 0) {
        alive = true;
        piece.life -= dt;
        piece.velocity.y -= 3.2 * dt;
        piece.velocity.multiplyScalar(1 - 1.1 * dt);
        piece.position.addScaledVector(piece.velocity, dt);
        piece.rotation.x += piece.spin.x * dt;
        piece.rotation.y += piece.spin.y * dt;
        piece.rotation.z += piece.spin.z * dt;
      }
      scratch.object.position.copy(piece.position);
      scratch.object.rotation.copy(piece.rotation);
      scratch.object.scale.setScalar(piece.life > 0 ? Math.min(1, piece.life * 2) : 0.0001);
      scratch.object.updateMatrix();
      confetti.setMatrixAt(index, scratch.object.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
    confetti.visible = alive;
  });

  useEffect(() => {
    gl.domElement.style.cursor = 'pointer';
  }, [gl]);

  return (
    <>
      <FitCamera width={3.7} height={4.1} />
      <SoftStudio warm="#ffe0cc" intensity={0.9} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[-2, 4, 5]} intensity={2} />
      {BUNCH.map((_, index) => (
        <group
          key={index}
          ref={(element) => {
            groups.current[index] = element;
          }}
        >
          <mesh
            geometry={geometry}
            material={materials[index]}
            onClick={(event) => {
              event.stopPropagation();
              pop(index);
            }}
          />
          <mesh geometry={knot} material={materials[index]} position={[0, -0.69, 0]} />
        </group>
      ))}
      {strings.map((line, index) => (
        <primitive key={index} object={line} />
      ))}
      <primitive object={confetti} />
    </>
  );
}
