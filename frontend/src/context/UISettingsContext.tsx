import React, { createContext, useContext, useEffect, useState } from "react";

export type AccentKey = "avtoiq" | "emerald" | "ocean" | "violet" | "sage" | "amber" | "bw";
export type FontKey =
  | "jakarta"
  | "outfit"
  | "manrope"
  | "space"
  | "rubik"
  | "nunito"
  | "poppins"
  | "inter"
  | "dmsans"
  | "montserrat"
  | "raleway"
  | "merriweather";
export type CardStyle =
  | "modern"
  | "glass"
  | "neon"
  | "classic"
  | "bw"
  | "nordic"
  | "sunset"
  | "midnight"
  | "aurora"
  | "coffee"
  | "sagepaper"
  | "oceanic";
export type ExamLayout = "split" | "split-left" | "bottom" | "focused";
export type NavPosition = "top" | "sidebar" | "floating";
export type CardRadius = "rounded" | "medium" | "sharp";
export type HomeOrder = "classic" | "practice-first";

const ACCENT_PALETTES: Record<AccentKey, Record<string, string>> = {
  avtoiq: {
    "--brand-50": "239 246 255",
    "--brand-100": "219 234 254",
    "--brand-200": "191 219 254",
    "--brand-300": "147 197 253",
    "--brand-400": "34 211 238",
    "--brand-500": "37 99 235",
    "--brand-600": "29 78 216",
    "--brand-700": "30 64 175",
    "--brand-800": "30 58 138",
    "--brand-900": "16 27 53",
    "--brand-950": "9 17 36",
  },
  emerald: {
    "--brand-50": "236 253 245",
    "--brand-100": "209 250 229",
    "--brand-200": "167 243 208",
    "--brand-300": "110 231 183",
    "--brand-400": "52 211 153",
    "--brand-500": "16 185 129",
    "--brand-600": "5 150 105",
    "--brand-700": "4 120 87",
    "--brand-800": "6 95 70",
    "--brand-900": "6 78 59",
    "--brand-950": "2 44 34",
  },
  ocean: {
    "--brand-50": "239 246 255",
    "--brand-100": "219 234 254",
    "--brand-200": "191 219 254",
    "--brand-300": "147 197 253",
    "--brand-400": "96 165 250",
    "--brand-500": "59 130 246",
    "--brand-600": "37 99 235",
    "--brand-700": "29 78 216",
    "--brand-800": "30 64 175",
    "--brand-900": "30 58 138",
    "--brand-950": "23 37 84",
  },
  violet: {
    "--brand-50": "245 243 255",
    "--brand-100": "237 233 254",
    "--brand-200": "221 214 254",
    "--brand-300": "196 181 253",
    "--brand-400": "167 139 250",
    "--brand-500": "139 92 246",
    "--brand-600": "124 58 237",
    "--brand-700": "109 40 217",
    "--brand-800": "91 33 182",
    "--brand-900": "76 29 149",
    "--brand-950": "46 16 101",
  },
  sage: {
    "--brand-50": "242 247 245",
    "--brand-100": "221 235 229",
    "--brand-200": "188 215 204",
    "--brand-300": "146 188 171",
    "--brand-400": "106 158 138",
    "--brand-500": "74 128 109",
    "--brand-600": "58 103 87",
    "--brand-700": "47 83 71",
    "--brand-800": "40 67 58",
    "--brand-900": "33 55 48",
    "--brand-950": "18 32 28",
  },
  amber: {
    "--brand-50": "255 251 235",
    "--brand-100": "254 243 199",
    "--brand-200": "253 230 138",
    "--brand-300": "252 211 77",
    "--brand-400": "251 191 36",
    "--brand-500": "245 158 11",
    "--brand-600": "217 119 6",
    "--brand-700": "180 83 9",
    "--brand-800": "146 64 14",
    "--brand-900": "120 53 15",
    "--brand-950": "69 26 3",
  },
  bw: {
    "--brand-50": "250 250 250",
    "--brand-100": "244 244 245",
    "--brand-200": "228 228 231",
    "--brand-300": "212 212 216",
    "--brand-400": "161 161 170",
    "--brand-500": "113 113 122",
    "--brand-600": "39 39 42",
    "--brand-700": "24 24 27",
    "--brand-800": "24 24 27",
    "--brand-900": "9 9 11",
    "--brand-950": "9 9 11",
  },
};

