// The copy is hand-written. Colors, extension IDs and artwork come from the extensions.
export const themes = {
  nya: {
    pairing: "Plum & pink",
    note: "Hot pink frames a deep plum editor. Bold keywords give the soft pink syntax its rhythm.",
  },
  danica: {
    pairing: "Grape & lime",
    note: "Danica’s grape-and-lime theme tucks its punctuation into the background. Calls light up in green and numbers in orange.",
  },
  laurent: {
    pairing: "Vivid, minus blue",
    note: "A near-black frame leaves the color to the code. Lavender takes the place of blue, alongside amber, teal and pink.",
  },
  "cute-theme": {
    pairing: "Candy on gray",
    note: "Dani’s first theme wears a butter-yellow tab, a green tab strip and candy-bright syntax on soft gray.",
  },
};

// These keys are the scene names emitted by tools/shoot.mjs.
export const scenes = [
  { id: "overview", label: "Workbench", group: "Workspace", detail: "TypeScript with the Explorer, Git decorations and Problems panel" },
  { id: "semantic", label: "Token inspector", group: "Workspace", detail: "The semantic parameter type and TextMate scopes of a TypeScript method parameter" },
  { id: "terminal", label: "Terminal", group: "Workspace", detail: "A shell script and the integrated terminal’s ANSI color samples" },
  { id: "diff", label: "Git diff", group: "Workspace", detail: "Side-by-side additions and deletions in the TypeScript fixture" },
  { id: "palette", label: "Command palette", group: "Workspace", detail: "The command palette filtered to color theme commands" },
  { id: "search", label: "Search", group: "Workspace", detail: "Search results and matching text in the editor" },
  { id: "settings", label: "Settings", group: "Workspace", detail: "The settings editor and its form controls" },
  { id: "lang-palette_ts", label: "TypeScript", group: "Source code", detail: "palette.ts with built-in TypeScript language support" },
  { id: "lang-component_tsx", label: "TSX", group: "Source code", detail: "JSX markup, TypeScript types and component props" },
  { id: "lang-palette_py", label: "Python", group: "Source code", detail: "Python imports, decorators and type annotations" },
  { id: "lang-palette_rs", label: "Rust", group: "Source code", detail: "Rust structs, lifetimes and trait implementations" },
  { id: "lang-styles_css", label: "CSS", group: "Source code", detail: "CSS selectors, properties and values" },
];

export function capturePath(slug, scene) {
  if (scene === "overview") return `themes/${slug}/screenshots/overview.webp`;
  return `site/captures/${slug}/${scene}.webp`;
}
