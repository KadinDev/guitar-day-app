import { createBox, createText, createTheme } from "@shopify/restyle";

const palette = {
  black: "#080D11",
  navy: "#0C1319",
  panel: "#121B23",
  raised: "#19242E",
  slate: "#2A3743",
  white: "#F4F6F8",
  silver: "#A9B5C2",
  gold: "#FFBF42",
  goldPressed: "#EBA632",
  blue: "#168BFF",
  blueDark: "#0C2946",
  green: "#39D474",
  red: "#FF8090",
  overlay: "#000000B3",
};

export const theme = createTheme({
  colors: {
    background: palette.black,
    navigation: palette.navy,
    surface: palette.panel,
    raised: palette.raised,
    border: palette.slate,
    text: palette.white,
    muted: palette.silver,
    primary: palette.gold,
    primaryPressed: palette.goldPressed,
    onPrimary: palette.black,
    accent: palette.blue,
    selected: palette.blueDark,
    success: palette.green,
    danger: palette.red,
    successSurface: "#102B21",
    dangerSurface: "#341C26",
    overlay: palette.overlay,
    transparent: "transparent",
  },
  spacing: { none: 0, xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 40 },
  borderRadii: { none: 0, sm: 8, md: 12, lg: 16, xl: 24, pill: 999 },
  textVariants: {
    defaults: { color: "text", fontSize: 15, lineHeight: 22 },
    display: { fontSize: 32, lineHeight: 38, fontWeight: "800", letterSpacing: -0.7 },
    title: { fontSize: 24, lineHeight: 30, fontWeight: "700", letterSpacing: -0.4 },
    heading: { fontSize: 18, lineHeight: 24, fontWeight: "700" },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
    body: { fontSize: 15, lineHeight: 22 },
    caption: { fontSize: 12, lineHeight: 17, color: "muted" },
    metric: { fontSize: 27, lineHeight: 32, fontWeight: "800", fontVariant: ["tabular-nums"] },
    button: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  },
});

export type Theme = typeof theme;
export type ThemeColor = keyof Theme["colors"];
export const Box = createBox<Theme>();
export const Text = createText<Theme>();
