'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { DnaShape, Register } from '@/lib/catalog/dna';
import { cardGeometry, damp, FitCamera, seeded, softDotTexture, step, type SceneConfig } from '../kit';
import { useStage } from '../use-stage';

/** One occasion's invitation, drawn in its own DNA. Every name, date and place is invented. */
export type FanCard = {
  id: string;
  register: Register;
  shape: DnaShape;
  ground: string;
  field: string;
  ink: string;
  inkSoft: string;
  accent: string;
  onAccent: string;
  objects: readonly string[];
  photo: string;
  eyebrow: string;
  names: string;
  date: string;
  place: string;
  /** The CSS custom property holding the occasion's display family (declared by next/font on the page). */
  faceVar: string;
  weight: number;
  style: 'normal' | 'italic';
};

export type OccasionFanProps = { cards: FanCard[]; active: number; onSelect?: (index: number) => void };

export const config: SceneConfig = { camera: { position: [0, 0.32, 7], fov: 30 }, flat: true };

const W = 1.2;
const H = W * 1.4;
const STEP = 0.17;
const RADIUS = 3.7;
const PIVOT = -3.0;

/* ── The card faces, drawn once per occasion on a 5:7 canvas ───────────────────────────────────────── */

const CW = 720;
const CH = 1008;
const PAD = 60;

