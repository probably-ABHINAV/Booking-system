// Typefaces shared by the landing page and the owner dashboard.
import { Barlow, Bodoni_Moda } from "next/font/google";

const headline = Bodoni_Moda({ weight: "500", style: "italic", subsets: ["latin"], variable: "--font-headline" });
const text = Barlow({ weight: ["400", "600"], subsets: ["latin"], variable: "--font-text" });

export const brandFonts = `${headline.variable} ${text.variable}`;
