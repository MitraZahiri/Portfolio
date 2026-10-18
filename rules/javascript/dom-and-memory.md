# DOM & Memory Management Standards

> **Scope:** Vanilla ES6+ JavaScript, DOM manipulation, Event Lifecycle, and Three.js WebGL Resource Disposal.  
> **Harness:** ECC (Everything Claude Code) / Antigravity Autonomous Architecture  
> **Status:** Active & Enforced  

---

## 1. Safe DOM Element Selection & Querying

In high-performance WebGL applications, uncontrolled DOM queries within rendering loops destroy frame rate and trigger costly reflows.

### Rules:
1. **Cache Outside Render Loops**: Never invoke `document.querySelector()` or `document.getElementById()` inside `requestAnimationFrame()` or frequent event handlers (`wheel`, `mousemove`, `touchmove`).
2. **Defensive Checks**: Always guard DOM mutations with null checks or explicit element assertions.
   ```javascript
   // ✅ GOOD: Cached and defensive
   const dossierModal = document.getElementById('curatorial-dossier');
   
   export function updateDossierContent(data) {
     if (!dossierModal) return;
     const titleEl = dossierModal.querySelector('.dossier-title');
     if (titleEl) {
       titleEl.textContent = data.title;
     }
   }
   
   // ❌ BAD: Uncached query inside hot execution path
   function onRender() {
     document.getElementById('speed-gauge').textContent = currentSpeed; // Violates rule
   }
   ```
3. **Use `textContent` over `innerHTML`**: For text-only updates, strictly use `textContent` to prevent script injection (XSS) and unnecessary DOM parsing overhead.

---

## 2. Event Listener Hygiene & Memory Leak Prevention

Unregistered or dangling event listeners retain references to DOM elements and Three.js scenes, causing catastrophic memory leaks over extended sessions.

### Rules:
1. **Passive Listeners for Scroll & Touch**: Always attach `{ passive: true }` to non-cancelling touch/wheel listeners to ensure main-thread scrolling never blocks GPU compositor rendering:
   ```javascript
   window.addEventListener('wheel', handleNormalizedWheel, { passive: true });
   window.addEventListener('touchstart', handleTouchStart, { passive: true });
   window.addEventListener('touchmove', handleTouchMove, { passive: true });
   ```
2. **Event Delegation**: Attach listeners to a persistent parent container rather than registering separate handlers on dozens of individual exhibit items or buttons.
3. **Lifecycle Unbinding & AbortController**:
   - For temporary components or modal overlays, use an `AbortController` signal to clean up listeners with a single `.abort()` call:
   ```javascript
   const abortController = new AbortController();
   const { signal } = abortController;

   window.addEventListener('keydown', onModalKeyDown, { signal });
   closeBtn.addEventListener('click', closeModal, { signal });

   // When tearing down or unmounting:
   abortController.abort();
   ```
4. **GSAP Cleanup**: Always kill active tweens on unmounted or removed elements:
   ```javascript
   gsap.killTweensOf(targetElement);
   ```

---

## 3. Three.js WebGL Resource Disposal (GPU Garbage Collection)

JavaScript's automatic Garbage Collector (GC) cannot clean GPU-allocated memory (buffers, shader programs, and VRAM textures). Every Three.js entity must be explicitly disposed of.

### The Complete Disposal Protocol:

When an artwork, plinth, mesh, or entire 3D scene is removed or swapped:

```javascript
export function disposeThreeNode(node) {
  if (!node) return;

  // Traverse children if node is an Object3D / Group
  if (node.children && node.children.length > 0) {
    while (node.children.length > 0) {
      disposeThreeNode(node.children[0]);
      node.remove(node.children[0]);
    }
  }

  // Dispose Geometry
  if (node.geometry) {
    node.geometry.dispose();
  }

  // Dispose Material(s) and associated Textures
  if (node.material) {
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    
    for (const material of materials) {
      // Dispose all attached texture maps
      const textureKeys = [
        'map', 'alphaMap', 'aoMap', 'bumpMap', 'displacementMap',
        'emissiveMap', 'envMap', 'lightMap', 'metalnessMap',
        'normalMap', 'roughnessMap'
      ];
      
      for (const key of textureKeys) {
        if (material[key] && typeof material[key].dispose === 'function') {
          material[key].dispose();
        }
      }
      
      // Dispose material itself
      material.dispose();
    }
  }
}
```

### Renderer & Animation Loop Cleanup:
When tearing down a WebGL view:
1. `cancelAnimationFrame(animationFrameId)` to halt the render loop.
2. `renderer.dispose()` to clear internal WebGL contexts and framebuffers.
3. If necessary for context switching: `renderer.forceContextLoss()`.

---

## 4. Strict Prohibitions

1. **NO Global Pollutions**: Do not attach arbitrary variables to `window` (e.g. `window.myTempScene = scene`).
2. **NO Memory Leaks in Audio Nodes**: Disconnect Web Audio API nodes (`oscillator.disconnect()`, `gainNode.disconnect()`) and suspend `AudioContext` when inactive.
3. **NO Zombie Event Handlers**: Anonymous event handler functions in loops that cannot be removed via `removeEventListener` are strictly rejected.
