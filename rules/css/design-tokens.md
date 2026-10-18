# CSS Design Tokens & Styling Architecture

> **Scope:** Design Tokens, Color Palette, Z-Index Stratification, Responsive Layouts, and Motion Standards.  
> **Harness:** ECC (Everything Claude Code) / Antigravity Autonomous Architecture  
> **Status:** Active & Enforced  

---

## 1. Design Token System (Custom Properties)

All styling in this portfolio is anchored to the luxury dark void architectural palette. **Hardcoded hex codes, arbitrary rgba values, or rogue font families are strictly prohibited** in component and utility rules.

### Canonical Token Dictionary (`style.css`):

```css
:root {
  /* Atmosphere & Surfaces */
  --bg-void: #06070a;                      /* Void museum atmosphere */
  --bg-card: rgba(12, 15, 24, 0.84);       /* Frosted glass cards */
  --bg-card-border: rgba(212, 175, 55, 0.28); /* Gold accented borders */
  --border-subtle: rgba(255, 255, 255, 0.08); /* Secondary structural borders */

  /* Gold Luxury Accents */
  --gold-primary: #d4af37;                 /* Classical museum gold */
  --gold-bright: #fbbf24;                  /* Active state & focal glow */
  --gold-glow: rgba(212, 175, 55, 0.35);   /* Emissive highlights */

  /* Curatorial Typography */
  --text-primary: #f8fafc;                 /* Main titles & high-contrast body */
  --text-muted: #94a3b8;                   /* Subtitles & metadata */
  --text-dim: #64748b;                     /* Inactive tags & subtle footnotes */

  /* Font Families */
  --font-serif: 'Cinzel', Georgia, serif;  /* Architectural headlines & monograms */
  --font-mono: 'Space Grotesk', monospace; /* Exhibition numbering & telemetry */
  --font-sans: 'Inter', system-ui, sans-serif; /* Body copy & curatorial dossier */
}
```

### Rule of Usage:
- If a new color or token is needed, it must first be declared in `:root` with semantic naming.
- Never write `color: #d4af37;` directly; write `color: var(--gold-primary);`.

---

## 2. Z-Index Stratification Scale

To prevent stacking context conflicts between the 3D WebGL canvas, HUD overlays, dossiers, and custom cursors, the project uses a fixed strata hierarchy:

| Strata Level | Z-Index Value | Layer Purpose | Elements |
| :--- | :--- | :--- | :--- |
| **Canvas** | `1` | WebGL 3D Scene | `#webgl-container` |
| **Background Decors** | `5` | Grid lines, ambient vignettes | Ambient light cones, decorative lines |
| **HUD & Controls** | `10 – 20` | Fixed navigation & buttons | `#hud-header`, `#hud-controls`, audio toggle |
| **Progress Scrub** | `30` | Scrub rail & gallery index | `#progress-rail`, scroll progress thumb |
| **Curatorial Dossier**| `100` | Project detail overlays & modals | `#curatorial-dossier`, backdrop blur overlay |
| **Toast & Alerts** | `500` | Audio status or system messages | Notification pill, copy confirmations |
| **Luxury Cursor** | `9999` | Custom smooth pointer ring & dot | `#cursor-dot`, `#cursor-ring` |

### Prohibitions:
- **NO arbitrary z-indices**: Never use values like `z-index: 999` or `z-index: 999999`. Stick strictly to the defined strata.
- Cursor elements must always maintain highest priority (`9999`) and have `pointer-events: none;`.

---

## 3. Accessibility & Motion Preferences (`prefers-reduced-motion`)

For users with vestibular disorders or motion sensitivity, visual comfort is paramount. The 3D camera travel and GSAP transitions must adapt seamlessly.

### Required CSS Block:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }

  /* Disable pulsing halos and continuous rotation */
  .hud-audio-ring,
  .plinth-glow,
  .spinner {
    animation: none !important;
    transform: none !important;
  }

  /* Instant reveal for dossier modal */
  #curatorial-dossier {
    transition: opacity 0.05s ease-out !important;
    transform: none !important;
  }
}
```

### JavaScript Sync Contract:
In `main.js`, check `window.matchMedia('(prefers-reduced-motion: reduce)').matches`. When true:
- Set camera transition durations in GSAP to `0.1s` instead of multi-second swoops.
- Disable automated auto-tour rotation.

---

## 4. Hardware Acceleration & 60 FPS Guardrails

1. **Composite-Only Animations**: Animate ONLY `transform` (`translate3d`, `scale3d`) and `opacity`. Never animate `top`, `left`, `bottom`, `right`, `width`, or `height`.
2. **Backdrop Filter Fallback**: Always provide a solid fallback background for older browsers or low-power modes:
   ```css
   .glass-card {
     background-color: rgba(12, 15, 24, 0.95); /* Fallback */
   }
   @supports (backdrop-filter: blur(12px)) {
     .glass-card {
       background-color: var(--bg-card);
       backdrop-filter: blur(12px);
       -webkit-backdrop-filter: blur(12px);
     }
   }
   ```
3. **Touch Targets**: All mobile interactive buttons must have a minimum hit area of `44px × 44px`.
