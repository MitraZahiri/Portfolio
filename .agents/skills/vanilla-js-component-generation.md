---
name: vanilla-js-component-generation
description: Standardized blueprint for scaffolding high-performance, memory-leak-free Vanilla JS UI components, HUD widgets, and curatorial dossier cards with AbortController lifecycle cleanup and design token compliance.
version: 1.0.0
---

# Vanilla JS Component Generation Blueprint

> **Skill Type:** Component Architecture & Code Generation  
> **Target Stack:** Vanilla ES6+ JavaScript, CSS Custom Properties, GSAP  
> **Mandate:** Zero Memory Leaks, Explicit Lifecycle, Design Token Compliance  

---

## 1. Architectural Pattern: The Component Lifecycle Object

Every new UI element (such as an exhibit card, HUD badge, or audio control) must follow an explicit lifecycle contract:

```javascript
/**
 * Component Lifecycle Structure
 * @typedef {Object} UIComponent
 * @property {HTMLElement} element - The root DOM element
 * @property {Function} mount - Appends component and attaches listeners
 * @property {Function} update - Updates view state defensively
 * @property {Function} unmount - Cleans up listeners, aborts controllers, and removes element
 */
```

---

## 2. The Canonical Component Template

Use this blueprint whenever generating a new UI component or curatorial card:

```javascript
import gsap from 'gsap';

/**
 * Creates a Curatorial Exhibit Card Component
 * @param {Object} props
 * @param {string} props.id
 * @param {string} props.number
 * @param {string} props.title
 * @param {string} props.subtitle
 * @param {string} props.desc
 * @param {Array<string>} props.tech
 * @param {Function} [props.onSelect]
 * @returns {UIComponent}
 */
export function createExhibitCardComponent(props) {
  const { id, number, title, subtitle, desc, tech, onSelect } = props;

  // 1. Create AbortController for clean, one-shot listener teardown
  const abortController = new AbortController();
  const { signal } = abortController;

  // 2. Build DOM structure semantically using template strings
  const card = document.createElement('article');
  card.className = 'curatorial-card';
  card.id = `card-${id}`;
  card.setAttribute('role', 'article');
  card.setAttribute('aria-label', `${number}: ${title}`);
  card.tabIndex = 0;

  // Safe inner markup using design token classes
  card.innerHTML = `
    <header class="card-header">
      <span class="card-number">${number}</span>
      <h3 class="card-title">${title}</h3>
      <p class="card-subtitle">${subtitle}</p>
    </header>
    <div class="card-body">
      <p class="card-desc">${desc}</p>
      <ul class="card-tags" aria-label="Technologies used">
        ${tech.map(t => `<li class="card-tag">${t}</li>`).join('')}
      </ul>
    </div>
    <footer class="card-footer">
      <button type="button" class="card-action-btn" aria-label="Explore ${title} in 3D">
        <span>INSPECT EXHIBIT</span>
      </button>
    </footer>
  `;

  // 3. Cache interactive sub-elements defensively
  const actionBtn = card.querySelector('.card-action-btn');

  // 4. Attach listeners with AbortSignal
  function handleSelect(e) {
    e.preventDefault();
    if (typeof onSelect === 'function') {
      onSelect(props);
    }
  }

  if (actionBtn) {
    actionBtn.addEventListener('click', handleSelect, { signal });
  }

  // Support Enter and Space for accessibility
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSelect(e);
    }
  }, { signal });

  // 5. Return explicit lifecycle methods
  return {
    element: card,

    mount(parent) {
      if (!parent) throw new Error('Parent container required for mounting');
      parent.appendChild(card);

      // Micro-animation with GSAP
      gsap.fromTo(
        card,
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
      );
    },

    update(newData) {
      if (!newData) return;
      if (newData.title) {
        const titleEl = card.querySelector('.card-title');
        if (titleEl) titleEl.textContent = newData.title;
      }
      if (newData.desc) {
        const descEl = card.querySelector('.card-desc');
        if (descEl) descEl.textContent = newData.desc;
      }
    },

    unmount() {
      // Step A: Abort all bound event listeners immediately
      abortController.abort();

      // Step B: Kill active GSAP animations
      gsap.killTweensOf(card);

      // Step C: Remove from DOM
      if (card.parentNode) {
        card.parentNode.removeChild(card);
      }
    }
  };
}
```

---

## 3. Accompanying CSS Token Standards

When creating companion styles in `style.css`, always bind to existing tokens:

```css
/* ✅ Compliant Component Styling */
.curatorial-card {
  position: relative;
  background: var(--bg-card);
  border: 1px solid var(--bg-card-border);
  border-radius: 8px;
  padding: 24px;
  color: var(--text-primary);
  font-family: var(--font-sans);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: border-color 0.25s ease, transform 0.25s ease;
}

.curatorial-card:hover,
.curatorial-card:focus-visible {
  border-color: var(--gold-bright);
  box-shadow: 0 0 20px var(--gold-glow);
  transform: translate3d(0, -2px, 0);
}

.card-number {
  font-family: var(--font-mono);
  color: var(--gold-primary);
  font-size: 0.85rem;
  letter-spacing: 0.1em;
}

.card-title {
  font-family: var(--font-serif);
  color: var(--text-primary);
  margin-top: 4px;
}

.card-tag {
  display: inline-block;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border-subtle);
  color: var(--text-muted);
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 4px;
}
```

---

## 4. Pre-Generation Checklist

Before finalizing any new component:

- [ ] Does it export `{ mount, update, unmount }`?
- [ ] Are all DOM event listeners bound using `{ signal }` from an `AbortController`?
- [ ] Are GSAP animations killed in `unmount()` using `gsap.killTweensOf`?
- [ ] Does it use CSS custom properties instead of hardcoded hex colors?
- [ ] Is it operable via keyboard (`Enter`, `Space`, `Tab`)?
- [ ] Does it avoid polluting global scope or attaching variables to `window`?
