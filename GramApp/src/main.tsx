import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { migrateLegacyCukrappIfNeeded } from './db/migrate'
import { seedDefaultIngredientsIfEmpty, upgradeSeededIngredientNamesIfSafe } from './db/seed'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)

// Migrace staré DB na pozadí — až po prvním vykreslení (IndexedDB nemá konkurovat paint).
queueMicrotask(() => {
  void (async () => {
    try {
      await migrateLegacyCukrappIfNeeded()
      await seedDefaultIngredientsIfEmpty()
      await upgradeSeededIngredientNamesIfSafe()
    } catch {
      // ignore migration issues; app should still run
    }
  })()
})
