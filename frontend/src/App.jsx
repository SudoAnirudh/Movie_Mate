import { useCallback, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import AddItemPage from './pages/AddItemPage'
import AnalyticsPage from './pages/AnalyticsPage'
import DetailPage from './pages/DetailPage'
import LibraryPage from './pages/LibraryPage'

export default function App() {
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message) => {
    const id = Date.now()
    setToast({ id, message })
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current))
    }, 2800)
  }, [])

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Routes>
            <Route path="/" element={<LibraryPage onToast={showToast} />} />
            <Route path="/add" element={<AddItemPage onToast={showToast} />} />
            <Route path="/item/:id" element={<DetailPage onToast={showToast} />} />
            <Route path="/analytics" element={<AnalyticsPage onToast={showToast} />} />
          </Routes>
        </main>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white shadow-lg">
            {toast.message}
          </div>
        )}
      </div>
    </BrowserRouter>
  )
}
