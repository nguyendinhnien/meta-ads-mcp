export const baseColors = [
  {
    name: "default",
    label: "Default",
    activeColor: {
      light: "oklch(0.48 0.21 264.06)",
      dark: "oklch(0.922 0 0)",
    },
  },
  {
    name: "kodama-grove",
    label: "Kodama Grove",
    activeColor: {
      light: "oklch(0.67 0.11 118.91)",
      dark: "oklch(0.68 0.06 132.45)",
    },
  },
  {
    name: "claude",
    label: "Claude",
    activeColor: {
      light: "oklch(0.56 0.13 43.00)",
      dark: "oklch(0.56 0.13 43.00)",
    },
  },
  {
    name: "twitter",
    label: "Twitter",
    activeColor: {
      light: "oklch(0.67 0.16 245)",
      dark: "oklch(0.67 0.16 245.01)",
    },
  },
] as const;

export type BaseColor = (typeof baseColors)[number];
