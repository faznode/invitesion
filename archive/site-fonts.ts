import { Gabarito, Plus_Jakarta_Sans } from 'next/font/google';

/**
 * Typefaces of the rebuilt platform. Declared here, not in the root layout, so only rebuilt routes preload them; issued
 * invitations and surfaces that have not been rebuilt keep the fonts their designs were made with.
 */
export const displayFont = Gabarito({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
export const uiFont = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-ui', display: 'swap' });
