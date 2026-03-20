import { Link } from 'react-router-dom';
import { Search, Bell, LogOut, User as UserIcon } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@/stores/auth';
import { ScalesBalance } from '@/components/ui/ScalesIcon';
import { Button } from '@/components/ui/Button';
import { TierBadge } from '@/components/ui/Badge';

export function TopBar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="fixed top-0 left-64 right-0 z-20 h-16 border-b border-surface-border bg-surface-card/80 backdrop-blur-xl">
      <div className="flex h-full items-center justify-between px-6">
        {/* Search */}
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Search markets, events, users..."
            className="w-full rounded-lg border border-surface-border bg-surface-bg py-2 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-500 outline-none transition-colors focus:border-brand-primary/50 focus:ring-1 focus:ring-brand-primary/30"
          />
        </div>

        {/* Right side */}
        <div className="flex items-center gap-4 ml-6">
          {isAuthenticated && user ? (
            <>
              {/* Scales Balance */}
              <ScalesBalance amount={0} className="text-sm" />

              {/* Notifications */}
              <button className="relative rounded-lg p-2 text-slate-400 hover:bg-surface-hover hover:text-white transition-colors">
                <Bell size={18} />
                <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-primary text-[10px] font-bold text-slate-900">
                  3
                </span>
              </button>

              {/* User Menu */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-surface-hover transition-colors"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-secondary/20 text-brand-secondary font-bold text-sm">
                    {user.display_name.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left hidden sm:block">
                    <p className="text-sm font-medium text-white leading-tight">{user.display_name}</p>
                    <TierBadge tier={user.tier} />
                  </div>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-surface-border bg-surface-card shadow-2xl py-2">
                    <Link
                      to="/portfolio"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-slate-300 hover:bg-surface-hover hover:text-white"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UserIcon size={14} />
                      Profile & Portfolio
                    </Link>
                    <hr className="my-1 border-surface-border" />
                    <button
                      onClick={() => {
                        logout();
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
                    >
                      <LogOut size={14} />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link to="/login?tab=register">
                <Button variant="primary" size="sm">Get Started</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
