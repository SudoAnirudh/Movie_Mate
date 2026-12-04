import { BarChart3, Clapperboard, Library, PlusCircle } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Library', icon: Library, end: true },
  { to: '/add', label: 'Add Title', icon: PlusCircle },
  { to: '/analytics', label: 'Analytics & AI', icon: BarChart3 },
]

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-[#0F172A]">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
            <Clapperboard className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">MovieMate</span>
        </Link>

        <nav className="flex h-full items-center gap-6">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex h-full items-center gap-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#2563EB]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563EB]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
