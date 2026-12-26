import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  ExternalLink,
  KeyRound,
  LoaderCircle,
  LogOut,
  Pencil,
  PiggyBank,
  Plus,
  Recycle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';

import { Brand } from '../components/Brand';
import { ChangePasswordModal } from '../admin/ChangePasswordModal';
import { DeleteConfirmModal, type DeleteTarget } from '../admin/DeleteConfirmModal';
import { MonthFormModal } from '../admin/MonthFormModal';
import { Toast, type ToastData } from '../admin/Toast';
import { api, ApiError } from '../lib/api';
import {
  formatCurrency,
  formatDateLong,
  formatMonthLong,
  formatNumber,
  formatWeight,
  nextMonthKey,
} from '../lib/format';
import { MATERIALS, computeImpact, createEmptyRecord, summarize } from '../lib/impact';
import type { MaterialKey, MonthlyRecord, User } from '../types';

function sortDesc(records: MonthlyRecord[]): MonthlyRecord[] {
  return [...records].sort((a, b) => b.month.localeCompare(a.month));
}

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function defaultNewMonth(records: MonthlyRecord[]): string {
  const currentKey = currentMonthKey();
  if (records.length === 0) return currentKey;
  const existing = new Set(records.map((record) => record.month));
  const latest = records.reduce((max, record) => (record.month > max ? record.month : max), '');
  const next = nextMonthKey(latest);
  if (!existing.has(next)) return next;
  if (!existing.has(currentKey)) return currentKey;
  return '';
}

function TableSkeleton() {
  return (
    <div className="admin-table-skeleton" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((row) => (
        <div className="skeleton skeleton--row" key={row} />
      ))}
    </div>
  );
}

type FormState = { mode: 'create' | 'edit'; record: MonthlyRecord };

