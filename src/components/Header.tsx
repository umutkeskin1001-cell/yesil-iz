import { useEffect, useState } from 'react';
import { LockKeyhole, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from './Brand';

const NAV_LINKS = [
  { href: '#etki', label: 'Etki Panosu' },
  { href: '#karsilik', label: 'Neye Dönüşüyor?' },
  { href: '#hesaplama', label: 'Nasıl Hesaplıyoruz?' },
  { href: '#rehber', label: 'Atık Rehberi' },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 900) setOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="container site-header__inner">
        <Brand />

        <nav className="site-header__nav" aria-label="Sayfa içi gezinme">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="site-header__link">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="site-header__actions">
          <Link to="/admin" className="btn btn--ghost btn--sm site-header__admin">
            <LockKeyhole size={15} strokeWidth={2.2} aria-hidden="true" />
            Yönetici Girişi
          </Link>
          <button
            type="button"
            className="site-header__menu-btn"
            aria-label={open ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={open}
            aria-controls="mobil-menu"
            onClick={() => setOpen((prev) => !prev)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="mobile-nav" id="mobil-menu">
          <nav className="container mobile-nav__inner" aria-label="Mobil gezinme">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
                {link.label}
              </a>
            ))}
            <Link to="/admin" className="btn btn--primary mobile-nav__admin" onClick={() => setOpen(false)}>
              <LockKeyhole size={16} aria-hidden="true" />
              Yönetici Girişi
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
