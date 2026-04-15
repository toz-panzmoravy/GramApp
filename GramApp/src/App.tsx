import { Navigate, Route, Routes } from 'react-router-dom'
import { DashboardPage } from './pages/DashboardPage'
import { IngredientsPage } from './pages/IngredientsPage'
import { IngredientDetailPage } from './pages/IngredientDetailPage'
import { RecipesPage } from './pages/RecipesPage'
import { RecipeDetailPage } from './pages/RecipeDetailPage'
import { SettingsPage } from './pages/SettingsPage'
import { AppShell } from './components/layout/AppShell'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/suroviny" element={<IngredientsPage />} />
        <Route path="/suroviny/:id" element={<IngredientDetailPage />} />
        <Route path="/recepty" element={<RecipesPage />} />
        <Route path="/recepty/:id" element={<RecipeDetailPage />} />
        <Route path="/data" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
