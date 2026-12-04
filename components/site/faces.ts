import { Bricolage_Grotesque, Fraunces, Fredoka } from 'next/font/google';
import type { DnaFace } from '@/lib/catalog/dna';

/*
 * The occasions' own display faces, for pages that show several worlds side by side (the homepage hero and its
 * occasions index). None is preloaded: the hero's headline is in the platform face, so these arrive after the first
 * paint and swap in. Each world page loads its own face separately (`components/worlds/<world>/type.ts`).
 */
const fredoka = Fredoka({ subsets: ['latin'], weight: ['600'], variable: '--face-fredoka', display: 'swap', preload: false });
const fraunces = Fraunces({ subsets: ['latin'], axes: ['SOFT', 'opsz'], variable: '--face-fraunces', display: 'swap', preload: false });
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], axes: ['wdth', 'opsz'], variable: '--face-bricolage', display: 'swap', preload: false });

/** Put on an ancestor of anything that sets type in an occasion's face. */
export const occasionFaces = `${fredoka.variable} ${fraunces.variable} ${bricolage.variable}`;

/** The custom property each face is reachable through. Cormorant and Jakarta are the root layout's. */
export const FACE_VAR: Record<DnaFace['family'], `--${string}`> = {
  cormorant: '--font-cormorant',
  jakarta: '--font-jakarta',
  fredoka: '--face-fredoka',
  fraunces: '--face-fraunces',
  bricolage: '--face-bricolage',
};
