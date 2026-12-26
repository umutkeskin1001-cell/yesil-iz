import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  User,
} from 'lucide-react';

import { Brand } from '../components/Brand';
import { HeroIllustration } from '../components/HeroIllustration';
import { api } from '../lib/api';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getMe()
      .then((user) => {
        if (cancelled) return;
        if (user) navigate('/admin/panel', { replace: true });
        else setChecking(false);
      })
      .catch(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (!username.trim() || !password) {
      setError('Lütfen kullanıcı adı ve şifreni gir.');
      return;
    }

    setSubmitting(true);
    try {
      await api.login(username.trim(), password);
      navigate('/admin/panel', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş yapılamadı. Lütfen tekrar deneyin.');
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="page-loader" role="status" aria-live="polite">
        <Brand />
        <LoaderCircle size={24} className="spin" aria-hidden="true" />
        <span>Yönetici alanı hazırlanıyor…</span>
      </div>
    );
  }

  return (
    <div className="login-page">
      <aside className="login-visual">
        <div className="login-visual__pattern" aria-hidden="true" />
        <div className="login-visual__top">
          <Brand variant="light" />
        </div>

        <div className="login-visual__art" aria-hidden="true">
          <HeroIllustration hasData={false} />
        </div>

        <div className="login-visual__quote">
          <span className="eyebrow eyebrow--light">Yönetici alanı</span>
          <h1>
            İyi ki varsın,
            <br />
            panoyu sen büyütüyorsun.
          </h1>
          <p>
            Aylık atık ve fatura verilerini buradan ekleyebilir, düzenleyebilirsin. Öğrenciler ve
            ziyaretçiler yalnızca sonuçları görür.
          </p>
        </div>

        <div className="login-visual__foot">Yeşil İz · Okulumuzun dönüşüm günlüğü</div>
      </aside>

      <main className="login-panel">
        <div className="login-panel__top">
          <Link to="/" className="login-back">
            <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
            Siteye dön
          </Link>
        </div>

        <div className="login-card">
          <span className="login-card__icon" aria-hidden="true">
            <LockKeyhole size={23} strokeWidth={2.1} />
          </span>
          <h2>Yönetici girişi</h2>
          <p className="login-card__lead">
            Verileri eklemek ve düzenlemek için hesabına giriş yap.
          </p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label htmlFor="login-username">Kullanıcı adı</label>
              <div className="input-wrap">
                <User size={17} strokeWidth={2.1} aria-hidden="true" />
                <input
                  id="login-username"
                  type="text"
                  name="username"
                  autoComplete="username"
                  placeholder="Kullanıcı adınız"
                  value={username}
                  disabled={submitting}
                  autoFocus
                  onChange={(event) => setUsername(event.target.value)}
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="login-password">Şifre</label>
              <div className="input-wrap input-wrap--password">
                <LockKeyhole size={17} strokeWidth={2.1} aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Şifreniz"
                  value={password}
                  disabled={submitting}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="input-eye"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="form-alert" role="alert">
                <CircleAlert size={17} strokeWidth={2.2} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn btn--primary btn--lg btn--full login-form__submit"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <LoaderCircle size={18} className="spin" aria-hidden="true" />
                  Giriş yapılıyor…
                </>
              ) : (
                <>
                  Giriş yap
                  <ArrowRight size={17} strokeWidth={2.3} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="login-note">
            <ShieldCheck size={15} strokeWidth={2.2} aria-hidden="true" />
            Bu alan yalnızca yöneticiler içindir. Ziyaretçiler verileri değiştiremez.
          </p>
        </div>

        <div className="login-panel__foot">Yeşil İz · Yönetici alanı</div>
      </main>
    </div>
  );
}
