# CreotexShop Frontend (React + Vite)

Frontend app for the storefront, Custom 3D Printing Studio, and Super Admin panel.

## Quick Run
```bash
npm install
npm run dev
```

## Recent Updates
- **Custom 3D Studio (`/custom-3d-print`)**
  - **Per-Material Colors:** Clicking a material shows only the colors assigned to that material (e.g. PLA 10 shades, TPU 5 shades, Carbon Fiber 2 shades).
  - **Sparse Infill `0%–100%` (`1%` step):** Slider moves by `1%` from `0%` to `100%`, with a direct editable `%` input box.
  - **Admin Locks:** Disabled OrcaSlicer boxes/options stay visible with a `Locked` badge and cannot be clicked.
- **Super Admin Panel (`/super`)**
  - **Custom 3D Studio Tab (`AdminCustom3DStudio.jsx`):** Manage materials, rates, per-material color toggles, process locks, and pricing rules.
  - **Unsaved Changes Guard (`AdminUnsavedContext.jsx`):** Warns with **Save** / **Don't Save** popup before switching tabs, closing edit modals, or leaving `/super` with unsaved edits.
