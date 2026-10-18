# Git Workflow & Commit Standards

> **Scope:** Repository version control, commit messages, branching, and pull request protocol.  
> **Harness:** ECC (Everything Claude Code) / Antigravity Autonomous Architecture  
> **Status:** Active & Enforced  

---

## 1. Commit Message Standard: Conventional Commits

All commits across this repository must follow the **Conventional Commits v1.0.0** specification.

### Format
```text
<type>(<scope>): <short imperative description>

[optional body explaining rationale and context]

[optional footer(s), e.g., Refs: #12, Closes: #45]
```

### Allowed Types

| Type | Intent | Project Example |
| :--- | :--- | :--- |
| `feat` | New user-facing feature or curatorial capability | `feat(webgl): add procedural dynamic spotlights` |
| `fix` | Bug fix in runtime, UI, or rendering logic | `fix(a11y): trap keyboard focus inside dossier card` |
| `perf` | Performance optimization (FPS, memory, bundle) | `perf(scene): instanced mesh batching for plinths` |
| `refactor` | Code restructuring without behavior change | `refactor(audio): decouple synth node lifecycle` |
| `style` | Formatting, CSS tokens, whitespace adjustments | `style(tokens): align card glassmorphism with void palette` |
| `docs` | Documentation, AGENTS.md, or curatorial notes | `docs(agents): update ECC autonomous checklist` |
| `test` | Adding or updating tests / verification checks | `test(oxlint): configure strict React/JS rules` |
| `chore` | Maintenance, dependencies, build configs | `chore(vite): upgrade to vite 8.3 & tune chunk split` |

### Allowed Scopes
- `webgl`: Three.js scene, camera, materials, lighting, loaders, and shaders.
- `dossier`: Project detail cards, curatorial drawer, and raycaster overlays.
- `audio`: Web Audio API synthesizer, harmonic drones, and chimes.
- `a11y`: Keyboard focus, ARIA tags, screen reader announcements, high-contrast.
- `tokens`: CSS custom properties, typography, palette, and spacing.
- `nav`: Mouse rail, drag stroll, keyboard arrows, and auto-tour mechanics.
- `deps`: Package upgrades and configuration updates.
- `ecc`: Agent constitutions, rules, skills, and autonomous workflows.

---

## 2. Commit Quality Guidelines

1. **Imperative, Lowercase Subject**: Write `feat(audio): add drone toggle` instead of `feat(audio): Added drone toggle`. Do not end subject with a period.
2. **Atomic Commits**: Each commit must encapsulate a single logical change. Do not bundle unrelated CSS fixes with WebGL refactoring.
3. **No Generated Artifacts**: Never commit `dist/`, `.DS_Store`, build logs, or temporary scratch files.
4. **Clean Verification**: A commit must never break `npm run lint` or `npm run build`.

---

## 3. Pull Request & Verification Protocol

Before merging or creating a PR, all 5 ECC Quality Gates must be satisfied:

1. **Static Analysis**: `npm run lint` passes with 0 errors.
2. **Build Test**: `npm run build` compiles clean without warnings or missing exports.
3. **Responsive Parity**: Verified at 375px (Mobile), 768px (Tablet), and 1440px (Desktop).
4. **Keyboard Walkthrough**: All interactive features reachable via `Tab` / `Enter` / `Escape`.
5. **Clean Diff**: Only relevant files are modified. No accidental whitespace churn.

---

## 4. Protected Rules & Prohibitions

- **NEVER** force-push (`git push --force`) to `main` without explicit confirmation.
- **NEVER** commit secret tokens, API keys, or personal credentials.
- **NEVER** bypass lint hooks with `--no-verify` unless investigating an isolated emergency.
