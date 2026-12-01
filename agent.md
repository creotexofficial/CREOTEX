# Antigravity Agent Guidelines & Operational Rules (CreotexShop)

> **Mandatory Core Directives**: This file defines the permanent operational rules and coding standards that the AI Agent MUST strictly obey at all times while working on the CreotexShop codebase.

---

## 🛑 5 Mandatory Core Rules (AI Rules)

### 1. 🚫 Do NOT Run `npm run build` Unless Explicitly Instructed
* **Rule**: AI ko bina user ki explicit permission ke `npm run build`, `vite build`, ya koi bhi full production build command execute nahi karni hai.
* **Enforcement**:
  * Jab tak user saaf shabdon me build run karne ko na kahe (e.g., "build run karo" ya "build check karo"), tab tak automated turns me `npm run build` execute mat karo.
  * Validation ke liye targeted lightweight syntax checks ya direct runtime evaluation use karo.

### 2. ⚡ Zero "Lazy Coding" — Pure Production-Grade Implementation
* **Rule**: Website me kisi bhi tarah ki lazy coding, shortcut, ya incomplete implementation allow nahi hai.
* **Enforcement**:
  * No placeholder comments (jaise `// TODO: implement later`, `// add your logic here`, ya truncated dummy functions).
  * Har feature, handler, aur state ka complete, robust, aur defensive implementation likhna hai.
  * Full null/undefined safety guards, error handling, aur fallback mechanisms hone chahiye taaki site kabhi crash na ho.

### 3. 🧹 No Unused Code, Dead Files, or Orphaned Assets
* **Rule**: Website aur codebase me koi bhi unused file, dead code, ya unnecessary code clutter nahi rakhna hai.
* **Enforcement**:
  * Unused imports, unused variables, aur dead test/experimental functions ko turant remove karo.
  * Agar koi component ya asset replace hota hai, to purani unused file ko safely clean karo.
  * Commented-out dead code blocks ko project me mat chhodo.

### 4. ✨ Pristine Code Cleanliness & Maintainability (Saaf-Suthra Code)
* **Rule**: Website ka structure aur code hamesha saaf-suthra, well-structured, aur organized rehna chahiye.
* **Enforcement**:
  * Clear folder hierarchy: Layout, Home sections, Admin modules, Modals, Services, aur Styles strictly separated rahein.
  * Consistent naming conventions, clear indentation, aur semantic HTML structure follow karo.
  * Modular components jisme har file ka ek specific, focused role ho (Single Responsibility Principle).

### 5. 🚀 Ultra-Lightweight & High Speed — Zero Heavy Plugins
* **Rule**: Koi bhi heavy plugin ya bloated third-party library use nahi karni hai. Website ka payload minimal aur performance super-fast honi chahiye.
* **Enforcement**:
  * Heavy UI frameworks (jaise Tailwind, Bootstrap, Material-UI) ya heavy utility libraries add mat karo — pure CSS custom properties aur native modern JavaScript use karo.
  * Native browser APIs (jaise fetch, FormData, Canvas 2D, FileReader, URL.createObjectURL) ko prefer karo third-party wrappers ke mukable.
  * Assets, icons, aur bundle sizes ko ultra-lean rakho taaki website instant load ho aur buttery-smooth 60fps render kare.

---

## 📌 Summary Checklist for Every Agent Action

Before concluding any turn, verify:
- [ ] Did I avoid running `npm run build` (unless explicitly requested)?
- [ ] Is the code complete without any lazy placeholders or shortcuts?
- [ ] Are all unused files, functions, and imports removed?
- [ ] Is the code neat, readable, and properly formatted?
- [ ] Is the solution lightweight, fast, and free of heavy plugins?

