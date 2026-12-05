---
name: Raka Alpiansyah Portfolio (v3 Lando Telemetry x Decathlon Tactile Fusion)
description: Dark-olive, warm-stone, and acid-lime kinetic engineering portfolio fusing Lando Norris telemetry choreography, Decathlon tactile physics, Habito spatial transitions, and isolated Three.js PBR WebGL
colors:
  stone: "#F2F2EC"
  olive: "#282B1E"
  obsidian: "#11120E"
  obsidian-elevated: "#161812"
  ink: "#11120E"
  ink-muted: "#4B4E3E"
  ink-light: "#F2F2EC"
  ink-light-muted: "#B6BAAB"
  acid-lime: "#D2FF00"
  acid-lime-muted: "#82A000"
typography:
  display:
    fontFamily: "\"Big Shoulders Display\", \"Inter Tight\", sans-serif"
    fontSize: "clamp(2.8rem, 8.8vw, 7.5rem)"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.02em"
  editorial:
    fontFamily: "\"Bodoni Moda\", Georgia, serif"
    fontStyle: "italic"
    fontWeight: 700
  body:
    fontFamily: "\"Inter Tight\", system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "\"JetBrains Mono\", monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    letterSpacing: "0.1em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "9999px"
spacing:
  sm: "16px"
  md: "32px"
  lg: "80px"
components:
  button-primary:
    backgroundColor: "{colors.acid-lime}"
    textColor: "{colors.obsidian}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
  button-secondary:
    backgroundColor: "{colors.olive}"
    textColor: "{colors.stone}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
---

# Design System: Raka Alpiansyah Portfolio (v2 Lando Telemetry)

## Overview

**Creative North Star: "Telemetry Motion & Editorial Precision"**

This design system structures Raka Alpiansyah's portfolio as a continuous kinetic motion narrative across Warm Stone (`#F2F2EC`), Deep Tactical Olive (`#282B1E`), Obsidian Dark (`#11120E`), and high-energy Acid Lime (`#D2FF00`). Seven alternating chapters maintain strict factual fidelity while delivering high-contrast editorial typography, floating telemetry vectors, and scroll-scrubbed spatial choreography across desktop and mobile.

Typography contrasts monumental condensed uppercase display lettering (`Big Shoulders Display`) with italic serif editorial accents (`Bodoni Moda`), crisp `Inter Tight` paragraphs, and tabular `JetBrains Mono` telemetry markers.

**Key Characteristics:**
- Alternating stone, tactical olive, obsidian dark, and acid-lime canvas zones (`#F2F2EC`, `#282B1E`, `#11120E`, `#D2FF00`)
- Text-only Hero kinetic ribbon canvas paired with a continuous document-spanning dual-masked SVG thread (`KineticThread`) synced 1:1 with viewport scroll position across outer page margins
- Editorial `Bodoni Moda` italic accents embedded inside ultra-condensed display headlines
- Keyboard-accessible controls, visible focus indicators, WCAG AA contrast across every state, and full `prefers-reduced-motion` parity

## Colors

One electric signal accent family (Acid Lime `#D2FF00`) paired with Deep Olive (`#282B1E`) activates neutral Warm Stone (`#F2F2EC`) and Pitch Obsidian (`#11120E`) canvases.

### Primary & Signal
- **Acid Lime** (`#D2FF00`): Primary high-visibility signal accent used on interactive CTA fills, `About` manifesto accents, active badge highlights, `Capabilities` active SVG brush underlines, `Process` monitor indicators, bottom `Contact` radial transition glow, and the outer `Footer` frame.
- **Deep Olive** (`#282B1E`): Structural brand canvas for the `About` manifesto, full-screen contour `Navbar` menu overlay, active `Process` phase card, signature card in `Experience`, and floating notched `Footer` container.
- **Olive Highlight** (`#82A000`): Muted accent token used for subtle borders and vector transitions.

### Neutral
- **Warm Stone** (`#F2F2EC`): Ground canvas for `Hero`, `Experience`, `Capabilities`, `Process`, and `Contact`; primary text ink on `#282B1E` and `#11120E` surfaces.
- **Obsidian Dark** (`#11120E`) & **Card Dark** (`#161812`): Pitch background for `Projects` Hall of Fame, sticky viewfinder bezel, `Contact` collapsible form container, and primary ink on `#F2F2EC` and `#D2FF00`.
- **Muted Stone** (`#4B4E3E`): Accessible secondary copy and metadata labels on Warm Stone (`7.5:1` WCAG AAA/AA pass).
- **Muted Olive Gray** (`#B6BAAB`): Secondary metadata and mono handles on Deep Olive and Obsidian surfaces (`> 7:1` contrast).

