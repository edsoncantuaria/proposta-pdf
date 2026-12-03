// GERADO por scripts/gen-tokens.mjs a partir de design/tokens.json. Não edite.
export const palettes = {
  "papel": {
    "page": "#FBF9F2",
    "ink": "#1E1A10",
    "muted": "#6B6450",
    "line": "#E1DAC4",
    "accent": "#F2C230",
    "accentInk": "#231B00",
    "cover": "#FBF9F2",
    "coverInk": "#1E1A10"
  },
  "tinta": {
    "page": "#FBF9F2",
    "ink": "#1E1A10",
    "muted": "#6B6450",
    "line": "#E1DAC4",
    "accent": "#F2C230",
    "accentInk": "#231B00",
    "cover": "#1E1A10",
    "coverInk": "#FBF9F2"
  }
} as const;
export type PaletteName = keyof typeof palettes;
export const brand = {
  "primary": "#F2C230",
  "ink": "#1E1A10"
} as const;
