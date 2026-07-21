import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadItaliana } from "@remotion/google-fonts/Italiana";

export const playfair = loadPlayfair("normal", { weights: ["400", "700", "900"], subsets: ["latin"] }).fontFamily;
export const playfairIt = loadPlayfair("italic", { weights: ["400", "700"], subsets: ["latin"] }).fontFamily;
export const inter = loadInter("normal", { weights: ["300", "400", "500", "700"], subsets: ["latin"] }).fontFamily;
export const italiana = loadItaliana("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
