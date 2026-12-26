import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  Calculator,
  CircleAlert,
  Droplets,
  Heart,
  Info,
  Leaf,
  PiggyBank,
  Recycle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  Zap,
} from 'lucide-react';

import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { HeroIllustration } from '../components/HeroIllustration';
import { KpiCard } from '../components/KpiCard';
import { StackedBarChart } from '../components/charts/StackedBarChart';
import { DonutChart } from '../components/charts/DonutChart';
import { UtilityCard } from '../components/charts/UtilityCard';
import { EQUIVALENT_ICONS, MATERIAL_ICONS, UTILITY_ICONS } from '../components/icons';
import { api, ApiError } from '../lib/api';
import {
  formatCurrency,
  formatDateLong,
  formatMonthLong,
  formatNumber,
  formatPeriod,
  formatTon,
  formatWeight,
} from '../lib/format';
import { MATERIALS, UTILITIES, computeImpact, summarize } from '../lib/impact';
import { useReveal } from '../lib/useReveal';
import type { ImpactResponse, MaterialKey, MonthImpact, RangeKey } from '../types';

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string; count: number | null }> = [
  { key: '6', label: 'Son 6 ay', count: 6 },
  { key: '12', label: 'Son 12 ay', count: 12 },
  { key: 'all', label: 'Tümü', count: null },
];

const MARQUEE_ITEMS = [
  'Kâğıt',
  'Plastik',
  'Metal',
  'Cam',
  'Organik',
  'Daha az fatura',
  'Daha çok gelecek',
  'Biraz daha yeşil',
];

