import { NavLink } from 'react-router-dom';
import { Home, Compass, Briefcase, Trophy, Newspaper } from 'lucide-react';
import { cn } from '@/lib/cn';

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/news', label: 'News', icon: Newspaper },
];

export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-30 flex h-full w-64 flex-col border-r border-surface-border bg-surface-card">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-surface-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-primary/20">
          <span className="text-xl">🦎</span>
        </div>
        <div>
          <h1 className="text-lg font-bold text-white leading-tight">Gecko Rummy</h1>
          <p className="text-[10px] font-medium text-slate-500 uppercase tracking-widest">Prediction Market</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-primary/10 text-brand-primary'
                  : 'text-slate-400 hover:text-white hover:bg-surface-hover'
              )
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-surface-border">
        <p className="text-xs text-slate-600 text-center">
          All trades use virtual currency (Scales).
          <br />
          No real money involved.
        </p>
      </div>
    </aside>
  );
}
