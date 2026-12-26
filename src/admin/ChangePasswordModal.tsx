import { useState, type FormEvent } from 'react';
import {
  CircleAlert,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useModalA11y } from '../lib/useModalA11y';

interface ChangePasswordModalProps {
  onClose: () => void;
  onSaved: () => void;
}

type FieldKey = 'current' | 'next' | 'confirm';

export function ChangePasswordModal({ onClose, onSaved }: ChangePasswordModalProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState<Record<FieldKey, boolean>>({
    current: false,
    next: false,
    confirm: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useModalA11y(onClose, submitting);

  const toggleVisible = (field: FieldKey) => {
    setVisible((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (!current || !next || !confirm) {
      setError('Lütfen tüm alanları doldurun.');
      return;
    }
    if (next.length < 8) {
      setError('Yeni şifre en az 8 karakter olmalı.');
      return;
    }
    if (next === current) {
      setError('Yeni şifreniz mevcut şifrenizden farklı olmalı.');
      return;
    }
    if (next !== confirm) {
      setError('Yeni şifre ve tekrarı birbiriyle uyuşmuyor.');
      return;
    }

    setSubmitting(true);
    try {
      await api.changePassword(current, next);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şifre güncellenemedi.');
      setSubmitting(false);
    }
  };

  const fields: Array<{
    key: FieldKey;
    label: string;
    value: string;
    setter: (value: string) => void;
    autoComplete: string;
    placeholder: string;
    autoFocus?: boolean;
  }> = [
    {
      key: 'current',
      label: 'Mevcut şifre',
      value: current,
      setter: setCurrent,
      autoComplete: 'current-password',
      placeholder: 'Şu anki şifreniz',
      autoFocus: true,
    },
    {
      key: 'next',
      label: 'Yeni şifre',
      value: next,
      setter: setNext,
      autoComplete: 'new-password',
      placeholder: 'En az 8 karakter',
    },
    {
      key: 'confirm',
      label: 'Yeni şifre (tekrar)',
      value: confirm,
      setter: setConfirm,
      autoComplete: 'new-password',
      placeholder: 'Yeni şifrenizi tekrar yazın',
    },
  ];

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="modal modal--small"
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-modal-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="modal__head modal__head--compact">
          <div className="modal__head-title">
            <span className="modal__icon">
              <KeyRound size={20} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div>
              <h2 id="password-modal-title">Şifre değiştir</h2>
              <p>Yönetici hesabın için yeni bir şifre belirle.</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Pencereyi kapat"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal__body">
            {error && (
              <div className="form-alert" role="alert">
                <CircleAlert size={18} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="password-fields">
              {fields.map((field) => (
                <div className="field-group" key={field.key}>
                  <label htmlFor={`pw-${field.key}`}>{field.label}</label>
                  <div className="input-wrap input-wrap--password">
                    <LockKeyhole size={16} strokeWidth={2.1} aria-hidden="true" />
                    <input
                      id={`pw-${field.key}`}
                      type={visible[field.key] ? 'text' : 'password'}
                      value={field.value}
                      autoComplete={field.autoComplete}
                      placeholder={field.placeholder}
                      disabled={submitting}
                      data-autofocus={field.autoFocus ? '' : undefined}
                      onChange={(event) => field.setter(event.target.value)}
                    />
                    <button
                      type="button"
                      className="input-eye"
                      onClick={() => toggleVisible(field.key)}
                      aria-label={visible[field.key] ? `${field.label} gizle` : `${field.label} göster`}
                      tabIndex={0}
                    >
                      {visible[field.key] ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="password-note">
              <ShieldCheck size={15} strokeWidth={2.2} aria-hidden="true" />
              En az 8 karakter kullan. Şifreni değiştirdiğinde diğer cihazlardaki oturumlar kapanır.
            </p>
          </div>

          <div className="modal__foot modal__foot--end">
            <button type="button" className="btn btn--ghost" onClick={onClose} disabled={submitting}>
              Vazgeç
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? (
                <>
                  <LoaderCircle size={16} className="spin" aria-hidden="true" />
                  Güncelleniyor…
                </>
              ) : (
                <>
                  <KeyRound size={16} strokeWidth={2.2} aria-hidden="true" />
                  Şifreyi güncelle
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
