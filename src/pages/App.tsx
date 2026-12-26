import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowLeft, Sprout } from 'lucide-react';
import { Brand } from '../components/Brand';

import { HomePage } from './HomePage';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminDashboardPage } from './AdminDashboardPage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const frame = window.requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView();
      });
      return () => window.cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
    // Yalnızca sayfa yolu değiştiğinde en üste dön.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}

function NotFoundPage() {
  return (
    <div className="notfound-page">
      <Brand />
      <div className="notfound-card">
        <span className="notfound-card__icon" aria-hidden="true">
          <Sprout size={30} strokeWidth={2.1} />
        </span>
        <span className="notfound-card__code">404</span>
        <h1>Burada henüz bir şey yetişmemiş.</h1>
        <p>Aradığın sayfa taşınmış ya da hiç ekilmemiş olabilir. Ana sayfaya dönüp yeşil izimize göz atabilirsin.</p>
        <Link to="/" className="btn btn--primary">
          <ArrowLeft size={16} strokeWidth={2.3} aria-hidden="true" />
          Ana sayfaya dön
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/admin" element={<AdminLoginPage />} />
        <Route path="/admin/panel" element={<AdminDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
