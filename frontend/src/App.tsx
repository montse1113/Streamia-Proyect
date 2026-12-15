import { Navigate, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { CatalogPage } from './pages/CatalogPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PlansPage } from './pages/PlansPage'
import { PlayerPage } from './pages/PlayerPage'
import { RegisterPage } from './pages/RegisterPage'
import { TitleDetailPage } from './pages/TitleDetailPage'
import { SubscriptionSuccessPage } from './pages/SubscriptionSuccessPage'
import { AccountPage } from './pages/AccountPage'

function App() {
  return (
    // Gray background and dark text for the whole app
    <div className="min-h-screen bg-slate-100 text-slate-950">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/catalog" />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/titles/:id" element={<TitleDetailPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/subscription/success" element={<SubscriptionSuccessPage />} />
          <Route path="/watch/:id" element={<PlayerPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
