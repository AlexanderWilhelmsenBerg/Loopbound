import theme from "../content/ui-theme.json";

const assets = import.meta.glob<string>("./art/menu/**/*.{png,webp,jpg,jpeg,ttf,otf,woff,woff2}", {
  eager: true,
  query: "?url",
  import: "default",
});

function asset(path: string) {
  return assets["./art/menu/" + path];
}

export const menuLogo = asset(theme.images.titleLogo);
export function navigationImage(id: keyof typeof theme.navigation) {
  return asset(theme.navigation[id]);
}

export function applyMenuTheme(root: HTMLElement) {
  for (const [name, color] of Object.entries(theme.palette)) {
    if (/^#[0-9a-f]{6}$/i.test(color)) root.style.setProperty("--" + name, color);
  }
  for (const [key, prop] of [["menuBackground", "--menu-art"], ["panelTexture", "--menu-panel"]] as const) {
    const url = asset(theme.images[key]);
    if (url) {
      const texture = "url(" + JSON.stringify(url) + ")";
      root.style.setProperty(prop, key === "menuBackground"
        ? "linear-gradient(180deg, #14121f22, #14121fd9), " + texture : texture);
    }
  }
  for (const [key, variable, fallback] of [
    ["heading", "--font", "Georgia, serif"],
    ["body", "--font-ui", "system-ui, sans-serif"],
  ] as const) {
    const url = asset(theme.fonts[key]);
    if (!url || typeof FontFace === "undefined") continue;
    const family = key === "heading" ? "Loopbound Heading" : "Loopbound Body";
    const face = new FontFace(family, "url(" + JSON.stringify(url) + ")");
    document.fonts.add(face);
    root.style.setProperty(variable, JSON.stringify(family) + ", " + fallback);
    void face.load().catch(() => root.style.removeProperty(variable));
  }
}
