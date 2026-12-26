import { useMemo, useState, type FormEvent, type WheelEvent } from 'react';
import {
  CalendarDays,
  CircleAlert,
  LoaderCircle,
  Save,
  X,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { formatCurrency, formatMonthLong, formatNumber } from '../lib/format';
import {
  MATERIALS,
  MONTH_RE,
  UTILITIES,
  computeImpact,
  normalizeRecord,
} from '../lib/impact';
import { UTILITY_ICONS } from '../components/icons';
import { useModalA11y } from '../lib/useModalA11y';
import type {
  MaterialKey,
  MonthlyRecord,
  UtilityKey,
  UtilityValues,
} from '../types';

type UtilityForm = Record<keyof UtilityValues, string>;

interface FormState {
  month: string;
  note: string;
  waste: Record<MaterialKey, string>;
  utilities: Record<UtilityKey, UtilityForm>;
}

interface MonthFormModalProps {
  mode: 'create' | 'edit';
  initialRecord: MonthlyRecord;
  existingMonths: string[];
  onClose: () => void;
  onSaved: (record: MonthlyRecord, mode: 'create' | 'edit') => void;
}

const UTIL_ICON_INK: Record<UtilityKey, string> = {
  electricity: '#A06A0B',
  water: '#2E7BA1',
  gas: '#B05635',
};

const UTILITY_FIELDS: Array<{ field: keyof UtilityValues; label: string }> = [
  { field: 'usage', label: 'Bu ay tüketim' },
  { field: 'bill', label: 'Bu ay fatura' },
  { field: 'reference', label: 'Geçen yıl tüketim' },
  { field: 'referenceBill', label: 'Geçen yıl fatura' },
];

function toInput(value: number | undefined, blankZero: boolean): string {
  const n = Number.isFinite(value) ? Number(value) : 0;
  if (blankZero && n === 0) return '';
  return String(n);
}

function toNumber(value: string): number {
  const normalized = String(value).replace(',', '.').trim();
  if (normalized === '') return 0;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

function buildPayload(form: FormState): MonthlyRecord {
  return {
    month: form.month,
    note: form.note,
    waste: Object.fromEntries(
      MATERIALS.map((mat) => [mat.key, toNumber(form.waste[mat.key])]),
    ) as Record<MaterialKey, number>,
    utilities: Object.fromEntries(
      UTILITIES.map((util) => {
        const source = form.utilities[util.key];
        return [
          util.key,
          {
            usage: toNumber(source.usage),
            reference: toNumber(source.reference),
            bill: toNumber(source.bill),
            referenceBill: toNumber(source.referenceBill),
          },
        ];
      }),
    ) as Record<UtilityKey, UtilityValues>,
  };
}

function preventWheelBlur(event: WheelEvent<HTMLInputElement>) {
  event.currentTarget.blur();
}

export function MonthFormModal({
  mode,
  initialRecord,
  existingMonths,
  onClose,
  onSaved,
}: MonthFormModalProps) {
  const isNew = mode === 'create';
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [monthError, setMonthError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(() => ({
    month: initialRecord.month ?? '',
    note: initialRecord.note ?? '',
    waste: Object.fromEntries(
      MATERIALS.map((mat) => [mat.key, toInput(initialRecord.waste?.[mat.key], isNew)]),
    ) as Record<MaterialKey, string>,
    utilities: Object.fromEntries(
      UTILITIES.map((util) => {
        const source = initialRecord.utilities?.[util.key];
        return [
          util.key,
          {
            usage: toInput(source?.usage, isNew),
            reference: toInput(source?.reference, isNew),
            bill: toInput(source?.bill, isNew),
            referenceBill: toInput(source?.referenceBill, isNew),
          },
        ];
      }),
    ) as Record<UtilityKey, UtilityForm>,
  }));

  const dialogRef = useModalA11y(onClose, saving);
  const payload = useMemo(() => buildPayload(form), [form]);
  const preview = useMemo(() => computeImpact(payload), [payload]);
  const monthIsValid = MONTH_RE.test(form.month);

  const updateWaste = (key: MaterialKey, value: string) => {
    setForm((prev) => ({ ...prev, waste: { ...prev.waste, [key]: value } }));
  };

  const updateUtility = (key: UtilityKey, field: keyof UtilityValues, value: string) => {
    setForm((prev) => ({
      ...prev,
      utilities: {
        ...prev.utilities,
        [key]: { ...prev.utilities[key], [field]: value },
      },
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSubmitError(null);
    setMonthError(null);

    if (!monthIsValid) {
      setMonthError('Lütfen kayıt için geçerli bir ay seçin.');
      return;
    }
    if (isNew && existingMonths.includes(form.month)) {
      setMonthError(
        `${formatMonthLong(form.month)} için zaten bir kayıt var. Mevcut kaydı listeden düzenleyebilirsin.`,
      );
      return;
    }

    const normalized = normalizeRecord(payload);
    if (!normalized.ok) {
      setSubmitError(normalized.errors.join(' '));
      return;
    }

    setSaving(true);
    try {
      const saved = isNew
        ? await api.createRecord(normalized.value)
        : await api.updateRecord(normalized.value.month, normalized.value);
      onSaved(saved, mode);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setMonthError(error.message);
      } else {
        setSubmitError(
          error instanceof Error ? error.message : 'Kayıt sırasında bir sorun oluştu.',
        );
      }
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="modal modal--form"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-modal-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="modal__head">
          <div className="modal__head-title">
            <span className="modal__icon">
              <CalendarDays size={21} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div>
              <h2 id="record-modal-title">
                {isNew ? 'Yeni ay ekle' : `${formatMonthLong(initialRecord.month)} kaydını düzenle`}
              </h2>
              <p>
                {isNew
                  ? 'Ayın atık miktarlarını ve fatura bilgilerini gir; panoya anında yansısın.'
                  : 'Bilgileri güncelle; panodaki tüm hesaplamalar otomatik yenilensin.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={saving}
            aria-label="Pencereyi kapat"
          >
            <X size={20} />
          </button>
        </div>

        <form className="record-form" onSubmit={handleSubmit} noValidate>
          <div className="modal__body">
            {(monthError || submitError) && (
              <div className="form-alert" role="alert">
                <CircleAlert size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>{monthError ?? submitError}</span>
              </div>
            )}

            <section className="form-section">
              <div className="form-section__head">
                <h3>Ay bilgisi</h3>
                <p>Her ay için tek kayıt tutulur.</p>
              </div>
              <div className="form-month-row">
                <div className="field-group">
                  <label htmlFor="record-month">Kayıt ayı</label>
                  <div className={`input-wrap input-wrap--month${monthError ? ' has-error' : ''}`}>
                    <CalendarDays size={16} strokeWidth={2.1} aria-hidden="true" />
                    <input
                      id="record-month"
                      type="month"
                      min="2000-01"
                      max="2100-12"
                      value={form.month}
                      disabled={!isNew || saving}
                      data-autofocus={isNew ? '' : undefined}
                      onChange={(event) => {
                        setForm((prev) => ({ ...prev, month: event.target.value }));
                        setMonthError(null);
                      }}
                    />
                  </div>
                </div>
                <div className="form-month-preview" aria-live="polite">
                  {monthIsValid ? (
                    <>
                      <span>Seçilen dönem</span>
                      <strong>{formatMonthLong(form.month)}</strong>
                    </>
                  ) : (
                    <span className="form-month-preview__empty">Henüz ay seçilmedi</span>
                  )}
                </div>
              </div>
              {!isNew && (
                <p className="form-hint">
                  Ay bilgisi kayıt oluşturulduktan sonra değiştirilemez. Farklı bir ay için yeni
                  kayıt ekleyebilirsin.
                </p>
              )}
            </section>

            <section className="form-section">
              <div className="form-section__head">
                <h3>Geri dönüştürülen atıklar</h3>
                <p>Bu ay toplanan net miktarlar (kg)</p>
              </div>
              <div className="waste-input-grid">
                {MATERIALS.map((mat) => (
                  <div className="field-group" key={mat.key}>
                    <label htmlFor={`waste-${mat.key}`}>
                      <i className="dot" style={{ background: mat.color }} aria-hidden="true" />
                      {mat.label}
                    </label>
                    <div className="input-wrap">
                      <input
                        id={`waste-${mat.key}`}
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        placeholder="0"
                        value={form.waste[mat.key]}
                        disabled={saving}
                        onWheel={preventWheelBlur}
                        onChange={(event) => updateWaste(mat.key, event.target.value)}
                      />
                      <span className="input-unit">kg</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="form-section">
              <div className="form-section__head">
                <h3>Faturalar</h3>
                <p>
                  Bu ayı geçen yılın aynı ayıyla karşılaştırın. Tasarruf, geçen yılın değerinden bu
                  ayki değerin çıkarılmasıyla hesaplanır.
                </p>
              </div>

              <div className="utility-form-list">
                {UTILITIES.map((util) => {
                  const Icon = UTILITY_ICONS[util.key];
                  const utilPreview = preview.utilities[util.key];
                  const diff = utilPreview.savingTl;
                  const badgeText =
                    diff > 0.004
                      ? `Tasarruf ${formatCurrency(diff)}`
                      : diff < -0.004
                        ? `Aşım ${formatCurrency(Math.abs(diff))}`
                        : 'Fark yok';
                  const badgeClass =
                    diff < -0.004
                      ? ' is-negative'
                      : diff <= 0.004
                        ? ' is-neutral'
                        : '';

                  return (
                    <div className={`utility-form utility-form--${util.key}`} key={util.key}>
                      <div className="utility-form__head">
                        <div className="utility-form__name">
                          <span
                            className="utility-form__icon"
                            style={{ background: util.soft, color: UTIL_ICON_INK[util.key] }}
                          >
                            <Icon size={17} strokeWidth={2.2} aria-hidden="true" />
                          </span>
                          <div>
                            <h4>{util.label}</h4>
                            <span>
                              Tüketim: {util.unit} · Fatura: ₺
                            </span>
                          </div>
                        </div>
                        <span className={`utility-form__badge${badgeClass}`}>{badgeText}</span>
                      </div>

                      <div className="utility-form__grid">
                        {UTILITY_FIELDS.map(({ field, label }) => {
                          const suffix = field === 'bill' || field === 'referenceBill' ? '₺' : util.unit;
                          const inputId = `util-${util.key}-${field}`;
                          return (
                            <div className="field-group" key={field}>
                              <label htmlFor={inputId}>{label}</label>
                              <div className="input-wrap">
                                <input
                                  id={inputId}
                                  type="number"
                                  min="0"
                                  step="any"
                                  inputMode="decimal"
                                  placeholder="0"
                                  value={form.utilities[util.key][field]}
                                  disabled={saving}
                                  onWheel={preventWheelBlur}
                                  onChange={(event) =>
                                    updateUtility(util.key, field, event.target.value)
                                  }
                                />
                                <span className="input-unit">{suffix}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="form-section">
              <div className="form-section__head form-section__head--row">
                <div>
                  <h3>Ayın notu</h3>
                  <p>Kısa ve sıcak bir cümle; panodaki “Panodan not” alanında görünür.</p>
                </div>
                <span className="char-count">{form.note.length}/240</span>
              </div>
              <textarea
                id="record-note"
                className="textarea"
                rows={3}
                maxLength={240}
                placeholder="Örn. 5-A sınıfı 214 kg kâğıt toplayarak ayın şampiyonu oldu."
                value={form.note}
                disabled={saving}
                onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
              />
            </section>
          </div>

          <div className="modal__foot">
            <div className="modal-foot__preview" aria-live="polite">
              <div>
                <span>Toplam atık</span>
                <strong>{formatNumber(preview.totalWasteKg)} kg</strong>
              </div>
              <div>
                <span>Fatura tasarrufu</span>
                <strong className={preview.billSavingsTl < -0.004 ? 'is-negative' : ''}>
                  {formatCurrency(preview.billSavingsTl)}
                </strong>
              </div>
              <div>
                <span>Önlenen karbon</span>
                <strong>{formatNumber(preview.co2SavedKg)} kg CO₂e</strong>
              </div>
            </div>
            <div className="modal-foot__actions">
              <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
                Vazgeç
              </button>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? (
                  <>
                    <LoaderCircle size={16} className="spin" aria-hidden="true" />
                    Kaydediliyor…
                  </>
                ) : (
                  <>
                    <Save size={16} strokeWidth={2.2} aria-hidden="true" />
                    {isNew ? 'Kaydı ekle' : 'Değişiklikleri kaydet'}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