const FONT_MAP: Record<FontKey, { body: string; display: string }> = {
  jakarta: { body: "'Inter'", display: "'Plus Jakarta Sans'" },
  outfit: { body: "'Outfit'", display: "'Outfit'" },
  manrope: { body: "'Manrope'", display: "'Manrope'" },
  space: { body: "'Inter'", display: "'Space Grotesk'" },
  rubik: { body: "'Rubik'", display: "'Rubik'" },
  nunito: { body: "'Nunito'", display: "'Nunito'" },
  poppins: { body: "'Poppins'", display: "'Poppins'" },
  inter: { body: "'Inter'", display: "'Inter'" },
  dmsans: { body: "'DM Sans'", display: "'DM Sans'" },
  montserrat: { body: "'Inter'", display: "'Montserrat'" },
  raleway: { body: "'Inter'", display: "'Raleway'" },
  merriweather: { body: "'Inter'", display: "'Merriweather'" },
};

interface UISettingsState {
  accent: AccentKey;
  fontFamily: FontKey;
  cardStyle: CardStyle;
  examLayout: ExamLayout;
  navPosition: NavPosition;
  cardRadius: CardRadius;
  homeOrder: HomeOrder;
}

interface UISettingsContextValue extends UISettingsState {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  setAccent: (a: AccentKey) => void;
  setFontFamily: (f: FontKey) => void;
  setCardStyle: (c: CardStyle) => void;
  setExamLayout: (l: ExamLayout) => void;
  setNavPosition: (p: NavPosition) => void;
  setCardRadius: (r: CardRadius) => void;
  setHomeOrder: (o: HomeOrder) => void;
  resetDefaults: () => void;
}

const DEFAULTS: UISettingsState = {
  accent: "avtoiq",
  fontFamily: "jakarta",
  cardStyle: "modern",
  examLayout: "split",
  navPosition: "top",
  cardRadius: "rounded",
  homeOrder: "classic",
};

const UISettingsContext = createContext<UISettingsContextValue | undefined>(undefined);

function applyToDOM(state: UISettingsState) {
  const root = document.documentElement;
  const palette = ACCENT_PALETTES[state.accent] || ACCENT_PALETTES.avtoiq;
  for (const [k, v] of Object.entries(palette)) {
    root.style.setProperty(k, v);
  }
  const font = FONT_MAP[state.fontFamily] || FONT_MAP.jakarta;
  root.style.setProperty("--font-body", font.body);
  root.style.setProperty("--font-display", font.display);
    root.setAttribute("data-ui-style", state.cardStyle);
  root.setAttribute("data-accent", state.accent);
  root.setAttribute("data-card-radius", state.cardRadius);
}

export function UISettingsProvider({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [state, setState] = useState<UISettingsState>(() => {
    try {
      const saved = localStorage.getItem("avtoiq_ui_settings_v2");
      if (saved) return { ...DEFAULTS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULTS;
  });

  useEffect(() => {
    applyToDOM(state);
    localStorage.setItem("avtoiq_ui_settings_v2", JSON.stringify(state));
  }, [state]);

  const update = (patch: Partial<UISettingsState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      applyToDOM(next);
      return next;
    });
  };

  return (
    <UISettingsContext.Provider
      value={{
        ...state,
        drawerOpen,
        setDrawerOpen,
        setAccent: (accent) => update({ accent }),
        setFontFamily: (fontFamily) => update({ fontFamily }),
        setCardStyle: (cardStyle) => {
          if (cardStyle === "bw") {
            update({ cardStyle, accent: "bw" });
          } else {
            update({ cardStyle });
          }
        },
        setExamLayout: (examLayout) => update({ examLayout }),
        setNavPosition: (navPosition) => update({ navPosition }),
        setCardRadius: (cardRadius) => update({ cardRadius }),
        setHomeOrder: (homeOrder) => update({ homeOrder }),
        resetDefaults: () => {
          setState(DEFAULTS);
          applyToDOM(DEFAULTS);
        },
      }}
    >
      {children}
    </UISettingsContext.Provider>
  );
}

export function useUISettings() {
  const ctx = useContext(UISettingsContext);
  if (!ctx) throw new Error("useUISettings must be used inside UISettingsProvider");
  return ctx;
}
