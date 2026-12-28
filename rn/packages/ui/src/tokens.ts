// Design tokens shared by every target. Default follows DESIGN.md (Lango 3.0);
// hk-elderly follows docs/autoclass-lesson-rules.md and PRODUCT.md:
// text contrast at least 7:1, touch targets at least 64, larger type.
export type Variant = "default" | "hk-elderly" | "paper-collage" | "workplace";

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
  // Answer buttons, in order (A, B, C, D...), each with its text colour.
  options: { bg: string; fg: string }[];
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
  options: [
    { bg: "#15C4F8", fg: "#0B2540" },
    { bg: "#45C937", fg: "#0E2A0A" },
    { bg: "#C62828", fg: "#FFFFFF" },
    { bg: "#FF9F43", fg: "#3A1E00" },
    { bg: "#A1268E", fg: "#FFFFFF" },
    { bg: "#2D73B5", fg: "#FFFFFF" },
  ],
  font: { body: 17, title: 24, display: 40 },
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 40 },
  radius: { md: 12, lg: 20 },
  minTouch: 48,
};

const elderly: Tokens = {
  ...base,
  color: {
    ...base.color,
    // The plain light-blue page of the web's elderly look; the cards stay white for 7:1 text.
    page: "#EAF1FF",
    surface: "#FFFFFF",
    ink: "#1A1A1A",
    muted: "#333333",
    primary: "#46178F",
    selection: "#0B4F9C",
    // Darker than default so feedback text keeps 7:1 on white.
    correct: "#00564F",
    wrong: "#8E1B38",
  },
  // Dark fills with white text, each at least 7:1.
  options: [
    { bg: "#0B4F9C", fg: "#FFFFFF" },
    { bg: "#1D5E14", fg: "#FFFFFF" },
    { bg: "#9B1B30", fg: "#FFFFFF" },
    { bg: "#6B3F00", fg: "#FFFFFF" },
    { bg: "#46178F", fg: "#FFFFFF" },
    { bg: "#1A1A1A", fg: "#FFFFFF" },
  ],
  font: { body: 24, title: 32, display: 56 },
  minTouch: 64,
};

const paperCollage: Tokens = {
  ...base,
  color: {
    page: "#EEE0CD", surface: "#FFF6E8", ink: "#362E2A", muted: "#664E41",
    line: "#AD8F74", primary: "#275245", onPrimary: "#FFFFFF",
    correct: "#275245", wrong: "#963F32", selection: "#375C70",
  },
  options: [
    { bg: "#E3C48A", fg: "#362E2A" }, { bg: "#C4D3B6", fg: "#263C2C" },
    { bg: "#E6B4A4", fg: "#522C23" }, { bg: "#C1D2D7", fg: "#233A47" },
    { bg: "#DFC4AE", fg: "#362E2A" }, { bg: "#D3C9A9", fg: "#362E2A" },
  ],
  radius: { md: 5, lg: 10 },
  minTouch: 48,
};

// The lessons for adult learners (Autoclass.isAdultLesson): navy, cream and teal, as public/autoclass-ielts.css.
const workplace: Tokens = {
  ...base,
  color: {
    page: "#F4F2EA", surface: "#FFFFFF", ink: "#142E40", muted: "#48606C",
    line: "#CED9D6", primary: "#09695F", onPrimary: "#FFFFFF",
    correct: "#0B6B3C", wrong: "#9B2F2F", selection: "#142E40",
  },
  // A to D as on the big screen (core autoclass/look.ts OPTION_COLORS).
  options: [
    { bg: "#E838A8", fg: "#FFFFFF" },
    { bg: "#FFE566", fg: "#4B2E83" },
    { bg: "#5C3A9E", fg: "#FFFFFF" },
    { bg: "#45E0E8", fg: "#1A3D42" },
    ...base.options.slice(4),
  ],
  radius: { md: 10, lg: 16 },
};

export const TOKENS: Record<Variant, Tokens> = { default: base, "hk-elderly": elderly, "paper-collage": paperCollage, workplace };
