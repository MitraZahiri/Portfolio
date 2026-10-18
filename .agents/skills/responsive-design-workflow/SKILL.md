---
name: responsive-design-workflow
description: Autonomous workflow for testing and optimizing responsive layouts, touch gestures, and Three.js camera/viewport resizing across Mobile, Tablet, Desktop, and Ultra-wide screens.
version: 1.0.0
---

# Responsive Design & WebGL Viewport Workflow

> **Skill Type:** Autonomous Execution Guide  
> **Target Stack:** Vite, Vanilla ES6+ JavaScript, Three.js (WebGL), CSS Custom Properties  
> **Domain:** Responsive Layouts, Fluid Breakpoints, Touch & Gesture Parity, WebGL Resizing  

---

## 1. Breakpoint Architecture & Specifications

This 3D digital museum must adapt seamlessly across four core form factors:

| Breakpoint Tier | Width Range | Layout Behavior | WebGL Camera & UI Strategy |
| :--- | :--- | :--- | :--- |
| **Mobile** | `< 768px` | Single-column HUD, bottom-sheet dossier | Narrow FOV adjustment, touch drag stroll, hide luxury cursor, 44px tap targets |
| **Tablet** | `768px – 1024px` | Compact dual-pane, floating controls | Balanced FOV, hybrid touch/mouse support, scaled text tokens |
| **Desktop** | `1024px – 1440px`| Full cinematic HUD, side dossier | Standard FOV (60°), luxury cursor active, right scrub rail, wheel glide |
| **Ultra-wide** | `> 1440px` | Maximum gallery width, centered focal | Clamped maximum UI width (`1600px`), increased draw distance, DPR capped at 2 |

---

## 2. Dynamic WebGL Resizing & Thermal Management

Resizing a WebGL canvas requires synchronizing Three.js camera projection matrices with window dimensions while preventing GPU thermal throttling.

### The Canonical Resize Implementation:

```javascript
let resizeTimeout = null;

export function handleWindowResize(camera, renderer) {
  const width = window.innerWidth;
  const height = window.innerHeight;

  // 1. Maintain camera aspect ratio
  camera.aspect = width / height;

  // 2. Adjust Field of View (FOV) on mobile to preserve exhibit framing
  if (width < 768) {
    camera.fov = 70; // Wider vertical FOV prevents exhibit clipping on portrait screens
  } else {
    camera.fov = 60;
  }
  camera.updateProjectionMatrix();

  // 3. Update Renderer buffer size
  renderer.setSize(width, height);

  // 4. Cap Device Pixel Ratio at 2 to protect battery and GPU thermals
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // 5. Debounced re-render trigger (if not using continuous RAF)
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    renderer.render(scene, camera);
  }, 100);
}

// Bind listener with passive flag
window.addEventListener('resize', () => handleWindowResize(camera, renderer), { passive: true });
```

---

## 3. Touch, Gestures & Pointer Parity

On touch devices, mouse events (`mousemove`, `wheel`) do not fire naturally. A dual-input strategy is required:

### Rules:
1. **Touch Stroll Inertia**:
   - Track `touchstart`, `touchmove`, and `touchend` with velocity decay.
   - Map vertical touch drag delta to camera rail position:
   ```javascript
   let startY = 0;
   let lastDeltaY = 0;

   window.addEventListener('touchstart', (e) => {
     if (e.touches.length === 1) {
       startY = e.touches[0].clientY;
     }
   }, { passive: true });

   window.addEventListener('touchmove', (e) => {
     if (e.touches.length === 1) {
       const currentY = e.touches[0].clientY;
       const deltaY = (startY - currentY) * 0.003;
       updateCameraRail(deltaY);
       startY = currentY;
     }
   }, { passive: true });
   ```
2. **Eliminate Overscroll & Bounce**:
   - Apply `touch-action: none;` on `#webgl-container` and `body` to prevent mobile browser pull-to-refresh interference.
3. **Hide Custom Cursor on Touch Devices**:
   - Detect primary pointer: `@media (pointer: coarse) { #cursor-dot, #cursor-ring { display: none; } }`.

---

## 4. HUD Safe Areas & Notched Devices

Modern mobile displays feature top camera cutouts, dynamic islands, and bottom home indicators.

### Implementation:
```css
#hud-header {
  padding-top: max(16px, env(safe-area-inset-top));
  padding-left: max(20px, env(safe-area-inset-left));
  padding-right: max(20px, env(safe-area-inset-right));
}

#hud-controls,
.mobile-bottom-bar {
  padding-bottom: max(16px, env(safe-area-inset-bottom));
}
```

---

## 5. Verification Checklist (Step-by-Step)

When implementing or modifying any visual feature, run this verification loop:

1. **[ ] Mobile Viewport Test (375px × 667px & 390px × 844px)**:
   - Ensure HUD title and monogram fit without wrapping.
   - Confirm curatorial dossier slides up from bottom without overflowing screen height.
   - Verify all buttons have minimum `44px × 44px` touch bounding boxes.
2. **[ ] Tablet Viewport Test (768px × 1024px & 820px × 1180px)**:
   - Verify smooth orientation change (portrait to landscape).
   - Ensure camera rail controls do not overlap exhibits.
3. **[ ] Desktop & Ultra-wide Test (1440px & 2560px)**:
   - Confirm luxury cursor follows pointer without latency.
   - Verify progress track thumb scrub operates smoothly.
   - Confirm no stretching or distorted aspect ratios in 3D scene.
