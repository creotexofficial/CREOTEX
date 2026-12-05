# CreotexShop Backend (Node.js + Express + MongoDB)

REST API server handling auth, products, orders, CAD uploads, OrcaSlicer estimates, and store settings.

## Quick Run
```bash
npm install
npm run dev
```

## Recent Updates
- **Store Settings Persistence (`models/StoreSettings.js`, `controllers/settingsController.js`)**
  - Added `custom3dStudioSettings` support so Custom 3D Studio materials, per-material colors, process locks, and pricing rules save in MongoDB (`/api/settings`).
- **OrcaSlicer Estimator (`utils/orcaSlicerEngine.js`)**
  - Updated `infillPercent` handling (`computeHybridOrcaEstimate`) to accept `0%` to `100%` without falling back `0%` to `30%`.
