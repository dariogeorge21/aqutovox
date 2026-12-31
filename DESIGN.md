# AQUTOVOX — Design System & Section 1 Specification

Source: Stitch project **AQUTOVOX Editorial Header Design** (`3424795720416504474`), screens:
- `Header / Desktop / Top` (`1440 × 1024`)
- `Header / Desktop / Preview open` (`1440 × 1024`)
- `Header / Mobile / Top` (`390 × 884`)
- `Header / Mobile / Menu open` (`390 × 884`)

## Overview

AQUTOVOX is a Catholic creative label offering faith-inspired apparel and digital wallpapers. The visual language evokes a candlelit chapel at night: quiet, cinematic, reverent, and editorial. Surfaces are flat and solid with sharp square corners (`0px`), separated by deep color blocks and thin hairline rules rather than shadows or blur.

## Colors

| Token | Hex | Role |
| --- | --- | --- |
| `night` (`--color-night`, `candle-black`) | `#120D0B` | Primary dark background |
| `burgundy` (`--color-burgundy`) | `#681F35` | Announcement strip, desktop preview panel, mobile menu overlay |
| `cream` (`--color-cream`) | `#F7F2E9` | High-contrast editorial typography on dark/burgundy surfaces; button fill on hover/mobile |
| `gold` (`--color-gold`) | `#C8963E` | Single accent — structural 1px–2px rules, small square pixel marks, active link square, primary button outline |
| `mint` (`--color-mint`) | `#8DD8D0` | Reserved for later sections |
| `teal` (`--color-teal`) | `#164E50` | Reserved for later sections |

### Contrast Rules
- **Gold (`#C8963E`) is never used for text on cream (`#F7F2E9`).** Contrast is too low.
- Cream on night (`#120D0B`): ~17.4:1 (passes AAA).
- Cream on burgundy (`#681F35`): ~10.6:1 (passes AAA).
- Burgundy on cream (`#F7F2E9`): ~10.6:1 (passes AAA).
- All interactive text maintains at least `4.5:1` contrast.
- Color blending: each page section declares `data-theme`. As a section enters, `--bg` scrubs between theme colors over the gap between sections; `--fg` switches once at the contrast crossover point so text stays legible.

## Typography

Loaded via `next/font/google`:
- **Bodoni Moda** (`--font-bodoni-moda`): Editorial display titles (`display-xl`, `headline-lg`).
- **Hanken Grotesk** (`--font-hanken-grotesk`): Navigation, body copy, labels, and buttons.

Sentence case is used everywhere, with `0px` letter-spacing and a minimum text size of `13px`.

| Style | Font | Size | Line Height | Weight |
| --- | --- | --- | --- | --- |
| `display-xl` | Bodoni Moda | `96px` (76px below 1400px) | `104px` (`84px`) | `400` |
| `headline-lg` | Bodoni Moda | `40px` | `48px` | `400` |
| `headline-lg-mobile` | Bodoni Moda | `32px` | `38px` | `400` |
| `body-lg` | Hanken Grotesk | `18px` | `28px` | `400` |
| `body-md` | Hanken Grotesk | `15px` | `22px` | `400` |
| `body-sm` | Hanken Grotesk | `14px` | `20px` | `400` |
| `label-sm` | Hanken Grotesk | `13px` | `18px` | `400` |

## Spacing & Layout

- **Desktop breakpoint**: `>= 1025px` (1024px and below use the mobile header).
- **Side margins**: `64px` desktop, `20px` mobile.
- **Navigation link gap**: `36px`.
- **Announcement strip**: `36px` tall desktop (`Creativity with a purpose. Everything for His glory.`), `32px` tall mobile (`Everything for His glory.`).
- **Navigation row (at top)**: `88px` desktop, `64px` mobile, transparent.
- **Navigation row (scrolled > 80px)**: `64px` desktop, `56px` mobile, solid `var(--bg)`, strip collapsed, wordmark masked away leaving the symbol.
- **Desktop logo**: symbol `52px` tall + wordmark `18px` tall, `12px` gap.
- **Mobile logo**: symbol `40px` tall + wordmark `14px` tall, `10px` gap.
- **Desktop preview panel**: full-width burgundy `#681F35`, `420px` tall, 12-column grid (5 cols text left-padded `64px`, 7 cols full-bleed image right).
- **Touch targets**: at least `48px × 48px`.
- **Shapes**: `0px` border radius everywhere.

## Motion Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entering elements, reveals |
| `--ease-move` | `cubic-bezier(0.65, 0, 0.35, 1)` | Moves, collapses, layout transitions |
| `--duration-feedback` | `0.2s` | Hover/focus feedback, reduced-motion fades |
| `--duration-interface` | `0.5s` | Preview clip-path reveal, UI transitions |
| `--duration-scene` | `0.9s` | Opening sequence assembly |

## Prohibitions

No glass blur, drop shadows, orbs, rounded cards, gradients (outside the opening light sweep), icon libraries, emojis, arrows, or invented copy. All surfaces are flat and solid.

## Navigation Copy & Targets

| Label | Target | Preview Copy | Image |
| --- | --- | --- | --- |
| Apparel | `/#apparel` | "Wear what you believe." | CArlo artwork (placeholder until provided) |
| Accessories | `/#accessories` | "Coming soon." | Type only |
| Wallpapers | `/#wallpapers` | "Inspiration for your screens." | Adoration / chapel wallpaper |
| Our Story | `/about` | "Faith. Creativity. Technology." | Type only |
| Explore store | `/#apparel` | — | Magnetic outline button (desktop) / Cream filled button (mobile) |

Mobile menu footer tagline: `A Voice Proclaiming Christ.`

## Reverence Rule (Opening Sequence)

The monstrance symbol only ever assembles from scattered squares toward its resting form. Never explode, bend, spin, or distort it, and never pixelate the central Host. Play once per session (max 2.5s), skip on any click/key/scroll, skip if WebGL is unavailable or not ready within 0.8s, and skip entirely when `prefers-reduced-motion: reduce`.
