'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { WORLD_DNA } from '@/lib/catalog/dna';
import { softDotTexture, step, type SceneConfig } from '../kit';
import { useStage } from '../use-stage';

export const config: SceneConfig = { camera: { position: [0, 0, 8], fov: 36 } };

const [BULB, CORAL, JANUR, TEAL, CREAM] = WORLD_DNA['community-entertainment'].palette.objects;
const FLAG_COLOURS = [CORAL, JANUR, TEAL, CREAM];

/** A hanging wire, as a parabola close enough to a catenary at this sag. */
function wire(x0: number, x1: number, y0: number, y1: number, sag: number, z: number) {
  return (t: number, target = new THREE.Vector3()) => target.set(THREE.MathUtils.lerp(x0, x1, t), THREE.MathUtils.lerp(y0, y1, t) - sag * 4 * t * (1 - t), z);
}

/**
 * The community world's object: a string of festoon lights and a line of bunting across the evening sky. The bulbs
 * come on one after another, left to right, like a pasar malam opening, then glow and flicker gently. They brighten
 * where the pointer passes.
 */
export default function Festoon() {
  const { reduced } = useStage();
  const invalidate = useThree((state) => state.invalidate);
  const viewport = useThree((state) => state.viewport);
  const span = viewport.width / 2 + 0.8;

  const scene = useMemo(() => {
    const lights = wire(-span, span, 1.95, 2.15, 1.05, 0);
    const bunting = wire(-span, span, 1.05, 0.82, 0.72, -0.9);
    const bulbCount = Math.max(12, Math.round((span * 2) / 0.46));
    const flagCount = Math.max(10, Math.round((span * 2) / 0.52));
    const tube = (curve: (t: number, v?: THREE.Vector3) => THREE.Vector3) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => curve(i / 47))), 160, 0.012, 6, false);
    const bulbs = Array.from({ length: bulbCount }, (_, i) => lights((i + 0.5) / bulbCount));
    const flags = Array.from({ length: flagCount }, (_, i) => {
      const t = (i + 0.5) / flagCount;
      const at = bunting(t);
      const ahead = bunting(Math.min(1, t + 0.01));
      return { at, tilt: Math.atan2(ahead.y - at.y, ahead.x - at.x) };
    });
    return { lightsWire: tube(lights), buntingWire: tube(bunting), bulbs, flags };
  }, [span]);

  const glow = useMemo(() => softDotTexture(64, '255,214,130', 1), []);
  const bulbMesh = useMemo(() => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' }), scene.bulbs.length);
    const object = new THREE.Object3D();
    scene.bulbs.forEach((at, i) => {
      object.position.set(at.x, at.y - 0.13, at.z);
      object.scale.set(1, 1.3, 1);
      object.updateMatrix();
      mesh.setMatrixAt(i, object.matrix);
      mesh.setColorAt(i, new THREE.Color('#3a3324'));
    });
    return mesh;
  }, [scene]);
  const socketMesh = useMemo(() => {
    const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.036, 0.08, 10), new THREE.MeshStandardMaterial({ color: '#0d1122', roughness: 0.6 }), scene.bulbs.length);
    const object = new THREE.Object3D();
    scene.bulbs.forEach((at, i) => {
      object.position.set(at.x, at.y - 0.04, at.z);
      object.updateMatrix();
      mesh.setMatrixAt(i, object.matrix);
    });
    return mesh;
  }, [scene]);
  const halos = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(scene.bulbs.flatMap((at) => [at.x, at.y - 0.13, at.z + 0.02])), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(scene.bulbs.length * 3), 3));
    return new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ size: 0.95, map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, sizeAttenuation: true }),
    );
  }, [scene, glow]);
  const flagMesh = useMemo(() => {
    const triangle = new THREE.Shape([new THREE.Vector2(-0.17, 0), new THREE.Vector2(0.17, 0), new THREE.Vector2(0, -0.42)]);
    const mesh = new THREE.InstancedMesh(new THREE.ShapeGeometry(triangle), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), scene.flags.length);
    scene.flags.forEach((_, i) => mesh.setColorAt(i, new THREE.Color(FLAG_COLOURS[i % FLAG_COLOURS.length])));
    return mesh;
  }, [scene]);

  const sway = useRef<THREE.Group>(null);
  const opened = useRef(0);
  const pointer = useRef(-10);
  const gl = useThree((state) => state.gl);
  const scratch = useMemo(() => ({ object: new THREE.Object3D(), warm: new THREE.Color(BULB), off: new THREE.Color('#3a3324'), color: new THREE.Color() }), []);

  // A resize rebuilds the wires but must not restart the opening: the lights come on once per visit.
  useEffect(() => {
    invalidate();
  }, [scene, invalidate]);

  // The stage lets every press through to the page under it, so the pointer is read from the window instead.
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      const inside = event.clientY >= rect.top - 80 && event.clientY <= rect.bottom + 160;
      pointer.current = inside ? ((event.clientX - rect.left) / rect.width) * 2 - 1 : -10;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [gl]);

  useFrame((state, delta) => {
    const dt = step(delta);
    opened.current += dt;
    const time = reduced ? 10 : opened.current;
    const pointerX = (pointer.current * viewport.width) / 2;
    const colours = halos.geometry.getAttribute('color') as THREE.BufferAttribute;
    scene.bulbs.forEach((at, i) => {
      const since = time - (0.35 + i * 0.07);
      const ignite = since <= 0 ? 0 : since < 0.08 ? 0.6 : since < 0.14 ? 0.15 : Math.min(1, 0.4 + since * 2.5);
      const flicker = reduced ? 1 : 0.86 + 0.14 * Math.sin(state.clock.elapsedTime * (1.3 + (i % 5) * 0.37) + i);
      const near = Math.max(0, 1 - Math.abs(at.x - pointerX) / 0.9);
      const level = ignite * flicker * (1 + near * 0.55);
      bulbMesh.setColorAt(i, scratch.color.copy(scratch.off).lerp(scratch.warm, Math.min(1, level)));
      colours.setXYZ(i, 1 * level * 0.85, 0.82 * level * 0.85, 0.5 * level * 0.85);
    });
    if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true;
    colours.needsUpdate = true;

    const flutterTime = reduced ? 0 : state.clock.elapsedTime;
    scene.flags.forEach((flag, i) => {
      scratch.object.position.copy(flag.at);
      scratch.object.rotation.set(Math.sin(flutterTime * 2.1 + i * 0.8) * 0.32, Math.sin(flutterTime * 1.3 + i) * 0.2, flag.tilt);
      scratch.object.updateMatrix();
      flagMesh.setMatrixAt(i, scratch.object.matrix);
    });
    flagMesh.instanceMatrix.needsUpdate = true;
    if (sway.current && !reduced) sway.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.035;
  });

  return (
    <>
      <ambientLight color="#7a86b8" intensity={0.75} />
      <pointLight position={[-span / 2, 1.6, 0.6]} color={BULB} intensity={5} distance={7} decay={1.5} />
      <pointLight position={[span / 2, 1.7, 0.6]} color={BULB} intensity={5} distance={7} decay={1.5} />
      <group ref={sway}>
        <mesh geometry={scene.lightsWire}>
          <meshStandardMaterial color="#0b0f1d" roughness={0.6} />
        </mesh>
        <mesh geometry={scene.buntingWire}>
          <meshStandardMaterial color="#0b0f1d" roughness={0.6} />
        </mesh>
        <primitive object={socketMesh} />
        <primitive object={bulbMesh} />
        <primitive object={halos} />
        <primitive object={flagMesh} />
      </group>
    </>
  );
}
