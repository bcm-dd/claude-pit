import { Outlet, NavLink } from 'react-router-dom';

const navItems = [
  { path: '/calendar', label: 'Calendar', icon: '📅' },
  { path: '/review', label: 'Review', icon: '✓' },
  { path: '/receipts', label: 'Receipts', icon: '📧' },
  { path: '/settings', label: 'Settings', icon: '⚙️' }
];

export default function Layout() {
  return (
    <div className="min-h-screen bg-dark flex flex-col">
      {/* Header */}
      <header className="border-b border-dark-border px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📆</span>
            <span className="font-semibold text-lg">SubCal</span>
          </div>
          <nav className="hidden sm:flex gap-1">
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-accent/20 text-accent'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 px-4 py-6">
        <div className="max-w-4xl mx-auto">
          <Outlet />
        </div>
      </main>

      {/* Mobile nav */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-dark-card border-t border-dark-border px-4 py-2">
        <div className="flex justify-around">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg ${
                  isActive ? 'text-accent' : 'text-white/60'
                }`
              }
            >
              <span className="text-xl">{item.icon}</span>
              <span className="text-xs">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
