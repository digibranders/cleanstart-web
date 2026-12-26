/// <reference path="../woff2.d.ts" />
import { preload } from "react-dom";

import "../../../../packages/fonts/fonts.css";
import manropeLatin from "../../../../packages/fonts/files/manrope-latin.woff2";
import soraLatin from "../../../../packages/fonts/files/sora-latin.woff2";

/**
 * Loads the shared font rules and preloads the two files every page draws with.
 * JetBrains Mono (code blocks) and the other alphabets load when a page uses them.
 */
export function SiteFonts(): null {
  for (const href of [soraLatin, manropeLatin]) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "" });
  }
  return null;
}