function deltaPercent(current: number, previous: number, hasPrevious: boolean): number | null {
  if (!hasPrevious) return null;
  if (Math.abs(previous) < 0.0001) return Math.abs(current) < 0.0001 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function DashboardSkeleton() {
  return (
    <div className="impact-dashboard" aria-hidden="true">
      <div className="skeleton skeleton--period" />
      <div className="kpi-grid">
        {[0, 1, 2, 3].map((item) => (
          <div className="skeleton skeleton--kpi" key={item} />
        ))}
      </div>
      <div className="charts-grid">
        <div className="skeleton skeleton--chart" />
        <div className="skeleton skeleton--chart" />
      </div>
    </div>
  );
}

export function HomePage() {
  const [data, setData] = useState<ImpactResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<RangeKey>('12');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getImpact()
      .then((response) => {
        if (cancelled) return;
        setData(response);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError || err instanceof Error
            ? err.message
            : 'Veriler şu anda yüklenemedi.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const hasData = !loading && !error && Boolean(data) && (data?.records.length ?? 0) > 0;
  useReveal(!loading);

  const allRecords = useMemo(() => {
    const records = data?.records ?? [];
    return [...records].sort((a, b) => a.month.localeCompare(b.month));
  }, [data]);

  const derived = useMemo(() => {
    const selectedCount = RANGE_OPTIONS.find((opt) => opt.key === range)?.count ?? null;
    const selectedRecords =
      selectedCount === null ? allRecords : allRecords.slice(-selectedCount);
    const startIndex =
      selectedCount === null ? 0 : Math.max(0, allRecords.length - selectedCount);
    const previousRecords =
      selectedCount === null
        ? []
        : allRecords.slice(Math.max(0, startIndex - selectedCount), startIndex);

    const selected = summarize(selectedRecords);
    const previous = summarize(previousRecords);
    const heroRecords = allRecords.slice(-12);
    const hero = summarize(heroRecords);

    return {
      selectedCount: selectedRecords.length,
      selected,
      previous,
      hasPrevious: previousRecords.length > 0,
      hero,
      heroCount: heroRecords.length,
    };
  }, [allRecords, range]);

  const latestRecord = allRecords.length > 0 ? allRecords[allRecords.length - 1] : null;
  const latestImpact = useMemo<MonthImpact | null>(
    () => (latestRecord ? computeImpact(latestRecord) : null),
    [latestRecord],
  );

  const starMaterialKey: MaterialKey | null = useMemo(() => {
    if (!latestImpact) return null;
    return MATERIALS.reduce<MaterialKey>(
      (best, mat) =>
        latestImpact.byMaterial[mat.key] > latestImpact.byMaterial[best] ? mat.key : best,
      'paper',
    );
  }, [latestImpact]);
  const starMaterial = starMaterialKey
    ? MATERIALS.find((mat) => mat.key === starMaterialKey)?.label ?? null
    : null;

  const { selected, previous, hasPrevious, hero, heroCount, selectedCount } = derived;
  const totals = selected.totals;
  const prevTotals = previous.totals;
  const months = selected.monthly.map((item) => item.month);
  const periodLabel = months.length > 0 ? formatPeriod(months) : '';
  const latestNote = latestRecord?.note?.trim() ? latestRecord : null;

  const delta = (() => {
    const count = selected.monthly.length;
    const prevCount = previous.monthly.length;
    const hasPrev = hasPrevious && count > 0 && prevCount > 0;
    const avg = (total: number, n: number) => (n > 0 ? total / n : 0);
    return {
      waste: deltaPercent(
        avg(totals.totalWasteKg, count),
        avg(prevTotals.totalWasteKg, prevCount),
        hasPrev,
      ),
      co2: deltaPercent(
        avg(totals.co2SavedKg, count),
        avg(prevTotals.co2SavedKg, prevCount),
        hasPrev,
      ),
      savings: deltaPercent(
        avg(totals.billSavingsTl, count),
        avg(prevTotals.billSavingsTl, prevCount),
        hasPrev,
      ),
      water: deltaPercent(
        avg(totals.waterSavedL, count),
        avg(prevTotals.waterSavedL, prevCount),
        hasPrev,
      ),
      note: prevCount === count ? 'önceki döneme göre' : 'aylık ortalamaya göre',
    };
  })();

  return (
    <div className="site" id="top">
      <a className="skip-link" href="#main-content">
        İçeriğe geç
      </a>
      <Header />

      <main id="main-content">
        {/* ---------------------------------------------------------------- HERO */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__blob hero__blob--one" aria-hidden="true" />
          <div className="hero__blob hero__blob--two" aria-hidden="true" />
          <div className="container hero__inner">
            <div className="hero__copy">
              <span className="eyebrow hero__eyebrow hero-anim hero-anim--1">
                <Sprout size={15} strokeWidth={2.4} aria-hidden="true" />
                Okulumuzun dönüşüm günlüğü
              </span>

              <h1 id="hero-title" className="hero__title hero-anim hero-anim--2">
                Küçük adımlar,
                <br />
                koca bir <span className="hero__hl">yeşil iz.</span>
              </h1>

              <p className="hero__lead hero-anim hero-anim--3">
                Topladığımız her kâğıt, her şişe, her kutu; daha az fatura, daha temiz bir hava ve
                hep birlikte büyüyen bir fark demek. Okulumuzun aylık geri dönüşüm ve tasarruf
                hikâyesine göz at.
              </p>

              <div className="hero__actions hero-anim hero-anim--4">
                <a href="#etki" className="btn btn--primary btn--lg">
                  Etkiyi keşfet
                  <ArrowDown size={17} strokeWidth={2.4} aria-hidden="true" />
                </a>
                <a href="#hesaplama" className="btn btn--ghost btn--lg">
                  <Calculator size={17} strokeWidth={2.2} aria-hidden="true" />
                  Nasıl hesaplıyoruz?
                </a>
              </div>

              <p className="hero__trust hero-anim hero-anim--5">
                <ShieldCheck size={16} strokeWidth={2.2} aria-hidden="true" />
                Veriler okulumuzun aylık toplama ve fatura kayıtlarından gelir.
              </p>

              <dl className="hero-stats hero-anim hero-anim--6">
                <div className="hero-stats__item">
                  <dt>{heroCount === 12 ? 'Son 12 ayda geri dönüşüm' : 'Geri dönüşüm'}</dt>
                  <dd>
                    {loading
                      ? '…'
                      : hasData
                        ? formatWeight(hero.totals.totalWasteKg)
                        : '—'}
                  </dd>
                </div>
                <div className="hero-stats__item">
                  <dt>Fatura tasarrufu</dt>
                  <dd>
                    {loading
                      ? '…'
                      : hasData
                        ? formatCurrency(hero.totals.billSavingsTl)
                        : '—'}
                  </dd>
                </div>
                <div className="hero-stats__item">
                  <dt>Önlenen karbon</dt>
                  <dd>
                    {loading ? '…' : hasData ? formatTon(hero.totals.co2SavedKg) : '—'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="hero__visual hero-anim hero-anim--art">
              <HeroIllustration
                hasData={hasData}
                wasteKg={latestImpact?.totalWasteKg ?? 0}
                savingsTl={latestImpact?.billSavingsTl ?? 0}
                starMaterial={starMaterial}
              />
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------- MARQUEE */}
        <div className="marquee" aria-hidden="true">
          <div className="marquee__track">
            {[0, 1].map((copy) => (
              <div className="marquee__group" key={copy}>
                {MARQUEE_ITEMS.map((item) => (
                  <span className="marquee__item" key={`${copy}-${item}`}>
                    <Sparkles size={15} strokeWidth={2.2} />
                    {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ------------------------------------------------------------- ETKİ PANOSU */}
        <section className="section impact-section" id="etki" aria-labelledby="impact-title">
          <div className="container">
            <div className="section-head impact-head" data-reveal>
              <div className="section-head__text">
                <span className="eyebrow">Etki Panosu</span>
                <h2 id="impact-title">Rakamlar güzel şeyler anlatıyor.</h2>
                <p>
                  Her ay topladığımız atıkları ve faturalarımızdaki değişimi tek bir yerde izleyin.
                  Dönemi seçin, gerisini rakamlar anlatsın.
                </p>
              </div>

              {hasData && (
                <div className="impact-controls">
                  <span className="impact-controls__label" id="range-label">
                    Dönem
                  </span>
                  <div className="segmented" role="group" aria-labelledby="range-label">
                    {RANGE_OPTIONS.map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        className={`segmented__btn${range === option.key ? ' is-active' : ''}`}
                        aria-pressed={range === option.key}
                        onClick={() => setRange(option.key)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {loading && (
              <>
                <span className="sr-only" role="status">
                  Etki verileri yükleniyor…
                </span>
                <DashboardSkeleton />
              </>
            )}

            {!loading && error && (
              <div className="state-card" role="alert">
                <span className="state-card__icon state-card__icon--coral">
                  <CircleAlert size={26} strokeWidth={2.1} aria-hidden="true" />
                </span>
                <h3>Veriler şu anda bize ulaşamadı</h3>
                <p>{error}</p>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setReloadKey((key) => key + 1)}
                >
                  <RefreshCw size={16} strokeWidth={2.3} aria-hidden="true" />
                  Tekrar dene
                </button>
              </div>
            )}

            {!loading && !error && allRecords.length === 0 && (
              <div className="state-card">
                <span className="state-card__icon state-card__icon--green">
                  <Sprout size={28} strokeWidth={2.1} aria-hidden="true" />
                </span>
                <h3>Henüz yayınlanmış bir ay yok</h3>
                <p>
                  İlk ay verisi eklendiğinde grafikler, tasarruf özeti ve tatlı karşılıklar burada
                  belirecek. Tohum toprakta, sabırla bekliyoruz.
                </p>
                <Link to="/admin" className="btn btn--primary">
                  Yönetici paneli
                  <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
                </Link>
              </div>
            )}

            {hasData && (
              <div className="impact-dashboard">
                <div className="period-bar" data-reveal>
                  <div className="period-bar__main">
                    <CalendarDays size={16} strokeWidth={2.2} aria-hidden="true" />
                    <strong>{periodLabel}</strong>
                    <span className="period-bar__sep" aria-hidden="true">
                      •
                    </span>
                    <span>{selectedCount} aylık veri</span>
                  </div>
                  <div className="period-bar__updated">
                    <RefreshCw size={13} strokeWidth={2.2} aria-hidden="true" />
                    Son güncelleme: {formatDateLong(data?.updatedAt)}
                  </div>
                </div>

                <div className="kpi-grid" data-reveal>
                  <KpiCard
                    label="Geri dönüştürülen atık"
                    value={formatNumber(totals.totalWasteKg)}
                    unit="kg"
                    icon={Recycle}
                    accent="green"
                    variant="feature"
                    deltaPct={delta.waste}
                    deltaNote={delta.note}
                    series={selected.monthly.map((item) => item.totalWasteKg)}
                    sparkColor="#D8EC7A"
                  />
                  <KpiCard
                    label="Önlenen karbon"
                    value={formatNumber(totals.co2SavedKg)}
                    unit="kg CO₂e"
                    icon={Leaf}
                    accent="green"
                    deltaPct={delta.co2}
                    deltaNote={delta.note}
                    series={selected.monthly.map((item) => item.co2SavedKg)}
                    sparkColor="#3F8F68"
                  />
                  <KpiCard
                    label="Fatura tasarrufu"
                    value={formatCurrency(totals.billSavingsTl)}
                    unit=""
                    icon={PiggyBank}
                    accent="amber"
                    deltaPct={delta.savings}
                    deltaNote={delta.note}
                    series={selected.monthly.map((item) => item.billSavingsTl)}
                    sparkColor="#D39225"
                  />
                  <KpiCard
                    label="Tasarruf edilen su"
                    value={formatNumber(totals.waterSavedL)}
                    unit="L"
                    icon={Droplets}
                    accent="blue"
                    deltaPct={delta.water}
                    deltaNote={delta.note}
                    series={selected.monthly.map((item) => item.waterSavedL)}
                    sparkColor="#4A96BC"
                  />
                </div>

                <div className="charts-grid">
                  <article className="panel panel--bars" data-reveal>
                    <header className="panel__head">
                      <div>
                        <h3>Aylık geri dönüşüm</h3>
                        <p>Toplanan atıkların türlere göre dağılımı</p>
                      </div>
                      <span className="panel__badge">{formatNumber(totals.totalWasteKg)} kg</span>
                    </header>
                    <StackedBarChart monthly={selected.monthly} />
                  </article>

                  <article className="panel panel--donut" data-reveal>
                    <header className="panel__head">
                      <div>
                        <h3>Hangi atık ne kadar?</h3>
                        <p>Dönemin toplamı içindeki paylar</p>
                      </div>
                    </header>
                    <DonutChart
                      byMaterial={totals.byMaterial}
                      materialPct={totals.materialPct}
                      totalWasteKg={totals.totalWasteKg}
                      monthCount={selectedCount}
                    />
                  </article>
                </div>

                <div className="utilities-block" data-reveal>
                  <div className="block-head">
                    <div>
                      <span className="eyebrow eyebrow--small">Faturalar</span>
                      <h3>Faturalar ne anlatıyor?</h3>
                      <p>
                        Tüketimimizi geçen yılın aynı ayıyla kıyaslıyoruz. Tasarruf cebimizde,
                        faydası doğada.
                      </p>
                    </div>
                    <div className="block-head__total">
                      <span>Toplam fatura tasarrufu</span>
                      <strong>{formatCurrency(totals.billSavingsTl)}</strong>
                    </div>
                  </div>

                  <div className="utilities-grid">
                    {UTILITIES.map((meta) => (
                      <UtilityCard
                        key={meta.key}
                        meta={meta}
                        totals={totals.utilities[meta.key]}
                        monthly={selected.monthly}
                      />
                    ))}
                  </div>
                </div>

                {latestNote && (
                  <aside className="note-banner" data-reveal>
                    <span className="note-banner__icon" aria-hidden="true">
                      <Heart size={20} strokeWidth={2.2} />
                    </span>
                    <div>
                      <span className="note-banner__label">
                        Panodan not · {latestNote ? formatMonthLong(latestNote.month) : ''}
                      </span>
                      <p>“{latestNote.note}”</p>
                    </div>
                  </aside>
                )}
              </div>
            )}
          </div>
        </section>

        {/* --------------------------------------------------------- NEYE DÖNÜŞÜYOR */}
        {hasData && (
          <section className="section equivalents-section" id="karsilik" aria-labelledby="equiv-title">
            <div className="container">
              <div className="equivalents-box">
                <div className="equivalents-head" data-reveal>
                  <div>
                    <span className="eyebrow">Neye dönüşüyor?</span>
                    <h2 id="equiv-title">Rakamların tatlı karşılığı.</h2>
                  </div>
                  <p>
                    Seçtiğin dönemdeki tasarruf; ağaçlara, defterlere ve pırıl pırıl bir gökyüzüne
                    karışınca böyle görünüyor.
                  </p>
                </div>

                <div className="equiv-grid">
                  {selected.equivalents.map((eq, index) => {
                    const Icon = EQUIVALENT_ICONS[eq.key];
                    return (
                      <article
                        className="equiv-card"
                        key={eq.key}
                        data-reveal
                        style={{ '--reveal-delay': `${index * 65}ms` } as CSSProperties}
                      >
                        <span className="equiv-card__icon" aria-hidden="true">
                          <Icon size={22} strokeWidth={2.1} />
                        </span>
                        <div className="equiv-card__value">
                          <strong>{formatNumber(eq.value)}</strong>
                          <span>{eq.unit}</span>
                        </div>
                        <h3>{eq.title}</h3>
                        <p>{eq.description}</p>
                      </article>
                    );
                  })}
                </div>

                <p className="equivalents-foot">
                  <Info size={14} strokeWidth={2.2} aria-hidden="true" />
                  Karşılıklar yaklaşık değerlerdir ve seçili dönemin toplam etkisine göre hesaplanır.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* -------------------------------------------------------- NASIL HESAPLIYORUZ */}
        <section className="section method-section" id="hesaplama" aria-labelledby="method-title">
          <div className="method-section__glow" aria-hidden="true" />
          <div className="container method-grid">
            <div className="method-intro" data-reveal>
              <span className="eyebrow eyebrow--light">Şeffaf hesap</span>
              <h2 id="method-title">
                Bu rakamlar
                <br />
                nereden geliyor?
              </h2>
              <p>
                Her ayın verisi yönetici panelinden tek tek girilir. Tasarrufu, geçen yılın aynı
                ayındaki tüketim ve fatura tutarıyla karşılaştırarak hesaplıyoruz. Sonra tümünü etki
                katsayılarıyla anlamlı karşılıklara çeviriyoruz.
              </p>

              <ol className="method-steps">
                <li>
                  <span className="method-steps__num">01</span>
                  <div>
                    <h3>Veriyi topla</h3>
                    <p>
                      Kâğıt, plastik, metal, cam ve organik atık miktarları; elektrik, su ve doğal
                      gaz tüketimleriyle faturaları aylık olarak kaydedilir.
                    </p>
                  </div>
                </li>
                <li>
                  <span className="method-steps__num">02</span>
                  <div>
                    <h3>Referansla kıyasla</h3>
                    <p>
                      Tasarruf = geçen yıl aynı ay − bu ay. Tüketim düştüyse aradaki fark kazancımız
                      olur; artış olduysa dürüstçe eksi olarak görünür.
                    </p>
                  </div>
                </li>
                <li>
                  <span className="method-steps__num">03</span>
                  <div>
                    <h3>Etkiye çevir</h3>
                    <p>
                      Katsayılarla önlenen karbon, kazanılan su ve enerji hesaplanır; ağaç, defter,
                      duş gibi günlük hayattan karşılıklara dönüştürülür.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            <div className="factor-cards" data-reveal>
              <div className="factor-card">
                <header className="factor-card__head">
                  <span className="factor-card__icon">
                    <Recycle size={19} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Atık katsayıları</h3>
                    <p>1 kg geri dönüşümün yaklaşık karşılığı</p>
                  </div>
                </header>
                <div className="factor-table">
                  {MATERIALS.map((mat) => (
                    <div className="factor-row" key={mat.key}>
                      <span className="factor-row__name">
                        <i style={{ background: mat.color }} />
                        {mat.label}
                      </span>
                      <span className="factor-row__val">
                        {formatNumber(mat.co2PerKg, 1)} kg CO₂e
                      </span>
                      <span className="factor-row__extra">
                        {mat.waterLPerKg > 0
                          ? `${formatNumber(mat.waterLPerKg)} L su`
                          : mat.energyKwhPerKg > 0
                            ? `${formatNumber(mat.energyKwhPerKg, 1)} kWh enerji`
                            : 'kompost'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="factor-card">
                <header className="factor-card__head">
                  <span className="factor-card__icon factor-card__icon--amber">
                    <Zap size={19} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>Fatura katsayıları</h3>
                    <p>Tüketimde 1 birimlik azalmanın etkisi</p>
                  </div>
                </header>
                <div className="factor-table">
                  {UTILITIES.map((util) => {
                    const Icon = UTILITY_ICONS[util.key];
                    return (
                      <div className="factor-row factor-row--utility" key={util.key}>
                        <span className="factor-row__name">
                          <i style={{ background: util.color }} />
                          <Icon size={15} strokeWidth={2.2} aria-hidden="true" />
                          {util.label}
                        </span>
                        <span className="factor-row__val">
                          {formatNumber(util.co2PerUnit, 2)} kg CO₂e / {util.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="factor-formula">
                  <span>Fatura tasarrufu</span>
                  <strong>geçen yılın faturası − bu ayın faturası</strong>
                </div>
              </div>

              <p className="factor-disclaimer">
                <Info size={15} strokeWidth={2.2} aria-hidden="true" />
                Katsayılar eğitim amaçlı yaklaşık değerlerdir; uluslararası ortalamalardan (EPA,
                DEFRA, IEA) derlenmiştir. Fatura tasarrufu doğrudan girilen fatura tutarlarından
                hesaplanır.
              </p>
            </div>
          </div>
        </section>

        {/* --------------------------------------------------------------- REHBER */}
        <section className="section guide-section" id="rehber" aria-labelledby="guide-title">
          <div className="container">
            <div className="section-head section-head--center" data-reveal>
              <span className="eyebrow">Atık rehberi</span>
              <h2 id="guide-title">Doğru şey, doğru kutuya.</h2>
              <p>
                Geri dönüşümün en tatlı hali, işini kolaylaştırmak. Beş küçük alışkanlık, kocaman bir
                fark.
              </p>
            </div>

            <div className="guide-grid">
              {MATERIALS.map((mat, index) => {
                const Icon = MATERIAL_ICONS[mat.key];
                return (
                  <article
                    className="guide-card"
                    key={mat.key}
                    data-reveal
                    style={
                      {
                        '--reveal-delay': `${index * 55}ms`,
                        '--mat-color': mat.color,
                        '--mat-soft': mat.soft,
                      } as CSSProperties
                    }
                  >
                    <div className="guide-card__top">
                      <span className="guide-card__icon" aria-hidden="true">
                        <Icon size={24} strokeWidth={2.1} />
                      </span>
                      <span className="guide-card__num">0{index + 1}</span>
                    </div>
                    <h3>{mat.label}</h3>
                    <p className="guide-card__tip">{mat.tip}</p>
                    <span className="guide-card__bin">
                      <i aria-hidden="true" />
                      {mat.bin}
                    </span>
                  </article>
                );
              })}
            </div>

            <div className="guide-cta" data-reveal>
              <span className="guide-cta__icon" aria-hidden="true">
                <Sprout size={26} strokeWidth={2.2} />
              </span>
              <div className="guide-cta__text">
                <h3>Küçük bir alışkanlık, yarın için büyük bir nefes.</h3>
                <p>
                  Bir kutuya doğru şeyi atmak sadece bir saniye sürer. O saniye, buradaki bütün
                  rakamları büyütüyor.
                </p>
              </div>
              <a href="#etki" className="btn btn--primary">
                Etkiyi yeniden gör
                <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
