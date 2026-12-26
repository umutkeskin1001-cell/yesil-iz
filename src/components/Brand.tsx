import { Link } from 'react-router-dom';

interface BrandProps {
  variant?: 'dark' | 'light';
  to?: string;
}

/** Yeşil İz logosu: iki yapraklı minik bir filiz. */
export function Brand({ variant = 'dark', to = '/' }: BrandProps) {
  const light = variant === 'light';
  return (
    <Link
      to={to}
      className={`brand${light ? ' brand--light' : ''}`}
      aria-label="Yeşil İz ana sayfa"
    >
      <svg className="brand__mark" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="13" fill={light ? '#D8EC7A' : '#17372A'} />
        <path
          d="M20 29.5V17"
          stroke={light ? '#17372A' : '#D8EC7A'}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M20 19.5C20 12.6 14.2 9 9 9.6C8.4 15.4 12.8 20.4 20 20.4Z"
          fill={light ? '#17372A' : '#D8EC7A'}
        />
        <path
          d="M20 23.2C20 17.2 24.9 14 31 14.6C31.6 19.8 27.6 24 20 24Z"
          fill={light ? '#3D8B63' : '#8FC28A'}
        />
      </svg>
      <span className="brand__text">Yeşil İz</span>
    </Link>
  );
}
