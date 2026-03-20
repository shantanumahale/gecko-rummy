import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { App } from '@/App';
import { HomePage } from '@/pages/Home';
import { ExplorePage } from '@/pages/Explore';
import { MarketDetailPage } from '@/pages/MarketDetail';
import { PortfolioPage } from '@/pages/Portfolio';
import { LoginPage } from '@/pages/Login';

import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />}>
            <Route index element={<HomePage />} />
            <Route path="explore" element={<ExplorePage />} />
            <Route path="market/:slug" element={<MarketDetailPage />} />
            <Route path="portfolio" element={<PortfolioPage />} />
            <Route path="leaderboard" element={<PlaceholderPage title="Leaderboard" desc="Rankings and top traders coming soon." />} />
            <Route path="news" element={<PlaceholderPage title="News" desc="AI-curated news feed coming soon." />} />
          </Route>
          <Route path="/login" element={<LoginLayout />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
);

// Simple placeholder for pages not yet built
function PlaceholderPage({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <h1 className="text-2xl font-bold text-white mb-2">{title}</h1>
      <p className="text-slate-400 text-sm">{desc}</p>
    </div>
  );
}

// Login page gets its own minimal layout
function LoginLayout() {
  return (
    <div className="min-h-screen bg-surface-bg">
      <LoginPage />
    </div>
  );
}
