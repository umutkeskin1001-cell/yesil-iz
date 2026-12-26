import { useState } from 'react';
import { CircleAlert, LoaderCircle, Trash2, X } from 'lucide-react';
import { formatMonthLong } from '../lib/format';
import { useModalA11y } from '../lib/useModalA11y';
import type { MonthlyRecord } from '../types';

export type DeleteTarget =
  | { kind: 'single'; record: MonthlyRecord }
  | { kind: 'all'; count: number };

interface DeleteConfirmModalProps {
  target: DeleteTarget;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteConfirmModal({ target, onClose, onConfirm }: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useModalA11y(onClose, deleting);

  const isAll = target.kind === 'all';
  const title = isAll
    ? `Tüm ${target.count} aylık kayıt silinsin mi?`
    : `${formatMonthLong(target.record.month)} kaydı silinsin mi?`;
  const description = isAll
    ? 'Örnek veriler dâhil panodaki tüm aylık kayıtlar kalıcı olarak silinecek ve pano temiz bir başlangıca dönecek. İşlem geri alınamaz.'
    : 'Bu ayın atık miktarları, fatura bilgileri ve notu kalıcı olarak silinecek. İşlem geri alınamaz ve panodaki grafikler anında güncellenir.';

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt silinemedi. Lütfen tekrar deneyin.');
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onClose();
      }}
    >
      <div
        className="modal modal--small"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        aria-describedby="delete-modal-desc"
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="modal__head modal__head--compact">
          <span className="modal__icon modal__icon--coral">
            <Trash2 size={21} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={deleting}
            aria-label="Pencereyi kapat"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal__body modal__body--confirm">
          <h2 id="delete-modal-title">{title}</h2>
          <p id="delete-modal-desc">{description}</p>

          {error && (
            <div className="form-alert" role="alert">
              <CircleAlert size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="modal__foot modal__foot--end">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={deleting}>
            Vazgeç
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={handleDelete}
            disabled={deleting}
            data-autofocus
          >
            {deleting ? (
              <>
                <LoaderCircle size={16} className="spin" aria-hidden="true" />
                Siliniyor…
              </>
            ) : (
              <>
                <Trash2 size={16} strokeWidth={2.2} aria-hidden="true" />
                {isAll ? 'Evet, tümünü sil' : 'Evet, sil'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
