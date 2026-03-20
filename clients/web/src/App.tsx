import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';

export function App() {
  return (
    <div className="min-h-screen bg-surface-bg">
      <Sidebar />
      <TopBar />
      <main className="pl-64 pt-16">
        <div className="p-6 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
