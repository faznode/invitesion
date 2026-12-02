'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WORLD_DNA } from '@/lib/catalog/dna';
import { seeded, softDotTexture, step, type SceneConfig } from '../kit';
import { useStage } from '../use-stage';

export type StampAnswer = 'yes' | 'maybe' | 'no';
export type StampProps = { answer: StampAnswer; round: number };

export const config: SceneConfig = { camera: { position: [0.1, 2.6, 3.05], fov: 34 }, flat: true };

const [WOOD, BASE, PAPER, YES, MAYBE, NO] = WORLD_DNA.rsvp.palette.objects;
const INK = WORLD_DNA.rsvp.palette.ink;
const INK_SOFT = WORLD_DNA.rsvp.palette.inkSoft;
const WORD: Record<StampAnswer, string> = { yes: 'Coming', maybe: 'Maybe', no: 'Sending love' };
const COLOUR: Record<StampAnswer, string> = { yes: YES, maybe: MAYBE, no: NO };
const TARGET = new THREE.Vector3(0.52, 0, 0.12);
const IDLE_Y = 0.66;
const CONTACT_Y = 0.19;

function familyOf(element: Element, cssVar: string, fallback: string): string {
  return getComputedStyle(element).getPropertyValue(cssVar).trim() || fallback;
}

function cardTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 750;
  const context = canvas.getContext('2d')!;
  context.fillStyle = PAPER;
  context.fillRect(0, 0, 1100, 750);
  context.fillStyle = INK;
  context.font = `800 70px ${text}`;
  if ('letterSpacing' in context) context.letterSpacing = '-2px';
  context.fillText('Ten years on', 70, 140);
  if ('letterSpacing' in context) context.letterSpacing = '0px';
  context.fillStyle = INK_SOFT;
  context.font = `500 34px ${text}`;
  context.fillText('Class of 2012 reunion, Medan', 70, 196);
  context.fillText('Kindly reply by Saturday 20 November', 70, 244);
  ['Coming', 'Maybe', 'Can’t come'].forEach((label, index) => {
    const y = 360 + index * 96;
    context.strokeStyle = INK_SOFT;
    context.lineWidth = 4;
    context.beginPath();
    context.roundRect(70, y - 34, 44, 44, 10);
    context.stroke();
    context.fillStyle = INK;
    context.font = `600 38px ${text}`;
    context.fillText(label, 140, y);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The imprint: the word in a thick frame, with the speckle a real rubber stamp leaves. */
function imprintTexture(answer: StampAnswer, text: string, round: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 420;
  const context = canvas.getContext('2d')!;
  context.strokeStyle = COLOUR[answer];
  context.fillStyle = COLOUR[answer];
  context.lineWidth = 16;
  context.beginPath();
  context.roundRect(24, 24, 592, 372, 28);
  context.stroke();
  let size = 120;
  context.font = `800 ${size}px ${text}`;
  while (context.measureText(WORD[answer]).width > 500 && size > 48) {
    size -= 4;
    context.font = `800 ${size}px ${text}`;
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(WORD[answer], 320, 214);
  const random = seeded(round * 31 + answer.length);
  context.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) {
    context.globalAlpha = 0.35 + random() * 0.65;
    context.beginPath();
    context.arc(random() * 640, random() * 420, 0.6 + random() * 2.6, 0, Math.PI * 2);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * The RSVP world's object: a rubber stamp over a reply card. Send the reply beside it and the stamp comes down and
 * leaves the answer on the card, in the colour the host's list will show it in.
 */
export default function Stamp({ answer, round }: StampProps) {
  const { reduced } = useStage();
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const stamp = useRef<THREE.Group>(null);
  const press = useRef({ start: -1, clock: 0 });
  const imprintMaterial = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), []);
  const imprint = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const shadowTexture = useMemo(() => softDotTexture(128, '23,22,27', 0.6), []);
  const handle = useMemo(() => {
    const profile = [
      [0.0001, 0],
      [0.12, 0],
      [0.12, 0.05],
      [0.08, 0.12],
      [0.06, 0.22],
      [0.07, 0.32],
      [0.14, 0.42],
      [0.17, 0.52],
      [0.13, 0.6],
      [0.0001, 0.63],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(40), 40);
  }, []);
  const block = useMemo(() => new RoundedBoxGeometry(0.7, 0.14, 0.48, 3, 0.04), []);
  const rubber = useMemo(() => new THREE.MeshStandardMaterial({ color: COLOUR.yes, roughness: 0.9 }), []);
  const card = useMemo(() => {
    const text = familyOf(gl.domElement, '--font-jakarta', 'system-ui, sans-serif');
    return new THREE.MeshStandardMaterial({ map: cardTexture(text), roughness: 0.85 });
  }, [gl]);

  useEffect(() => {
    camera.lookAt(0.12, 0.18, 0.02);
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    if (round === 0) return;
    rubber.color.set(COLOUR[answer]);
    const text = familyOf(gl.domElement, '--font-jakarta', 'system-ui, sans-serif');
    imprintMaterial.map?.dispose();
    imprintMaterial.map = imprintTexture(answer, text, round);
    imprintMaterial.needsUpdate = true;
    const random = seeded(round * 13);
    imprint.current?.position.set(TARGET.x + (random() - 0.5) * 0.12, 0.016, TARGET.z + (random() - 0.5) * 0.1);
    imprint.current?.rotation.set(-Math.PI / 2, 0, (random() - 0.5) * 0.3);
    if (reduced) {
      imprintMaterial.opacity = 0.92;
      invalidate();
      return;
    }
    imprintMaterial.opacity = 0;
    press.current.start = press.current.clock;
  }, [round, answer, reduced, rubber, imprintMaterial, gl, invalidate]);

  useFrame((state, delta) => {
    const motion = press.current;
    motion.clock += step(delta);
    const group = stamp.current;
    if (!group) return;
    let y = IDLE_Y + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 1.6) * 0.04);
    let squash = 1;
    if (motion.start >= 0) {
      const t = motion.clock - motion.start;
      if (t < 0.16) y = THREE.MathUtils.lerp(IDLE_Y, CONTACT_Y, easeIn(t / 0.16));
      else if (t < 0.28) {
        y = CONTACT_Y;
        squash = 0.93;
        imprintMaterial.opacity = 0.92;
      } else if (t < 0.8) y = THREE.MathUtils.lerp(CONTACT_Y, IDLE_Y, easeOut((t - 0.28) / 0.52));
      else motion.start = -1;
    }
    group.position.set(TARGET.x, y, TARGET.z);
    group.scale.set(1, squash, 1);
    if (!reduced) group.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.12;
    const closeness = 1 - (y - CONTACT_Y) / (IDLE_Y - CONTACT_Y);
    if (shadow.current) {
      shadow.current.scale.setScalar(1.05 - closeness * 0.35);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.14 + closeness * 0.4;
    }
  });

  return (
    <>
      <ambientLight intensity={2.1} />
      <directionalLight position={[-2, 5, 3]} intensity={1.5} />
      <directionalLight position={[3, 2, -2]} intensity={0.4} />
      <group rotation={[0, -0.1, 0]}>
        <mesh position={[0, -0.014, 0]}>
          <boxGeometry args={[2.2, 0.026, 1.5]} />
          <meshStandardMaterial color={PAPER} roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0005, 0]} material={card}>
          <planeGeometry args={[2.2, 1.5]} />
        </mesh>
        <mesh ref={imprint} rotation={[-Math.PI / 2, 0, 0]} position={[TARGET.x, 0.016, TARGET.z]} material={imprintMaterial}>
          <planeGeometry args={[0.64, 0.42]} />
        </mesh>
        <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[TARGET.x, 0.008, TARGET.z]}>
          <planeGeometry args={[0.95, 0.7]} />
          <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} opacity={0.3} />
        </mesh>
        <group ref={stamp} position={[TARGET.x, IDLE_Y, TARGET.z]}>
          <mesh geometry={handle} position={[0, 0.07, 0]}>
            <meshStandardMaterial color={WOOD} roughness={0.55} />
          </mesh>
          <mesh geometry={block}>
            <meshStandardMaterial color={BASE} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.085, 0]} material={rubber}>
            <boxGeometry args={[0.64, 0.03, 0.42]} />
          </mesh>
        </group>
      </group>
    </>
  );
}
