import React, { useEffect, useMemo, useState } from 'react';
import { ThemeProvider } from '@openuidev/react-ui';
import { useAppStore } from './store';
import ReviewPage from './pages/ReviewPage';
import CardsPage from './pages/CardsPage';
import StatsPage from './pages/StatsPage';
import LabPage from './pages/LabPage';
import ConfigPage from './pages/ConfigPage';
import TutorPage from './pages/TutorPage';

const ROUTES = [
  { id: 'review', label: 'REVIEW 复习', page: ReviewPage },
  { id: 'cards', label: 'CARDS 卡片', page: CardsPage },
  { id: 'stats', label: 'STATS 统计', page: StatsPage },
  { id: 'lab', label: 'LAB 方法', page: LabPage },
  { id: 'config', label: 'CONFIG 设置', page: ConfigPage },
  { id: 'tutor', label: 'AI 助手', page: TutorPage },
];

function routeFromHash() {
  const id = String(window.location.hash || '').replace(/^#\/?/, '').split('?')[0];
  return ROUTES.some((r) => r.id === id) ? id : 'review';
}

function AppShell() {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const toast = useAppStore((s) => s.toast);
  const [route, setRoute] = useState(routeFromHash);

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) window.location.hash = '#/review';
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
  }, [theme]);

  const active = useMemo(() => ROUTES.find((r) => r.id === route) || ROUTES[0], [route]);
  const Page = active.page;

  function go(id) {
    window.location.hash = `#/${id}`;
  }

  return (
    <div className="ml-app">
      <header className="ml-nav">
        <a className="ml-brand" href="#/review" onClick={(e) => { e.preventDefault(); go('review'); }}>
          <b>MEMORY</b>LAB <span>OPENUI · 1.0</span>
        </a>

        <nav className="ml-nav-tabs" aria-label="主导航">
          {ROUTES.map((r) => (
            <button
              type="button"
              key={r.id}
              className="ml-nav-tab"
              aria-current={r.id === route ? 'page' : undefined}
              onClick={() => go(r.id)}
            >
              {r.label}
            </button>
          ))}
          <a className="ml-nav-tab" href="/legacy/index.html">
            CLASSIC 经典界面
          </a>
        </nav>

        <div className="ml-nav-right">
          <span className="ml-chip">OPENUI <strong>LIVE</strong></span>
          <button
            type="button"
            className="ml-icon-button"
            title={theme === 'dark' ? '切换到白色主题' : '切换到黑色主题'}
            aria-label="切换主题"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? '◐' : '◑'}
          </button>
        </div>
      </header>

      <main className="ml-main">
        <Page />
      </main>

      {toast ? (
        <div className="ml-toast" data-tone={toast.tone} role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}

export default function App() {
  const theme = useAppStore((s) => s.theme);
  return (
    <ThemeProvider mode={theme}>
      <AppShell />
    </ThemeProvider>
  );
}
