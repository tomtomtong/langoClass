// Design tokens shared by every target. Default follows DESIGN.md (Lango 3.0);
// hk-elderly follows docs/autoclass-lesson-rules.md and PRODUCT.md:
// text contrast at least 7:1, touch targets at least 64, larger type.
export type Variant = "default" | "hk-elderly";

export type Tokens = {
  color: {
    page: string;
    surface: string;
    ink: string;
    muted: string;
    line: string;
    primary: string;
    onPrimary: string;
    correct: string;
    wrong: string;
    selection: string;
  };
  font: { body: number; title: number; display: number };
  space: { xs: number; sm: number; md: number; lg: number; xl: number };
  radius: { md: number; lg: number };
  minTouch: number;
};

const base: Tokens = {
  color: {
    page: "#EAF1FF",
    surface: "#FFFDF8",
    ink: "#344356",
    muted: "#526579",
    line: "#C8D5E6",
    primary: "#A1268E",
    onPrimary: "#FFFFFF",
    correct: "#007F78",
    wrong: "#B92D4F",
    selection: "#2D73B5",
  },
  font: { body: 17, title: 24, display: 40 },
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 40 },
  radius: { md: 12, lg: 20 },
  minTouch: 48,
};

const elderly: Tokens = {
  ...base,
  color: {
    ...base.color,
    page: "#FFFFFF",
    surface: "#FFFFFF",
    ink: "#1A1A1A",
    muted: "#333333",
    primary: "#46178F",
    selection: "#0B4F9C",
    // Darker than default so feedback text keeps 7:1 on white.
    correct: "#00564F",
    wrong: "#8E1B38",
  },
  font: { body: 24, title: 32, display: 56 },
  minTouch: 64,
};

export const TOKENS: Record<Variant, Tokens> = { default: base, "hk-elderly": elderly };
