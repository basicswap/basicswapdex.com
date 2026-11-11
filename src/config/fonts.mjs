// The site's two fonts: one sans family and one mono family.
//
// Both are npm packages, so fonts are self-hosted from node_modules: no
// request to Google or a CDN at build time or at runtime. Package versions
// are pinned in package-lock.json.
//
// To change a font, `npm i -D @fontsource-variable/<id>`, point SANS or MONO
// at it, and uninstall the old package.

import { fontProviders } from 'astro/config';

const SANS = { id: 'instrument-sans', name: 'Instrument Sans Variable', package: '@fontsource-variable/instrument-sans' };
const MONO = { id: 'jetbrains-mono', name: 'JetBrains Mono Variable', package: '@fontsource-variable/jetbrains-mono' };

// Only the Latin file of each family ships. Astro's npm provider would emit
// every subset without tagging which is which, so the preload could not be
// limited to Latin. Pointing the local provider at the one file fixes that:
// one preload, no wasted bytes. Characters outside Latin (rare on this
// English site) fall back to the metric-matched system font.
function family(font, cssVariable, fallbacks) {
  return {
    provider: fontProviders.local(),
    name: font.name,
    cssVariable,
    fallbacks,
    options: { variants: [{ src: [`${font.package}/files/${font.id}-latin-wght-normal.woff2`], style: 'normal' }] },
  };
}

/** The fonts Astro loads. */
export function fontFamilies() {
  return [
    family(SANS, '--font-sans', ['ui-sans-serif', 'system-ui', 'sans-serif']),
    family(MONO, '--font-mono', ['ui-monospace', 'monospace']),
  ];
}
