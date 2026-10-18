---
name: accessibility-check-loop
description: Comprehensive audit loop for WCAG 2.2 AA compliance, keyboard tab navigation, aria-live announcements for WebGL state changes, modal focus traps, and reduced motion verification.
version: 1.0.0
---

# Accessibility (A11y) & WCAG 2.2 AA Check Loop

> **Skill Type:** Verification & Audit Guide  
> **Target Stack:** HTML5 Semantic Architecture, Vanilla ES6+ JavaScript, CSS Motion Queries  
> **Compliance Target:** WCAG 2.2 Level AA  

---

## 1. Keyboard Operability & Tab Sequence

A WebGL 3D canvas is inherently opaque to screen readers and keyboard cursors. The surrounding DOM HUD, progress rail, and curatorial dossier must provide 100% keyboard accessibility.

### Rules:
1. **Roving Tabindex for Exhibit Navigation**:
   - Keyboard users must be able to cycle through exhibits using `ArrowUp` / `ArrowDown` or `ArrowLeft` / `ArrowRight`.
   - Pressing `Enter` or `Space` on an exhibit button triggers the camera glide to that plinth.
2. **Visible Focus Rings (`:focus-visible`)**:
   - Never suppress outline without providing an explicit replacement.
   ```css
   :focus-visible {
     outline: 2px solid var(--gold-bright);
     outline-offset: 3px;
     box-shadow: 0 0 12px var(--gold-glow);
   }
   ```
3. **Skip to Main Content**:
   - Provide a hidden skip link as the very first focusable element for screen-reader and keyboard visitors.

---

## 2. Modal Focus Trap (Curatorial Dossier)

When a curatorial dossier or project card is opened, keyboard focus must be trapped inside the modal until dismissed.

### The Focus Trap Algorithm:

```javascript
let previousActiveElement = null;

export function openModalWithFocusTrap(modalElement) {
  if (!modalElement) return;

  // 1. Remember the element that had focus before opening
  previousActiveElement = document.activeElement;

  // 2. Query all focusable children inside the modal
  const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  const focusableElements = Array.from(modalElement.querySelectorAll(focusableSelectors));

  if (focusableElements.length === 0) return;

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  // 3. Move focus to the close button or first actionable element
  firstElement.focus();

  // 4. Trap Tab and Shift+Tab keydown events
  function handleTrapKeyDown(e) {
    if (e.key === 'Escape') {
      closeModalWithFocusTrap(modalElement);
      return;
    }

    if (e.key !== 'Tab') return;

    if (e.shiftKey) {
      // Shift + Tab: if on first element, wrap to last
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab: if on last element, wrap to first
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  }

  modalElement._trapHandler = handleTrapKeyDown;
  modalElement.addEventListener('keydown', handleTrapKeyDown);
}

export function closeModalWithFocusTrap(modalElement) {
  if (!modalElement) return;

  // Remove listener
  if (modalElement._trapHandler) {
    modalElement.removeEventListener('keydown', modalElement._trapHandler);
    delete modalElement._trapHandler;
  }

  // Hide modal
  modalElement.classList.remove('is-active');

  // Return focus to trigger element
  if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
    previousActiveElement.focus();
    previousActiveElement = null;
  }
}
```

---

## 3. Screen Reader Live Announcements (`aria-live`)

Because WebGL state transitions happen on an invisible canvas, changes in camera focus or wing arrivals must be broadcasted to screen readers.

### Implementation:

```html
<!-- Live announcer container in index.html -->
<div
  id="a11y-announcer"
  class="sr-only"
  aria-live="polite"
  aria-atomic="true"
></div>
```

```javascript
export function announceExhibitArrival(exhibitTitle, exhibitNumber, totalExhibits) {
  const announcer = document.getElementById('a11y-announcer');
  if (announcer) {
    announcer.textContent = `Arrived at exhibit ${exhibitNumber} of ${totalExhibits}: ${exhibitTitle}. Press Enter for curatorial dossier.`;
  }
}
```

---

## 4. Reduced Motion (`prefers-reduced-motion`) Audit Loop

Users sensitive to motion sickness must not be subjected to disorienting 3D camera sweeps.

### Checklist:
1. **[ ] CSS Override**: All `@keyframes` and continuous pulsing rings are suppressed when `prefers-reduced-motion: reduce` is detected.
2. **[ ] GSAP Camera Glide**: When motion reduction is active, set tween duration to `0.05s`:
   ```javascript
   const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const duration = prefersReducedMotion ? 0.05 : 1.6;
   gsap.to(camera.position, { ...targetPos, duration, ease: 'power2.out' });
   ```
3. **[ ] Ambient Float**: Turn off plinth bobbing and drifting particles.

---

## 5. Execution & Audit Protocol

Run this 4-step loop during every PR or component audit:

```
[Start Audit]
      │
      ▼
1. Keyboard Navigation Check
   ├─ Can you navigate from start to finish using ONLY Tab / Shift+Tab?
   ├─ Can you activate exhibits using Enter or Space?
   └─ Does Escape immediately close the dossier and return focus?
      │
      ▼
2. Screen Reader Simulation
   ├─ Does the narrator announce exhibit changes via aria-live="polite"?
   ├─ Are all icons and audio buttons equipped with aria-label?
   └─ Does modal have role="dialog" and aria-modal="true"?
      │
      ▼
3. Contrast & Visibility Check
   ├─ Is text contrast at least 4.5:1 against the dark void background?
   └─ Is :focus-visible clearly distinct from hover states?
      │
      ▼
4. Reduced Motion Verification
   └─ Emulate prefers-reduced-motion: reduce in DevTools: No motion nausea triggers.
```