**The Acid-Lime Ink Rule.** Dark text (`#11120E` or `#282B1E`, `15.8:1` contrast) is ALWAYS used over `#D2FF00` Acid Lime backgrounds and glows. White or stone text (`#F2F2EC`) never sits directly on `#D2FF00`.

## Typography

**Display Font:** `Big Shoulders Display` (weights 700, 800, 900; uppercase; fallback `Inter Tight, sans-serif`)
**Editorial Accent Font:** `Bodoni Moda` (weight 700, italic, `.ln-serif`)
**Body Font:** `Inter Tight` (weights 400, 500, 600, 700; fallback `system-ui, sans-serif`)
**Label/Mono Font:** `JetBrains Mono` (weights 400, 500, 600; fallback `monospace`)

## Layout

Content lives inside a `1440px` maximum-width container (`px-4 sm:px-8`) with narrative chapter flow:
`Hero (light)` -> `About (dark olive)` -> `Experience (stone)` -> `Capabilities (stone)` -> `Projects (pitch dark)` -> `Process (stone)` -> `Contact (stone + bottom lime glow)` -> `Footer (acid lime outer + notched olive card)`.

Sticky and pinned desktop stages (`Hero`, desktop `Experience` horizontal timeline, desktop `Process` monitor) adapt cleanly below `1024px` into vertical flow without horizontal overflow (`0px` on desktop, tablet, and `390px` mobile).

## Elevation & Depth

Surfaces rely primarily on sharp canvas transitions, `1px` hairline borders (`border-[#282B1E]/15` on light, `border-[#F2F2EC]/15` on dark/olive), and selective Decathlon-inspired tactile offset shadows (`.dx-tactile-btn`, `.dx-tactile-btn-dark`, `.dx-sticker-badge`). Backdrop blur is strictly capped to one element: the fixed semi-transparent header bar.

All interactive and scroll choreography fuses `landonorris.com` + `decathlon-yeyeweller.index.studio` drivers through GSAP `ScrollTrigger` pinning/scrubbing (`ScrollTrigger.config({ ignoreMobileResize: true })`, `anticipatePin: 1`, `fastScrollEnd: true`, and one-shot header reveals) and `framer-motion` spring/scroll primitives (`layoutId`, `useScroll`, direct 1:1 `useTransform` without double-damping `useSpring` over Lenis, `whileInView`, `AnimatePresence`) paired with `CurvedTransition` arch-to-straight chapter crossfades, ScrollTrigger-synced theme shifts, vector `<clipPath>` `ResizeObserver`-guarded `KineticThread`, and static `ContourField` linework aligned with `prefers-reduced-motion` bypasses.

## Components

