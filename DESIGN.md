---
name: ReForm
description: Calm movement awareness that helps people notice change in their own sets.
colors:
  ink: "#10241f"
  surface: "#f4f8f3"
  white: "#fcfdf9"
  lime: "#d8ff6e"
  teal: "#338f82"
  muted: "#5d716a"
  line: "#d6dfd9"
typography:
  display:
    fontFamily: "Avenir Next, SF Pro Display, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.3rem, 5.2vw, 4.75rem)"
    fontWeight: 850
    lineHeight: 0.9
    letterSpacing: "-0.045em"
  body:
    fontFamily: "Avenir Next, SF Pro Text, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Avenir Next, SF Pro Text, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 850
    letterSpacing: "0.1em"
rounded:
  sm: "12px"
  md: "16px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "24px"
  lg: "50px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "5px 6px 5px 21px"
    height: "50px"
---

# Design System: ReForm

## 1. Overview

**Creative North Star: “The quiet spotter.”**

ReForm feels like a calm observer in the room: present enough to make a useful movement change visible, quiet enough to let the person stay inside the set. The landing page uses a flat pale green surface, near-black typography, one bright lime action color, and a teal signal color. Real product screenshots carry the proof instead of decorative illustrations or dashboard theater.

The system is deliberately direct. It avoids competition, gamification, universal “perfect form,” excessive metrics, ornamental gradients, and motion that asks to be watched instead of helping the page be understood.

**Key Characteristics:**

- Flat, lightly tinted surfaces with bright lime actions.
- Large compact sans-serif display type and readable supporting copy.
- Real product imagery arranged in an asymmetric proof cluster.
- Motion used for one coordinated first impression and brief interaction feedback.

## 2. Colors

The palette is a restrained green system: deep ink for clarity, pale green for the quiet background, lime for action, and teal for observation and emphasis.

### Primary

- **Signal Lime** (#d8ff6e): Primary actions, sequence markers, and movement selection rows.
- **Observation Teal** (#338f82): Brand emphasis, kicker text, and secondary signal.

### Neutral

- **Deep Ink** (#10241f): Primary text and the process section.
- **Quiet Surface** (#f4f8f3): Landing background and light section surfaces.
- **Signal White** (#fcfdf9): Image frames and navigation surface.
- **Muted Ink** (#5d716a): Supporting copy and low-priority labels.
- **Soft Line** (#d6dfd9): Dividers and restrained borders.

### Named Rules

**The One Useful Cue Rule.** Lime and teal should point to an action or an observed change, never decorate every surface.

## 3. Typography

**Display Font:** Avenir Next, with SF Pro Display and system fallbacks.

**Body Font:** Avenir Next, with SF Pro Text and system fallbacks.

**Character:** One sans-serif family carries the system through weight, scale, and spacing contrast. Display type is compact and confident; body copy stays open and observational.

### Hierarchy

- **Display** (850, `clamp(3.3rem, 5.2vw, 4.75rem)`, `.9`): Landing hero statement.
- **Headline** (850, `clamp(2.5rem, 4.5vw, 4.25rem)`, `.95`): Major section headings.
- **Title** (850, `20px`): Ordered process steps and movement names.
- **Body** (400, `16px`, `1.5`): Supporting explanation, capped to readable line lengths.
- **Label** (850, `11px`, `.1em`, uppercase): One intentional landing kicker and short status labels.

### Named Rules

**The Clear Sentence Rule.** Headings should make one specific claim; labels should not multiply into section scaffolding.

## 4. Elevation

The landing page is flat by default. Depth comes from tonal contrast, borders, image framing, and the dark process section rather than large decorative shadows. Motion may briefly shift scale, blur, or crop to focus attention, but resting surfaces stay calm.

### Named Rules

**The Flat-By-Default Rule.** Keep the page grounded; reserve depth cues for product proof and interaction feedback.

## 5. Components

### Buttons

- **Shape:** Full pill (`999px`), with a compact circular arrow inset.
- **Primary:** Signal Lime background, deep ink text, `50px` height, `5px 6px 5px 21px` padding.
- **Hover / Focus:** Short ease-out lift and arrow translation; keyboard focus uses the shared teal focus ring.

### Cards / Containers

- **Corner Style:** Image frames and sections use `12px–16px`; only actions use full pills.
- **Background:** Signal White for product proof, Deep Ink for the ordered process, and Quiet Surface for the page.
- **Border:** One-pixel soft lines where framing improves legibility.
- **Internal Padding:** `24px–70px` depending on section scale.

### Navigation

- **Style:** A single compact pill navigation with ReForm identity and one “Start a set” action.
- **Motion:** No menu choreography; CTA feedback is quick and tactile.

### Signature Component: Product Proof Cluster

The hero pairs the real live-session screenshot with the form-score screenshot. The live-session frame establishes the product, while the smaller score frame overlaps it to connect movement observation with the next-set readout.

## 6. Do's and Don'ts

### Do:

- **Do** compare movement to the person’s own fresh baseline.
- **Do** keep copy calm, observant, and encouraging.
- **Do** use real product screenshots as the strongest visual proof.
- **Do** support strong contrast, keyboard access, status clarity, and reduced motion.
- **Do** use motion to reveal hierarchy or acknowledge interaction.

### Don't:

- **Don't** make ReForm feel like a gamified fitness app built around points, streaks, badges, or competitive pressure.
- **Don't** imply a universal perfect form standard.
- **Don't** use decorative gradients, grid backgrounds, or repeated card scaffolding.
- **Don't** animate every section or hide content behind a scroll-triggered reveal.
- **Don't** use color alone to communicate status.
