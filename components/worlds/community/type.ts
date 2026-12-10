import { Bricolage_Grotesque } from 'next/font/google';

/**
 * Community speaks in Bricolage Grotesque at its narrowest: a hand-pasted festival poster. Only /community imports this
 * file. Not preloaded, for the reason `components/worlds/family/type.ts` gives (AR-76).
 */
export const communityType = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-world', axes: ['wdth', 'opsz'], display: 'swap', preload: false });