### Signature Motion & UI Modules
- **Preloader Curtain (`Preloader`):** `750ms` `#282B1E` opening curtain with `#D2FF00` `RA` monogram stroke draw sweeping smoothly upward (`translate3d(0, -100dvh, 0)`), skipped automatically under `prefers-reduced-motion` or repeated session visits.
- **Semi-Transparent Frosted Navbar (`Navbar`) & Floating Polaroid Pill (`FloatingQuickPill`):** Fixed single-line header (`backdrop-blur-md` capped strictly to 1 surface) with directional underline wipes (`.dx-dir-link`), Framer Motion `layoutId` active indicator (`#manifesto` maps seamlessly to `Projects`), `ID`/`EN` pill, Dark Olive elliptical visor menu overlay (`fetchpriority="low"` 2x2 thumbnails), plus a Decathlon-style `FloatingQuickPill` fanning out 2 mini polaroids at the top of the page and auto-hiding cleanly over Hero mobile, Projects, Contact, Footer, and open modals.
- **Full-Typography Hero (`Hero`) & Global Ink Trail (`CustomCursor`):** Single-column type stage with no portrait card. The plain mono role line sits above a monumental `RAKA ALPIANSYAH` headline whose letters ripple in a continuous GSAP sine wave (outer `.hero-wave-char`) and still fire the Decathlon `elastic.out` bounce on hover or tap (inner `.hero-elastic-char`). Line 2 pairs the serif verb with a spring-resizing Acid-Lime sticker ticker cycling 4 real stack words every 2.2s via Framer Motion `AnimatePresence`. `CustomCursor` renders a global quadratic-Bezier tapered Acid-Lime ink trail behind mouse movement across light/dark/accent canvases (halting its rAF loop at rest), while Hero's `<canvas>` maintains an autonomous right-side telemetry sweep clear of headline copy. The `BANDUNG, ID` and `06 LIVE SYSTEMS` stickers hop on a squash-and-stretch CSS loop (`prefers-reduced-motion` compliant), and bottom HUD padding clears the fixed `FloatingQuickPill` cleanly across tablet and desktop viewports.
- **Editorial Dark-Olive Manifesto (`About`):** Lando stepped `#D2FF00` / `#F2F2EC` rectangular block-wipe reveals across display headlines, double SVG scribble draw, scrubbed `#D2FF00` lead highlight, 4 verified credential count-ups, 2-column bio, and tilted Verified Channels card with `.dx-keycap-btn-dark`.
- **Track Record, Toolkit, Sticky Collage & Crossed Ribbons (`Experience` + `StickyCollage`):** Desktop (`>= 1024px`) pinned horizontal timeline ending in the Dark Olive signature card featuring Raka's cropped studio portrait (`./raka-portrait.webp`) and neon signature stroke vs mobile sticky scale-back stack, 16-technology Toolkit Inspector, Decathlon `LA COLLAB` sticky typography backdrop behind 9 staggered tilted polaroids scrubbing at independent GSAP parallax speeds (`public/galeri/01.jpg` through `09.jpg` real engineering, campus award, field-testing, mobile, and embedded IoT photographs), and crossed `-2deg`/`+2deg` full-bleed ribbons with velocity skew, hover pause, and offscreen pause.
- **Dual Split Track & Mobile Sticky Stack (`Capabilities`):** Asymmetric two-column capability switch on `md:`+ (`Systems & Backend` vs `AI & Intelligence`, opposing desktop scrub parallax, central animated `#cap-signal-spine` SVG) paired on mobile with segmented tabs, Framer Motion sticky scale-back cards, and tactile `.dx-keycap-btn` CTA.
- **Obsidian Works Showcase (`Projects` + `CaseStudyDrawer`):** Enters smoothly from `#F2F2EC` to `#11120E` via `CurvedTransition`, featuring the pinned Desktop Depth-Deck (`100dvh`-fitted with `lenisRef.current.scrollTo` navigation, opaque pre-overlap card reveals, `anticipatePin: 1`, and `fastScrollEnd: true`) and Mobile Sticky Stack showcasing updated visuals (`rehat-showcase.png`, `meeting-ai.jpg`, `agritrace-chain.jpg`, `plantvillage-ai.jpg`, `greenv-platform.jpg`, and `royale-essence.png`) connected to the shared native `<dialog closedby="any">` `CaseStudyDrawer`.
- **Sticky Curtain Viewfinder (`Process`), Contact Arc (`Contact`), & Perforated Ticket (`Footer`):** Sticky `4:5` / `16:9` viewfinder with scrubbed `clip-path` wipes (no hover/opacity CSS conflict or caption vertical snap) and `#282B1E` phase cards (`lenisRef` navigation); Warm Stone to `#E4F892` bottom glow with 4-card fanned arc separating Framer Motion scroll transforms from CSS hover transitions around the magnetic rotating contact disc and collapsible FormSubmit form; and a full-viewport Acid-Lime frame cradling the Dark-Olive ticket silhouette (`.dx-ticket-mask` + native GPU box-shadow without animated full-screen blur filters or wordmark stroke scaling, plus memoized `BandungClock`), Raka's studio portrait (`./raka-portrait.webp`, `object-[50%_18%]`) over outlined wordmark, `.dx-keycap-btn-dark` `BACK TO TOP`, and clean 1-line copyright bar.

## Do's and Don'ts

### Do:
- **Do** validate every color pair against WCAG AA before introducing new states or accents.
- **Do** keep backdrop blur restricted solely to the semi-transparent navbar (`1` element maximum).
- **Do** call `ScrollTrigger.refresh()` after font loading or language switches so `KineticThread` and pinned sections align cleanly.

### Don't:
- **Don't** place white or light-stone text on `#D2FF00` Acid Lime backgrounds.
- **Don't** add em-dashes, invented metrics, percentage skill bars, or multiple marquees on the page.
