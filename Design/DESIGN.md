---
name: Industrial Precision System
colors:
  surface: '#131314'
  surface-dim: '#131314'
  surface-bright: '#3a393a'
  surface-container-lowest: '#0e0e0f'
  surface-container-low: '#1c1b1c'
  surface-container: '#201f20'
  surface-container-high: '#2a2a2b'
  surface-container-highest: '#353436'
  on-surface: '#e5e2e3'
  on-surface-variant: '#cac3da'
  inverse-surface: '#e5e2e3'
  inverse-on-surface: '#313031'
  outline: '#938ea3'
  outline-variant: '#484457'
  surface-tint: '#cabeff'
  primary: '#cabeff'
  on-primary: '#32009a'
  primary-container: '#5800ff'
  on-primary-container: '#cfc4ff'
  inverse-primary: '#6128ff'
  secondary: '#f5fff2'
  on-secondary: '#003919'
  secondary-container: '#36ff8b'
  on-secondary-container: '#007238'
  tertiary: '#c8c6cb'
  on-tertiary: '#303034'
  tertiary-container: '#56565a'
  on-tertiary-container: '#cdcbd0'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e6deff'
  primary-fixed-dim: '#cabeff'
  on-primary-fixed: '#1c0062'
  on-primary-fixed-variant: '#4800d6'
  secondary-fixed: '#61ff97'
  secondary-fixed-dim: '#00e476'
  on-secondary-fixed: '#00210c'
  on-secondary-fixed-variant: '#005227'
  tertiary-fixed: '#e4e1e7'
  tertiary-fixed-dim: '#c8c6cb'
  on-tertiary-fixed: '#1b1b1f'
  on-tertiary-fixed-variant: '#47464b'
  background: '#131314'
  on-background: '#e5e2e3'
  surface-variant: '#353436'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: 0.01em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  technical-data:
    fontFamily: Consolas
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  technical-label:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.08em
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  gutter: 1px
---

## Brand & Style

This design system is engineered for power users who prioritize efficiency and technical transparency over visual softness. The brand personality is rooted in **Industrial Precision**, evoking the feeling of a high-end physical workstation or laboratory instrument. It avoids the "consumer-grade" friendliness of modern web apps in favor of a utilitarian, dense, and hyper-organized aesthetic.

The style is a hybrid of **Structural Minimalism** and **Technical Brutalism**. It relies on a strict internal logic of borders and grids rather than shadows or depth to communicate hierarchy. Every pixel is intentional, every line is sharp, and every interaction feels like operating a piece of high-frequency hardware.

## Colors

The palette is built on a foundation of **Deep Obsidian (#0A0A0B)** for the primary application background, ensuring maximum contrast for technical data. **Slate Charcoal (#161618)** is used for surface elevations, providing a subtle tonal shift for panels and sidebars.

- **Electric Indigo (#5800FF):** Used sparingly for primary actions, selection states, and brand-identifying accents. It represents the "energy" of the data flow.
- **Emerald (#00FF85):** Reserved strictly for "Success" states, active download progress, and completed tasks.
- **Borders & Dividers:** Use a refined **Slate Grey (#2E2E32)** to define the architecture. 

The color application must be disciplined: use color only to indicate status or focus, never for decoration.

## Typography

This design system utilizes a dual-font strategy to separate UI controls from technical output. 

1. **Inter:** Handles the primary interface—navigation, button labels, and headers. It provides the necessary clarity and legibility for a high-density environment.
2. **Consolas:** Employed for all dynamic data, including file sizes, transfer speeds, ETA, and logs. This monospaced choice ensures that numerical values do not shift horizontally as they update, maintaining the "industrial instrument" feel.

Typography should favor smaller sizes (11px to 14px) to support a high-density information display.

## Layout & Spacing

The layout follows a **Rigid Grid** philosophy. Information is packed tightly to minimize eye travel, using a base 4px unit for spacing. 

- **Density:** High. Vertical padding in lists and tables should be kept to the minimum required for legibility.
- **Borders as Dividers:** Use 1px borders (#2E2E32) instead of whitespace to separate logical sections. The application should feel like a single cohesive grid of data cells.
- **Structure:** A fixed-width sidebar for categories (Downloading, Seeding, Completed) paired with a fluid multi-column technical table for the main content area.

## Elevation & Depth

Elevation is conveyed through **Tonal Layering** and **Border Weight** rather than shadows. In this design system, shadows are almost entirely eliminated to maintain a flat, professional aesthetic.

1. **Level 0 (Background):** Deep Obsidian (#0A0A0B).
2. **Level 1 (Panels):** Slate Charcoal (#161618) with a 1px Slate Grey border.
3. **Level 2 (Popovers/Modals):** A slightly lighter charcoal (#1C1C1E) with a more prominent 1px border (#3A3A3E).

Active states or "focused" elements use a 1px Electric Indigo border to pull the element forward in the user's visual hierarchy.

## Shapes

The shape language of this design system is strictly **Rectilinear**. 

- **Corner Radius:** 0px across all elements (buttons, inputs, cards, progress bars). 
- **Rationale:** Sharp corners reinforce the industrial, high-precision nature of the tool. It suggests a professional environment where aesthetics are a byproduct of engineering efficiency.

## Components

### Buttons
Buttons are strictly rectangular with 1px borders. Primary buttons use an Electric Indigo background with white text. Secondary buttons use a transparent background with a Slate Grey border, turning Electric Indigo only on hover.

### Progress Bars
Progress bars must be sharp-edged. The "track" is the Deep Obsidian background, and the "fill" is Emerald. For interrupted or stalled downloads, the fill shifts to a muted Slate Grey. No gradients or rounded ends.

### Data Tables
The core of the application. Columns must be resizable with visible 1px vertical dividers. Technical data (Speeds, Sizes) must use the `technical-data` (Consolas) typography style, right-aligned for easy numerical comparison.

### Status Indicators
Small, square pips (4px x 4px) are used for status. Emerald for active, Electric Indigo for queued, and a subtle Grey for paused.

### Input Fields
Inputs are inset with a 1px border. When focused, the border changes to Electric Indigo. Use Consolas for the text within inputs to maintain technical consistency.

### Tabs
Tabs are indicated by a top or bottom 2px Electric Indigo border on the active item, with no background change, maintaining the "grid" look of the overall UI.