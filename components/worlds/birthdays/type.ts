import { Fredoka } from 'next/font/google';

/**
 * Birthdays speak in Fredoka: round, bouncy, the lettering on a balloon. Only /birthdays imports this file. Not
 * preloaded, for the reason `components/worlds/family/type.ts` gives (AR-76).
 */
export const birthdaysType = Fredoka({ subsets: ['latin'], variable: '--font-world', display: 'swap', preload: false });
