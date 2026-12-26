import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from './Brand';

const FOOTER_LINKS = [
  { href: '#etki', label: 'Etki Panosu' },
  { href: '#karsilik', label: 'Neye Dönüşüyor?' },
  { href: '#hesaplama', label: 'Nasıl Hesaplıyoruz?' },
  { href: '#rehber', label: 'Atık Rehberi' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__glow" aria-hidden="true" />
      <div className="container site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Brand variant="light" />
            <p>
              Küçük adımların koca bir yeşil ize dönüştüğü yer. Okulumuzun dönüşüm günlüğünü hep
              birlikte büyütüyoruz.
            </p>
            <span className="site-footer__tag">Farkındalık projesi · Herkes için açık</span>
          </div>

          <nav className="site-footer__nav" aria-label="Alt menü">
            <h3>Sayfada gez</h3>
            {FOOTER_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="site-footer__admin">
            <h3>Verileri sen mi güncelliyorsun?</h3>
            <p>
              Aylık toplama ve fatura bilgilerini yönetici panelinden ekleyebilir, düzenleyebilirsin.
            </p>
            <Link to="/admin" className="btn btn--lime btn--sm">
              <LockKeyhole size={15} strokeWidth={2.2} aria-hidden="true" />
              Yönetici Girişi
              <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© {year} Yeşil İz · Okulumuzun dönüşüm günlüğü</span>
          <span>Sevgiyle ve bolca yeşille hazırlandı.</span>
        </div>
      </div>
    </footer>
  );
}
