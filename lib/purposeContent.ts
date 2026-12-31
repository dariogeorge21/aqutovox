/**
 * Single editable content file for Section 6 (Purpose).
 */
export const PURPOSE_CONTENT = {
  opening: {
    headlineLine1: "Creativity with a purpose.",
    headlineLine2: "Technology with a mission.",
    body: "We believe creativity can communicate meaning and technology can open new possibilities. Our mission is to use both to create things that reflect our faith and point towards Christ.",
  },
  faith: {
    word: "Faith.",
    body: "Christ at the centre of everything we create.",
  },
  creativity: {
    word: "Creativity.",
    body: "Thoughtful design that speaks beyond appearance.",
  },
  technology: {
    word: "Technology.",
    body: "A tool to create, innovate and share.",
  },
  closing: {
    headline: "Everything for His glory.",
    ctaLabel: "Our Story",
    ctaHref: "/about",
  },
} as const;

export const PURPOSE_PANEL_WIDTHS_VW = {
  opening: 100,
  faith: 110,
  creativity: 130,
  technology: 140,
  closing: 100,
} as const;

export const PURPOSE_TOTAL_VW =
  PURPOSE_PANEL_WIDTHS_VW.opening +
  PURPOSE_PANEL_WIDTHS_VW.faith +
  PURPOSE_PANEL_WIDTHS_VW.creativity +
  PURPOSE_PANEL_WIDTHS_VW.technology +
  PURPOSE_PANEL_WIDTHS_VW.closing; // 580vw