export function AdminDashboardPage() {
  const navigate = useNavigate();

  const [status, setStatus] = useState<'checking' | 'ready' | 'error'>('checking');
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootKey, setBootKey] = useState(0);
  const [user, setUser] = useState<User | null>(null);

  const [records, setRecords] = useState<MonthlyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [highlightMonth, setHighlightMonth] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // 1) Oturum kontrolü
  useEffect(() => {
    let cancelled = false;
    setStatus('checking');
    setBootError(null);

    api
      .getMe()
      .then((me) => {
        if (cancelled) return;
        if (!me) {
          navigate('/admin', { replace: true });
          return;
        }
        setUser(me);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin', { replace: true });
          return;
        }
        setBootError(err instanceof Error ? err.message : 'Sunucuya ulaşılamadı.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, bootKey]);

  // 2) Kayıtları yükle
  useEffect(() => {
    if (status !== 'ready') return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    api
      .listRecords()
      .then((list) => {
        if (!cancelled) setRecords(sortDesc(list));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          navigate('/admin', { replace: true });
          return;
        }
        setLoadError(err instanceof Error ? err.message : 'Kayıtlar yüklenemedi.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, reloadKey, navigate]);

  // 3) Yeni/güncellenen satırın vurgusunu temizle
  useEffect(() => {
    if (!highlightMonth) return;
    const timer = window.setTimeout(() => setHighlightMonth(null), 3600);
    return () => window.clearTimeout(timer);
  }, [highlightMonth]);

  const ascending = useMemo(
    () => [...records].sort((a, b) => a.month.localeCompare(b.month)),
    [records],
  );
  const totals = useMemo(() => summarize(ascending).totals, [ascending]);
  const latestRecord = ascending.length > 0 ? ascending[ascending.length - 1] : null;

  const rowImpacts = useMemo(
    () => new Map(records.map((record) => [record.month, computeImpact(record)])),
    [records],
  );

  const existingMonths = useMemo(() => records.map((record) => record.month), [records]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('tr-TR');
    if (!query) return records;
    return records.filter((record) =>
      `${formatMonthLong(record.month)} ${record.month} ${record.note}`
        .toLocaleLowerCase('tr-TR')
        .includes(query),
    );
  }, [records, search]);

  const showToast = (kind: ToastData['kind'], message: string) => {
    setToast({ id: Date.now(), kind, message });
  };

  const openCreate = () => {
    setForm({ mode: 'create', record: createEmptyRecord(defaultNewMonth(records)) });
  };

  const openEdit = (record: MonthlyRecord) => {
    setForm({ mode: 'edit', record });
  };

  const handleSaved = (saved: MonthlyRecord, mode: 'create' | 'edit') => {
    setRecords((prev) => {
      const exists = prev.some((record) => record.month === saved.month);
      const next = exists
        ? prev.map((record) => (record.month === saved.month ? saved : record))
        : [...prev, saved];
      return sortDesc(next);
    });
    setForm(null);
    setHighlightMonth(saved.month);
    showToast(
      'success',
      mode === 'create'
        ? `${formatMonthLong(saved.month)} kaydı eklendi. Pano güncellendi.`
        : `${formatMonthLong(saved.month)} kaydı güncellendi.`,
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    if (deleting.kind === 'all') {
      const deletedCount = await api.clearRecords();
      setRecords([]);
      setSearch('');
      setDeleting(null);
      showToast('success', `${deletedCount} aylık kayıt temizlendi.`);
      return;
    }
    const { month } = deleting.record;
    await api.deleteRecord(month);
    setRecords((prev) => prev.filter((record) => record.month !== month));
    setDeleting(null);
    showToast('success', `${formatMonthLong(month)} kaydı silindi.`);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.logout();
    } catch {
      // Oturum zaten kapanmış olabilir; yine de giriş sayfasına dön.
    } finally {
      navigate('/admin', { replace: true });
    }
  };

  if (status === 'checking') {
    return (
      <div className="page-loader" role="status" aria-live="polite">
        <Brand />
        <LoaderCircle size={24} className="spin" aria-hidden="true" />
        <span>Yönetici paneli hazırlanıyor…</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="page-loader page-loader--error">
        <Brand />
        <div className="state-card" role="alert">
          <span className="state-card__icon state-card__icon--coral">
            <CircleAlert size={26} strokeWidth={2.1} aria-hidden="true" />
          </span>
          <h3>Panele şu anda ulaşamadık</h3>
          <p>{bootError ?? 'Sunucuya bağlanırken bir sorun oluştu.'}</p>
          <div className="state-card__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setBootKey((key) => key + 1)}
            >
              <RefreshCw size={16} strokeWidth={2.3} aria-hidden="true" />
              Tekrar dene
            </button>
            <Link to="/" className="btn btn--ghost">
              <ArrowLeft size={16} strokeWidth={2.3} aria-hidden="true" />
              Ana sayfaya dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="container admin-header__inner">
          <div className="admin-header__brand">
            <Brand />
            <span className="admin-header__badge">Yönetici</span>
          </div>

          <div className="admin-header__actions">
            <Link to="/" className="admin-header__btn" title="Herkese açık sayfayı görüntüle">
              <ExternalLink size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Siteyi gör</span>
            </Link>
            <button
              type="button"
              className="admin-header__btn"
              onClick={() => setPasswordOpen(true)}
              title="Şifremi değiştir"
            >
              <KeyRound size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Şifre</span>
            </button>
            <button
              type="button"
              className="admin-header__btn admin-header__btn--exit"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Çıkış yap"
            >
              {loggingOut ? (
                <LoaderCircle size={16} className="spin" aria-hidden="true" />
              ) : (
                <LogOut size={16} strokeWidth={2.2} aria-hidden="true" />
              )}
              <span>Çıkış</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container admin-main">
        <div className="admin-hero">
          <div className="admin-hero__copy">
            <span className="eyebrow">Yönetici Paneli</span>
            <h1>Merhaba, {user?.username}.</h1>
            <p>
              Okulumuzun dönüşüm günlüğünü buradan güncelleyebilirsin. Eklediğin her veri, siteye
              giren herkese anında yansır.
            </p>
          </div>
          <button type="button" className="btn btn--primary btn--lg admin-hero__add" onClick={openCreate}>
            <Plus size={18} strokeWidth={2.6} aria-hidden="true" />
            Yeni ay ekle
          </button>
        </div>

        <div className="admin-stats">
          <article className="admin-stat">
            <span className="admin-stat__icon admin-stat__icon--green" aria-hidden="true">
              <CalendarDays size={21} strokeWidth={2.2} />
            </span>
            <div>
              <span className="admin-stat__label">Kayıtlı ay</span>
              <div className="admin-stat__value">
                <strong>{formatNumber(records.length)}</strong>
                <span>ay</span>
              </div>
              <p>{latestRecord ? `En son ${formatMonthLong(latestRecord.month)}` : 'Henüz kayıt yok'}</p>
            </div>
          </article>

          <article className="admin-stat">
            <span className="admin-stat__icon admin-stat__icon--amber" aria-hidden="true">
              <Recycle size={21} strokeWidth={2.2} />
            </span>
            <div>
              <span className="admin-stat__label">Toplam geri dönüşüm</span>
              <div className="admin-stat__value">
                <strong>{formatNumber(totals.totalWasteKg)}</strong>
                <span>kg</span>
              </div>
              <p>{formatWeight(totals.totalWasteKg)} · 5 atık türü</p>
            </div>
          </article>

          <article className="admin-stat">
            <span className="admin-stat__icon admin-stat__icon--blue" aria-hidden="true">
              <PiggyBank size={21} strokeWidth={2.2} />
            </span>
            <div>
              <span className="admin-stat__label">Toplam fatura tasarrufu</span>
              <div className="admin-stat__value">
                <strong>{formatCurrency(totals.billSavingsTl)}</strong>
              </div>
              <p>Elektrik, su ve doğal gaz</p>
            </div>
          </article>

          <article className="admin-stat">
            <span className="admin-stat__icon admin-stat__icon--coral" aria-hidden="true">
              <RefreshCw size={21} strokeWidth={2.2} />
            </span>
            <div>
              <span className="admin-stat__label">Son güncelleme</span>
              <div className="admin-stat__value admin-stat__value--text">
                <strong>{latestRecord ? formatDateLong(latestRecord.updatedAt) : '—'}</strong>
              </div>
              <p>{latestRecord ? `${formatMonthLong(latestRecord.month)} kaydıyla` : 'Veri bekleniyor'}</p>
            </div>
          </article>
        </div>

        <section className="admin-records" aria-labelledby="records-title">
          <header className="admin-records__head">
            <div>
              <h2 id="records-title">Aylık kayıtlar</h2>
              <p>
                {loading
                  ? 'Kayıtlar yükleniyor…'
                  : `${records.length} ay kayıtlı · en yeniden eskiye`}
              </p>
            </div>

            <div className="admin-records__controls">
              <div className="admin-search">
                <Search size={17} strokeWidth={2.2} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Ay veya not ara…"
                  aria-label="Kayıtlarda ara"
                  value={search}
                  disabled={loading || records.length === 0}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button type="button" onClick={() => setSearch('')} aria-label="Aramayı temizle">
                    <X size={15} />
                  </button>
                )}
              </div>
              {!loading && records.length > 0 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm admin-clear-btn"
                  onClick={() => setDeleting({ kind: 'all', count: records.length })}
                >
                  <Trash2 size={15} strokeWidth={2.2} aria-hidden="true" />
                  Tümünü temizle
                </button>
              )}
            </div>
          </header>

          {loading && <TableSkeleton />}

          {!loading && loadError && (
            <div className="admin-inline-state" role="alert">
              <span className="state-card__icon state-card__icon--coral" aria-hidden="true">
                <CircleAlert size={24} strokeWidth={2.1} />
              </span>
              <h3>Kayıtlar yüklenemedi</h3>
              <p>{loadError}</p>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                <RefreshCw size={15} strokeWidth={2.3} aria-hidden="true" />
                Tekrar dene
              </button>
            </div>
          )}

          {!loading && !loadError && records.length === 0 && (
            <div className="admin-inline-state">
              <span className="state-card__icon state-card__icon--green" aria-hidden="true">
                <Sprout size={26} strokeWidth={2.1} />
              </span>
              <h3>Henüz hiç kayıt yok</h3>
              <p>İlk ayın atık ve fatura bilgilerini ekleyerek panoyu hareketlendir.</p>
              <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
                <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
                İlk ayı ekle
              </button>
            </div>
          )}

          {!loading && !loadError && records.length > 0 && filtered.length === 0 && (
            <div className="admin-inline-state">
              <span className="state-card__icon state-card__icon--amber" aria-hidden="true">
                <Search size={24} strokeWidth={2.1} />
              </span>
              <h3>Eşleşen kayıt bulunamadı</h3>
              <p>“{search}” aramasına uygun bir ay ya da not yok.</p>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSearch('')}>
                Aramayı temizle
              </button>
            </div>
          )}

          {!loading && !loadError && filtered.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Ay</th>
                    <th scope="col">Atık</th>
                    <th scope="col">Fatura tasarrufu</th>
                    <th scope="col">Önlenen karbon</th>
                    <th scope="col">Tasarruf edilen su</th>
                    <th scope="col">Ayın notu</th>
                    <th scope="col" className="admin-table__actions-head">
                      İşlemler
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((record) => {
                    const impact = rowImpacts.get(record.month);
                    if (!impact) return null;
                    const topKey = MATERIALS.reduce<MaterialKey>(
                      (best, mat) =>
                        impact.byMaterial[mat.key] > impact.byMaterial[best] ? mat.key : best,
                      'paper',
                    );
                    const topLabel =
                      MATERIALS.find((mat) => mat.key === topKey)?.label ?? 'Kâğıt';
                    const savingsBreakdown = `Elektrik ${formatCurrency(
                      impact.utilities.electricity.savingTl,
                    )} · Su ${formatCurrency(impact.utilities.water.savingTl)} · Doğal gaz ${formatCurrency(
                      impact.utilities.gas.savingTl,
                    )}`;

                    return (
                      <tr
                        key={record.month}
                        className={highlightMonth === record.month ? 'is-highlighted' : ''}
                      >
                        <td>
                          <div className="table-month">
                            <strong>{formatMonthLong(record.month)}</strong>
                            <span>Son kayıt: {formatDateLong(record.updatedAt)}</span>
                          </div>
                        </td>
                        <td>
                          <div className="table-metric">
                            <strong>{formatNumber(impact.totalWasteKg)} kg</strong>
                            <span>En çok {topLabel.toLocaleLowerCase('tr-TR')}</span>
                          </div>
                        </td>
                        <td>
                          <div
                            className={`table-metric${impact.billSavingsTl < 0 ? ' is-negative' : ''}`}
                            title={savingsBreakdown}
                          >
                            <strong>{formatCurrency(impact.billSavingsTl)}</strong>
                            <span>{impact.billSavingsTl >= 0 ? 'tasarruf' : 'aşım'}</span>
                          </div>
                        </td>
                        <td>
                          <div className="table-metric">
                            <strong>{formatNumber(impact.co2SavedKg)} kg</strong>
                            <span>CO₂e</span>
                          </div>
                        </td>
                        <td>
                          <div className="table-metric">
                            <strong>{formatNumber(impact.waterSavedL)} L</strong>
                            <span>su</span>
                          </div>
                        </td>
                        <td>
                          <p className="table-note" title={record.note || undefined}>
                            {record.note || '—'}
                          </p>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn icon-btn--sm"
                              onClick={() => openEdit(record)}
                              aria-label={`${formatMonthLong(record.month)} kaydını düzenle`}
                              title="Düzenle"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn--sm icon-btn--danger"
                              onClick={() => setDeleting({ kind: 'single', record })}
                              aria-label={`${formatMonthLong(record.month)} kaydını sil`}
                              title="Sil"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="admin-footnote">
          <ShieldCheck size={15} strokeWidth={2.2} aria-hidden="true" />
          Herkese açık sayfa yalnızca sonuçları gösterir; veriler yalnızca bu panelden değiştirilebilir.
          Kaydettiğin anda yayınlanır.
        </p>
      </main>

      {form && (
        <MonthFormModal
          key={`${form.mode}-${form.record.month}`}
          mode={form.mode}
          initialRecord={form.record}
          existingMonths={existingMonths}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
        />
      )}

      {deleting && (
        <DeleteConfirmModal
          target={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {passwordOpen && (
        <ChangePasswordModal
          onClose={() => setPasswordOpen(false)}
          onSaved={() => {
            setPasswordOpen(false);
            showToast('success', 'Şifreniz güncellendi.');
          }}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
