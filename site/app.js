"use strict";
const { themes, scenes } = window.gallery;
const byId = (id) => document.getElementById(id);
byId("case-study").href = `https://github.com/danielbuva/vscode-themes/blob/${window.gallery.ref}/docs/CASE-STUDY.md`;

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function readState() {
  const params = new URLSearchParams(location.search);
  const found = params.get("theme");
  const theme = Object.hasOwn(themes, found) ? found : Object.keys(themes)[0];
  const compare = params.get("compare");
  const scene = scenes.find((item) => item.id === params.get("scene")) ?? scenes[0];
  return { theme, compare: compare !== theme && Object.hasOwn(themes, compare) ? compare : "", scene: scene.id };
}

let state = readState();

function change(next) {
  if (JSON.stringify(state) === JSON.stringify(next)) return;
  state = next;
  const url = new URL(location.href);
  url.searchParams.set("theme", state.theme);
  if (state.compare) url.searchParams.set("compare", state.compare);
  else url.searchParams.delete("compare");
  url.searchParams.set("scene", state.scene);
  history.pushState(null, "", url);
  render();
}

function colorStrip(palette) {
  const strip = element("span", "strip");
  strip.setAttribute("aria-hidden", "true");
  for (const { color } of palette) {
    const chip = element("i");
    chip.style.backgroundColor = color;
    strip.append(chip);
  }
  return strip;
}

for (const [slug, theme] of Object.entries(themes)) {
  const choice = element("button", "choice");
  choice.type = "button";
  choice.dataset.theme = slug;
  choice.setAttribute("aria-label", `Select ${theme.label}, ${theme.pairing}`);
  const icon = element("img", "theme-icon");
  icon.src = theme.icon;
  icon.alt = "";
  icon.width = 50;
  icon.height = 50;
  const words = element("span", "choice-copy");
  words.append(element("span", "theme-name", theme.label), element("span", "pairing", theme.pairing));
  const mark = element("span", "choice-mark");
  mark.setAttribute("aria-hidden", "true");
  choice.append(icon, words, mark, colorStrip(theme.palette));
  choice.addEventListener("click", () => {
    change({ ...state, theme: slug, compare: slug === state.compare ? state.theme : state.compare });
  });
  byId("themes").append(choice);
}

for (const group of new Set(scenes.map((scene) => scene.group))) {
  const optgroup = element("optgroup");
  optgroup.label = group;
  for (const scene of scenes.filter((scene) => scene.group === group)) {
    optgroup.append(new Option(scene.label, scene.id));
  }
  byId("scene").append(optgroup);
}

function panel(slug, scene) {
  const theme = themes[slug];
  const article = element("article", "panel");
  article.setAttribute("aria-label", theme.label);
  const screenshot = element("figure", "screenshot");
  const full = element("a", "image-link");
  full.href = `captures/${slug}/${scene.id}.webp`;
  full.target = "_blank";
  full.rel = "noopener";
  full.setAttribute("aria-label", `Open full-size ${theme.label} ${scene.label} screenshot in a new tab`);
  const image = element("img", "capture");
  image.src = full.href;
  image.alt = `${theme.label} in VS Code. ${scene.detail}.`;
  image.width = 1440;
  image.height = 900;
  full.append(image);
  const caption = element("figcaption");
  const platforms = { darwin: "macOS", linux: "Linux", win32: "Windows" };
  const device = platforms[theme.renderer.platform] ?? theme.renderer.platform;
  const name = state.compare ? `${theme.label} · ` : "";
  caption.append(element("span", "", `${name}VS Code ${theme.renderer.version} · ${device}`));
  const fullText = element("a", "", "Full size");
  fullText.href = full.href;
  fullText.target = "_blank";
  fullText.rel = "noopener";
  fullText.setAttribute("aria-label", `Full-size ${theme.label} screenshot in a new tab`);
  caption.append(fullText);
  screenshot.append(full, caption);

  const details = element("div", "details");
  const heading = element("div", "theme-heading");
  heading.append(element("h3", "", theme.label), element("span", "base", theme.base));
  details.append(heading, element("p", "note", theme.note));
  const install = element("a", "install", `Install ${theme.label}`);
  install.href = theme.marketplace;
  details.append(install);
  const palette = element("div", "palette");
  palette.append(element("h4", "", "Palette"));
  const list = element("ul", "chips");
  for (const { label, key, color } of theme.palette) {
    const item = element("li");
    const chip = element("span", "swatch");
    chip.style.backgroundColor = color;
    chip.setAttribute("aria-hidden", "true");
    const name = element("span", "color-name", label);
    name.title = key;
    item.append(chip, name, element("code", "", color.toUpperCase()));
    list.append(item);
  }
  palette.append(list);
  details.append(palette);
  article.append(screenshot, details);
  return article;
}

function render() {
  const scene = scenes.find((entry) => entry.id === state.scene);
  byId("scene").value = state.scene;
  const compare = byId("compare");
  compare.replaceChildren(new Option("Off", ""));
  for (const [slug, theme] of Object.entries(themes)) {
    if (slug !== state.theme) compare.add(new Option(theme.label, slug));
  }
  compare.value = state.compare;
  for (const choice of byId("themes").children) {
    choice.setAttribute("aria-pressed", String(choice.dataset.theme === state.theme));
  }
  const panels = byId("panels");
  panels.classList.toggle("comparing", Boolean(state.compare));
  const visible = [state.theme, state.compare].filter(Boolean);
  panels.replaceChildren(...visible.map((slug) => panel(slug, scene)));
  const names = visible.map((slug) => themes[slug].label).join(" and ");
  byId("status").textContent = `Showing ${scene.label} in ${names}.`;
  document.title = `${names} · ${scene.label} · dani’s VS Code themes`;
}

byId("scene").addEventListener("change", (event) => change({ ...state, scene: event.target.value }));
byId("compare").addEventListener("change", (event) => change({ ...state, compare: event.target.value }));
addEventListener("popstate", () => { state = readState(); render(); });
render();
byId("gallery").hidden = false;
