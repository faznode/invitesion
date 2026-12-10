import { Fraunces } from 'next/font/google';

/**
 * Family speaks in Fraunces with its soft axis turned up: a warm, round serif, like a handwritten name card. Only /family
 * imports this file. Not preloaded (AR-76): the build puts every world's face into stylesheets the other site pages load
 * too, and a preload then makes those pages fetch a face none of their text is drawn in. Without it a browser fetches
 * the file where text is set in the face, which is this world's page alone.
 */
export const familyType = Fraunces({ subsets: ['latin'], variable: '--font-world', axes: ['SOFT', 'opsz'], display: 'swap', preload: false });
