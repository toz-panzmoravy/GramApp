# GramApp

GramApp is a local-first recipe cost calculator for bakers/pastry chefs. Track ingredients and package prices, build recipes, and see how costs change over time. **No backend. No login. Data stays on your machine** (browser IndexedDB).

## Features

- **Ingredients**: package size + price, unit price, quick price updates saved as history
- **Recipes**: compose recipes from ingredients and get total cost (and per-serving cost)
- **Trends**: ingredient price history + recipe cost trend chart
- **Backup**: export/import a full JSON backup
- **Seed data**: optional default ingredient set on first run (editable)

## Tech stack

Vite + React + TypeScript, Tailwind CSS, Dexie (IndexedDB), Zustand, Recharts, React Router.

## Quick start (recommended)

From the repository root:

- **macOS**: `Gramapp.command`
- **Windows**: `run-cukrapp.bat`

The launcher checks Node.js/npm, installs dependencies (if needed), ensures the dev port is available, and starts the app.

Then open: `http://127.0.0.1:5173`

## Manual start

```bash
cd GramApp
npm install
npm run dev
```

Open: `http://127.0.0.1:5173`

## Build (production)

```bash
cd GramApp
npm run build
npm run preview
```

## Data & persistence

- Data is stored in **IndexedDB** in your browser (local-only).
- Clearing browser data will remove the app data.
- Use **Data → Export** regularly to create a JSON backup.

## Troubleshooting

- **Port 5173 is in use**: close the old dev server tab/terminal, or re-run the launcher (it will try to free the port).
- **Data “disappeared”**: make sure you open the exact same URL (`http://127.0.0.1:5173`). Browser storage is bound to the origin.