function familyOf(element: Element, cssVar: string, fallback: string): string {
  return getComputedStyle(element).getPropertyValue(cssVar).trim() || fallback;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function windowPath(context: CanvasRenderingContext2D, shape: DnaShape, x: number, y: number, w: number, h: number) {
  context.beginPath();
  switch (shape) {
    case 'arch': {
      const r = w / 2;
      context.moveTo(x, y + h);
      context.lineTo(x, y + r);
      context.arc(x + r, y + r, r, Math.PI, 0);
      context.lineTo(x + w, y + h);
      context.closePath();
      break;
    }
    case 'bubble':
      context.roundRect(x, y, w, h, 120);
      break;
    case 'pebble':
      context.roundRect(x, y, w, h, [230, 130, 210, 110]);
      break;
    case 'square':
      context.roundRect(x, y, w, h, 6);
      break;
    case 'ticket': {
      const n = 34;
      context.moveTo(x, y);
      context.lineTo(x + w, y);
      context.lineTo(x + w, y + h / 2 - n);
      context.arc(x + w, y + h / 2, n, -Math.PI / 2, Math.PI / 2, true);
      context.lineTo(x + w, y + h);
      context.lineTo(x, y + h);
      context.lineTo(x, y + h / 2 + n);
      context.arc(x, y + h / 2, n, Math.PI / 2, -Math.PI / 2, true);
      context.closePath();
      break;
    }
    default:
      context.roundRect(x, y, w, h, 40);
  }
}

function drawCover(context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  context.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

function fitFont(context: CanvasRenderingContext2D, text: string, maxWidth: number, start: number, font: (size: number) => string) {
  let size = start;
  context.font = font(size);
  while (size > 40 && context.measureText(text).width > maxWidth) {
    size -= 2;
    context.font = font(size);
  }
}

/** The register's own small detail: an engraved frame, confetti, a heart, a pass, a stub, the reply chips. */
function drawOrnament(context: CanvasRenderingContext2D, card: FanCard, text: string) {
  const random = seeded(card.id.length * 97 + card.names.length);
  context.save();
  switch (card.register) {
    case 'ceremonial': {
      context.strokeStyle = card.accent;
      context.lineWidth = 3;
      context.strokeRect(24, 24, CW - 48, CH - 48);
      context.fillStyle = card.accent;
      context.fillRect(CW / 2 - 120, 832, 92, 2);
      context.fillRect(CW / 2 + 28, 832, 92, 2);
      context.translate(CW / 2, 833);
      context.rotate(Math.PI / 4);
      context.fillRect(-7, -7, 14, 14);
      break;
    }
    case 'festive': {
      for (let i = 0; i < 22; i++) {
        const corner = i % 2 === 0;
        const x = corner ? CW - PAD - 140 + random() * 180 : PAD - 40 + random() * 170;
        const y = corner ? PAD - 30 + random() * 170 : PAD + 400 + random() * 190;
        context.save();
        context.translate(x, y);
        context.rotate(random() * Math.PI);
        context.fillStyle = card.objects[i % card.objects.length];
        if (i % 3 === 0) {
          context.beginPath();
          context.arc(0, 0, 8, 0, Math.PI * 2);
          context.fill();
        } else context.fillRect(-12, -5, 24, 10);
        context.restore();
      }
      break;
    }
    case 'tender': {
      context.fillStyle = card.accent;
      context.translate(CW / 2, 952);
      context.scale(1.4, 1.4);
      context.beginPath();
      context.moveTo(0, 6);
      context.bezierCurveTo(-14, -4, -10, -16, 0, -9);
      context.bezierCurveTo(10, -16, 14, -4, 0, 6);
      context.fill();
      break;
    }
    case 'professional': {
      context.fillStyle = card.accent;
      context.fillRect(PAD, 664, 8, 44);
      const size = 120;
      const cell = size / 7;
      const x0 = CW - PAD - size;
      const y0 = CH - PAD - size;
      context.fillStyle = card.ink;
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 7; col++) {
          const finder = (row < 3 && col < 3) || (row < 3 && col > 3) || (row > 3 && col < 3);
          if (finder ? !(row % 6 === 1 && col % 6 === 1) : random() > 0.5) context.fillRect(x0 + col * cell, y0 + row * cell, cell - 1, cell - 1);
        }
      }
      break;
    }
    case 'communal': {
      context.fillStyle = card.inkSoft;
      for (let x = PAD; x < CW - PAD; x += 20) {
        context.beginPath();
        context.arc(x, 828, 4, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = card.accent;
      context.beginPath();
      context.arc(CW - PAD - 50, 912, 50, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = card.onAccent;
      context.font = `800 40px ${text}`;
      context.textAlign = 'center';
      context.fillText('A1', CW - PAD - 50, 926);
      break;
    }
    case 'practical': {
      let x = PAD;
      context.font = `700 30px ${text}`;
      context.textAlign = 'left';
      ['Yes', 'Maybe', 'Can’t come'].forEach((label, index) => {
        const width = context.measureText(label).width + 52;
        context.fillStyle = index === 0 ? card.accent : card.field;
        context.beginPath();
        context.roundRect(x, 910, width, 64, 18);
        context.fill();
        context.fillStyle = index === 0 ? card.onAccent : card.ink;
        context.fillText(label, x + 26, 952);
        x += width + 14;
      });
      break;
    }
  }
  context.restore();
}

function drawFace(card: FanCard, photo: HTMLImageElement | null, face: string, text: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = CW;
  canvas.height = CH;
  const context = canvas.getContext('2d')!;
  context.fillStyle = card.ground;
  context.fillRect(0, 0, CW, CH);

  const top = card.register === 'ceremonial' ? 72 : PAD;
  context.save();
  windowPath(context, card.shape, PAD + (card.register === 'ceremonial' ? 14 : 0), top, CW - PAD * 2 - (card.register === 'ceremonial' ? 28 : 0), 548);
  context.clip();
  context.fillStyle = card.field;
  context.fillRect(0, 0, CW, CH);
  if (photo) drawCover(context, photo, PAD, top, CW - PAD * 2, 548);
  context.restore();

  const centred = card.register === 'ceremonial' || card.register === 'festive' || card.register === 'tender';
  const x = centred ? CW / 2 : PAD + (card.register === 'professional' ? 24 : 0);
  context.textAlign = centred ? 'center' : 'left';
  context.textBaseline = 'alphabetic';

  context.fillStyle = card.inkSoft;
  context.font = card.register === 'ceremonial' ? `italic 500 40px ${face}` : `600 30px ${text}`;
  context.fillText(card.eyebrow, x, 700);

  context.fillStyle = card.ink;
  if ('letterSpacing' in context) context.letterSpacing = card.register === 'professional' || card.register === 'practical' ? '-2px' : '0px';
  if ('fontStretch' in context) context.fontStretch = card.register === 'communal' ? 'condensed' : 'normal';
  fitFont(context, card.names, CW - PAD * 2 - (centred ? 0 : 24), card.register === 'ceremonial' ? 104 : 90, (size) => `${card.style} ${card.weight} ${size}px ${face}`);
  context.fillText(card.names, x, 796);
  if ('letterSpacing' in context) context.letterSpacing = '0px';
  if ('fontStretch' in context) context.fontStretch = 'normal';

  context.fillStyle = card.inkSoft;
  context.font = `500 30px ${text}`;
  const dateY = card.register === 'communal' ? 880 : card.register === 'ceremonial' ? 888 : 860;
  context.fillText(card.date, x, dateY);
  context.fillText(card.place, x, dateY + 44);

  drawOrnament(context, card, text);
  return canvas;
}

function useFaces(cards: FanCard[]) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const materials = useMemo(() => cards.map((card) => new THREE.MeshStandardMaterial({ color: card.ground, roughness: 0.74, metalness: 0 })), [cards]);

  useEffect(() => {
    let alive = true;
    const element = gl.domElement;
    const text = familyOf(element, '--font-jakarta', 'system-ui, sans-serif');
    const textures: THREE.Texture[] = [];
    cards.forEach(async (card, index) => {
      const face = familyOf(element, card.faceVar, 'Georgia, serif');
      const [photo] = await Promise.all([
        loadImage(card.photo),
        document.fonts.load(`${card.style} ${card.weight} 64px ${face}`, card.names).catch(() => null),
        document.fonts.load(`600 30px ${text}`, card.eyebrow).catch(() => null),
        card.register === 'ceremonial' ? document.fonts.load(`italic 500 40px ${face}`, card.eyebrow).catch(() => null) : null,
      ]);
      if (!alive) return;
      const texture = new THREE.CanvasTexture(drawFace(card, photo, face, text));
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = gl.capabilities.getMaxAnisotropy();
      textures.push(texture);
      const material = materials[index];
      material.map = texture;
      material.color.set('#ffffff');
      material.needsUpdate = true;
      invalidate();
    });
    return () => {
      alive = false;
      textures.forEach((texture) => texture.dispose());
    };
  }, [cards, materials, gl, invalidate]);

  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  return materials;
}

/* ── The fan ────────────────────────────────────────────────────────────────────────────────────── */

/**
 * The homepage's object: one invitation per occasion, held like a hand of cards. The chosen occasion rises to the
 * centre; the others fan out behind it. The HTML list beside the stage is the real control; a tap on a card here
 * chooses the same occasion.
 */
export default function OccasionFan({ cards, active, onSelect }: OccasionFanProps) {
  const { reduced } = useStage();
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const geometry = useMemo(() => cardGeometry(W, H, 0.06, 0.012), []);
  const edge = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f6f2ec', roughness: 0.9 }), []);
  const shadow = useMemo(() => softDotTexture(128, '40,30,24', 0.5), []);
  const faces = useFaces(cards);
  const fan = useRef<THREE.Group>(null);
  const items = useRef<(THREE.Group | null)[]>([]);
  const position = useRef(active);
  const lift = useRef<number[]>(cards.map(() => 0));
  const [hovered, setHovered] = useState<number | null>(null);
  const count = cards.length;

  const place = () => {
    for (let index = 0; index < count; index++) {
      const item = items.current[index];
      if (!item) continue;
      let k = (((index - position.current) % count) + count) % count;
      if (k >= count / 2) k -= count;
      const near = Math.max(0, 1 - Math.abs(k));
      // The cards furthest round the back shrink away before they reach the canvas edge.
      const fade = THREE.MathUtils.clamp((count / 2 - 0.25 - Math.abs(k)) / 0.6, 0, 1);
      const theta = k * STEP;
      const raise = lift.current[index];
      const radius = RADIUS + raise * 0.14;
      item.position.set(radius * Math.sin(theta), PIVOT + radius * Math.cos(theta), near * 0.5 - Math.abs(k) * 0.16 + raise * 0.1);
      item.rotation.set(0, -k * 0.06, -theta);
      item.scale.setScalar(Math.max((1 + near * 0.07) * fade, 0.0001));
      item.visible = fade > 0.001;
    }
  };

  useEffect(() => {
    gl.domElement.style.cursor = hovered === null ? '' : 'pointer';
  }, [gl, hovered]);

  useEffect(() => {
    if (!reduced) return;
    position.current = active;
    place();
    invalidate();
    // `place` reads refs only; re-running on its identity would redraw for nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced, invalidate]);

  useFrame((state, delta) => {
    if (reduced) {
      place();
      return;
    }
    const dt = step(delta);
    let diff = (((active - position.current) % count) + count) % count;
    if (diff > count / 2) diff -= count;
    position.current = Math.abs(diff) < 0.0004 ? position.current + diff : position.current + diff * (1 - Math.exp(-5 * dt));
    for (let index = 0; index < count; index++) lift.current[index] = damp(lift.current[index], hovered === index ? 1 : 0, 9, dt);
    place();
    const group = fan.current;
    if (!group) return;
    group.rotation.y = damp(group.rotation.y, state.pointer.x * 0.14, 3, dt);
    group.rotation.x = damp(group.rotation.x, -state.pointer.y * 0.07, 3, dt);
    group.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.035;
  });

  return (
    <>
      <FitCamera width={4.25} height={2.85} />
      {/* Physical lights divide by π: these add up to roughly the drawn colours on a card facing the camera. */}
      <ambientLight intensity={2.1} />
      <directionalLight position={[-2.5, 3, 5]} intensity={1.25} />
      <directionalLight position={[3, -1, 2]} intensity={0.3} />
      <group ref={fan}>
        {cards.map((card, index) => (
          <group
            key={card.id}
            ref={(element) => {
              items.current[index] = element;
            }}
          >
            <mesh
              geometry={geometry}
              material={[faces[index], edge]}
              onPointerOver={(event) => {
                event.stopPropagation();
                setHovered(index);
              }}
              onPointerOut={() => setHovered((current) => (current === index ? null : current))}
              onClick={(event) => {
                event.stopPropagation();
                onSelect?.(index);
              }}
            />
          </group>
        ))}
      </group>
      <mesh position={[0, -0.86, -0.3]} rotation={[-Math.PI / 2, 0, 0]} scale={[4.0, 1.1, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} opacity={0.42} />
      </mesh>
    </>
  );
}
