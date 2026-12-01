import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FilePlus2,
  FileText,
  FileUp,
  FolderOpen,
  HelpCircle,
  Loader2,
  Printer,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  createEmptyRecord,
  DEFAULT_APP_SETTINGS,
  MAIN_SPECIALTIES,
  SPECIALTY_LABELS,
  SUBSPECIALTY_IDS,
} from '../data/medicalData';
import type {
  AppSettings,
  ExportOptions,
  MedicalRecord,
  Specialty,
} from '../types/record';
import { auditRecordForExport, prepareExportRecord } from '../utils/clinical';
import { exportDraftJson, importDraftJson } from '../utils/storage';

export type ExportFormat = 'pdf' | 'docx' | 'gdocs';

/* ============================================================================
 * 1. PreExportModal
 * ========================================================================== */

export interface PreExportModalProps {
  isOpen: boolean;
  format: ExportFormat | null;
  record: MedicalRecord;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onConfirm: (options: ExportOptions) => void | Promise<void>;
}

const FORMAT_META: Record<
  ExportFormat,
  { title: string; buttonLabel: string; icon: React.ComponentType<{ className?: string }> }
> = {
  pdf: {
    title: 'Kiểm tra trước khi Xuất PDF / In A4',
    buttonLabel: 'Tiếp tục In / Xuất PDF',
    icon: Printer,
  },
  docx: {
    title: 'Kiểm tra trước khi Xuất Word (.docx)',
    buttonLabel: 'Tiếp tục tải file Word (.docx)',
    icon: FileText,
  },
  gdocs: {
    title: 'Kiểm tra trước khi Tạo Google Docs',
    buttonLabel: 'Tiếp tục tạo Google Docs',
    icon: FileUp,
  },
};

export const PreExportModal: React.FC<PreExportModalProps> = ({
  isOpen,
  format,
  record,
  isSubmitting = false,
  errorMessage = null,
  onClose,
  onConfirm,
}) => {
  const audit = useMemo(() => auditRecordForExport(record), [record]);

  const anonymizedPreviewName = useMemo(() => {
    const preview = prepareExportRecord(record, {
      anonymize: true,
      emptyLabBehavior: 'keep-blank',
      includeImages: true,
    });
    return preview.admin.fullName || 'BỆNH NHÂN';
  }, [record]);

  const [anonymize, setAnonymize] = useState<boolean>(audit.needsAnonymizePrompt);
  const [emptyLabBehavior, setEmptyLabBehavior] =
    useState<ExportOptions['emptyLabBehavior']>('keep-blank');
  const [includeImages, setIncludeImages] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen) return;
    setAnonymize(audit.needsAnonymizePrompt);
    setEmptyLabBehavior('keep-blank');
    setIncludeImages(true);
  }, [isOpen, audit.needsAnonymizePrompt]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !format) return null;

  const meta = FORMAT_META[format];
  const FormatIcon = meta.icon;
  const hasEmptyItems = audit.emptyLabRowsCount > 0 || audit.pendingImagingCount > 0;
  const hasWarnings = audit.missingVitals.length > 0 || audit.missingAllergy;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pre-export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400">
              <FormatIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="pre-export-modal-title"
                className="text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100"
              >
                {meta.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kiểm tra nhanh dữ liệu lâm sàng &amp; bảo mật thông tin bệnh nhân
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Cảnh báo kiểm tra lâm sàng */}
          {hasWarnings ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>Lưu ý thông tin còn thiếu (vẫn có thể xuất file)</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {audit.missingVitals.length > 0 && (
                  <li>
                    Chưa nhập đầy đủ Dấu hiệu sinh tồn:{' '}
                    <span className="font-semibold">{audit.missingVitals.join(', ')}</span>
                  </li>
                )}
                {audit.missingAllergy && (
                  <li>
                    Mục <span className="font-semibold">Tiền căn dị ứng</span> đang để trống (nên
                    ghi rõ hoặc &ldquo;Chưa ghi nhận dị ứng&rdquo;).
                  </li>
                )}
              </ul>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Đã có đủ Dấu hiệu sinh tồn cơ bản và Tiền căn dị ứng.</span>
            </div>
          )}

          {/* Tùy chọn ẩn danh bệnh nhân */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={anonymize}
                onChange={(e) => setAnonymize(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-cyan-600"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                  <span>Ẩn danh thông tin bệnh nhân</span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Bạn có muốn ẩn danh thông tin bệnh nhân (tên, địa chỉ chi tiết, mã hồ sơ) khi
                  xuất file không?
                </p>
                <div className="mt-2 rounded-lg border border-sky-200/80 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <span className="text-slate-500 dark:text-slate-400">Xem trước họ tên: </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {anonymize
                      ? anonymizedPreviewName
                      : record.admin.fullName || '(Chưa nhập họ tên)'}
                  </span>
                </div>
              </div>
            </label>
          </div>

          {/* Tùy chọn dòng xét nghiệm / ảnh bỏ trống */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Xử lý dòng xét nghiệm / hình ảnh đang trống
              </span>
              {hasEmptyItems && (
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                  {audit.emptyLabRowsCount} dòng XN · {audit.pendingImagingCount} ảnh trống
                </span>
              )}
            </div>

            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                emptyLabBehavior === 'keep-blank'
                  ? 'border-cyan-500 bg-cyan-50/70 dark:border-cyan-400 dark:bg-cyan-950/40'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
              }`}
            >
              <input
                type="radio"
                name="emptyLabBehavior"
                checked={emptyLabBehavior === 'keep-blank'}
                onChange={() => setEmptyLabBehavior('keep-blank')}
                className="mt-0.5 accent-cyan-600"
              />
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  Xuất file kèm khoảng trống
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Giữ nguyên các dòng xét nghiệm và khung ảnh trống để tự điền bổ sung sau khi in.
                </p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                emptyLabBehavior === 'skip-empty'
                  ? 'border-cyan-500 bg-cyan-50/70 dark:border-cyan-400 dark:bg-cyan-950/40'
                  : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
              }`}
            >
              <input
                type="radio"
                name="emptyLabBehavior"
                checked={emptyLabBehavior === 'skip-empty'}
                onChange={() => setEmptyLabBehavior('skip-empty')}
                className="mt-0.5 accent-cyan-600"
              />
              <div>
                <div className="font-bold text-slate-900 dark:text-slate-100">
                  Bỏ qua các mục bị thiếu
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Tự động ẩn các dòng xét nghiệm và khung ảnh chưa có dữ liệu để bản xuất gọn gàng.
                </p>
              </div>
            </label>
          </div>

          {/* Đính kèm ảnh CLS */}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs dark:border-slate-700">
            <input
              type="checkbox"
              checked={includeImages}
              onChange={(e) => setIncludeImages(e.target.checked)}
              className="h-4 w-4 rounded accent-cyan-600"
            />
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Đính kèm hình ảnh cận lâm sàng đã tải lên trong file xuất
            </span>
          </label>

          {errorMessage && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/80">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-9 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() =>
              onConfirm({
                anonymize,
                emptyLabBehavior,
                includeImages,
              })
            }
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-cyan-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              <>
                <FormatIcon className="h-4 w-4" aria-hidden="true" />
                <span>{meta.buttonLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. RecordManagerModal
 * ========================================================================== */

export interface RecordManagerModalProps {
  isOpen: boolean;
  records: MedicalRecord[];
  activeRecordId: string;
  defaultStudent?: MedicalRecord['header'];
  onClose: () => void;
  onSelectRecord: (id: string) => void;
  onCreateRecord: (record: MedicalRecord) => void;
  onDuplicateRecord: (id: string) => void;
  onDeleteRecord: (id: string) => void;
}

function formatDateVi(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const RecordManagerModal: React.FC<RecordManagerModalProps> = ({
  isOpen,
  records,
  activeRecordId,
  defaultStudent,
  onClose,
  onSelectRecord,
  onCreateRecord,
  onDuplicateRecord,
  onDeleteRecord,
}) => {
  const [query, setQuery] = useState('');
  const [newSpecialty, setNewSpecialty] = useState<Specialty>('noi');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmDeleteId(null);
    setStatusMessage(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...records].sort((a, b) =>
      (b.updatedAt || '').localeCompare(a.updatedAt || ''),
    );
    if (!q) return sorted;
    return sorted.filter((rec) => {
      const hay = [
        rec.title,
        rec.admin.fullName,
        rec.finalDiagnosis.primary,
        rec.prelimDiagnosis,
        rec.chiefComplaint.reason,
        SPECIALTY_LABELS[rec.specialty],
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [records, query]);

  if (!isOpen) return null;

  const studentTemplate = defaultStudent ?? DEFAULT_APP_SETTINGS.defaultStudent;

  const handleCreateNew = () => {
    const fresh = createEmptyRecord(newSpecialty, studentTemplate);
    onCreateRecord(fresh);
    onClose();
  };

  const handleExportJson = async (rec: MedicalRecord) => {
    setBusyId(rec.id);
    setStatusMessage(null);
    try {
      await exportDraftJson(rec);
      setStatusMessage({
        type: 'success',
        text: `Đã xuất file nháp (.json) cho bệnh nhân ${rec.admin.fullName || 'chưa đặt tên'}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xuất file nháp (.json).',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusMessage(null);
    try {
      const imported = await importDraftJson(file);
      onCreateRecord(imported);
      setStatusMessage({
        type: 'success',
        text: `Đã mở file nháp "${imported.admin.fullName || imported.title}" thành công.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'File nháp không hợp lệ hoặc bị hỏng định dạng JSON.',
      });
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-manager-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-4xl sm:rounded-2xl sm:border sm:border-sky-200 dark:bg-slate-900 dark:sm:border-slate-700">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400">
              <FolderOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="record-manager-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Quản lý Danh sách Bệnh án ({records.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tạo mới, tìm kiếm, chia sẻ hoặc mở file nháp (.json) qua AirDrop / Zalo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Action bar: Tạo mới + Import JSON */}
        <div className="space-y-3 border-b border-slate-200 bg-sky-50/50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center overflow-hidden rounded-xl border border-cyan-300 bg-white dark:border-cyan-700 dark:bg-slate-900">
              <select
                aria-label="Chọn chuyên khoa cho bệnh án mới"
                value={newSpecialty}
                onChange={(e) => setNewSpecialty(e.target.value as Specialty)}
                className="h-9 bg-transparent px-2.5 text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100"
              >
                <optgroup label="Chuyên khoa chính">
                  {MAIN_SPECIALTIES.map((sp) => (
                    <option key={sp} value={sp}>
                      {SPECIALTY_LABELS[sp]}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Các chuyên khoa lẻ">
                  {SUBSPECIALTY_IDS.map((sp) => (
                    <option key={sp} value={sp}>
                      {SPECIALTY_LABELS[sp]}
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                type="button"
                onClick={handleCreateNew}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-cyan-600 px-3 text-xs font-semibold text-white transition hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>Tạo bệnh án mới</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Mở file nháp (.json)</span>
            </button>
          </div>

          {/* Search box */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên bệnh nhân, chẩn đoán, chuyên khoa..."
              className="h-9 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {statusMessage && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                statusMessage.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300'
              }`}
            >
              {statusMessage.text}
            </div>
          )}
        </div>

        {/* List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {filteredRecords.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Không tìm thấy bệnh án phù hợp.
            </div>
          ) : (
            filteredRecords.map((rec) => {
              const isActive = rec.id === activeRecordId;
              const diagnosisText =
                rec.finalDiagnosis.primary ||
                rec.prelimDiagnosis ||
                rec.chiefComplaint.reason ||
                'Chưa có chẩn đoán';
              return (
                <div
                  key={rec.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    isActive
                      ? 'border-cyan-500 bg-cyan-50/50 ring-1 ring-cyan-500/30 dark:border-cyan-400 dark:bg-cyan-950/30'
                      : 'border-slate-200 bg-white hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectRecord(rec.id);
                        onClose();
                      }}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                          {rec.admin.fullName || rec.title || 'Bệnh án chưa đặt tên'}
                        </span>
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                          {SPECIALTY_LABELS[rec.specialty]}
                        </span>
                        {isActive && (
                          <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-cyan-500 dark:text-slate-950">
                            Đang mở
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                        {diagnosisText}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                        Cập nhật: {formatDateVi(rec.updatedAt)}
                      </p>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                      <button
                        type="button"
                        disabled={busyId === rec.id}
                        onClick={() => handleExportJson(rec)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        title="Xuất file nháp AirDrop / Zalo (.json)"
                      >
                        {busyId === rec.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <FileJson className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                        )}
                        <span className="hidden md:inline">Xuất file nháp AirDrop / Zalo (.json)</span>
                        <span className="md:hidden">Xuất .json</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDuplicateRecord(rec.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        title="Nhân bản bệnh án"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Nhân bản</span>
                      </button>

                      {confirmDeleteId === rec.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteRecord(rec.id);
                            setConfirmDeleteId(null);
                          }}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xác nhận xóa</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(rec.id)}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/40"
                          title="Xóa bệnh án"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dữ liệu được lưu cục bộ trên trình duyệt của bạn.</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-8 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. SettingsModal
 * ========================================================================== */

export interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [guideOpen, setGuideOpen] = useState<boolean>(true);
  const [originCopied, setOriginCopied] = useState<boolean>(false);
  const [checkResult, setCheckResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(settings);
    setCheckResult(null);
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.github.io';
  const isFileOrigin =
    !currentOrigin || currentOrigin === 'null' || currentOrigin.startsWith('file:');

  const handleCheckClientId = () => {
    const trimmed = draft.googleClientId.trim();
    if (!trimmed) {
      setCheckResult({
        ok: false,
        message: 'Chưa nhập Google Client ID.',
      });
      return;
    }
    const validFormat = /^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(trimmed);
    const gsiLoaded = Boolean(
      (window as unknown as { google?: { accounts?: { oauth2?: unknown } } }).google?.accounts
        ?.oauth2,
    );
    if (!validFormat) {
      setCheckResult({
        ok: false,
        message:
          'Định dạng Client ID chưa đúng (thường có dạng 123456-abc...apps.googleusercontent.com).',
      });
      return;
    }
    setCheckResult({
      ok: true,
      message: gsiLoaded
        ? 'Client ID hợp lệ và thư viện Google Identity Services đã sẵn sàng!'
        : 'Client ID đúng định dạng (Google Identity Services sẽ cần kết nối Internet để xác thực khi tạo Docs).',
    });
  };

  const handleCopyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(currentOrigin);
      setOriginCopied(true);
      setTimeout(() => setOriginCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      googleClientId: draft.googleClientId.trim(),
    });
    onClose();
  };

  const updateStudent = (field: keyof MedicalRecord['header'], value: string) => {
    setDraft((prev) => ({
      ...prev,
      defaultStudent: {
        ...prev.defaultStudent,
        [field]: value,
      },
    }));
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSave}
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-3xl sm:rounded-2xl sm:border sm:border-sky-200 dark:bg-slate-900 dark:sm:border-slate-700"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="settings-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Cài đặt Ứng dụng &amp; Google Docs
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cấu hình Google Client ID và thông tin sinh viên mặc định
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* Google Client ID */}
          <section className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 dark:border-slate-700 dark:bg-slate-800/40">
            <label
              htmlFor="google-client-id-input"
              className="block text-sm font-bold text-slate-900 dark:text-slate-100"
            >
              Google Client ID (OAuth 2.0 Web Client)
            </label>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Dùng để đẩy trực tiếp file bệnh án thành Google Docs vào Google Drive của bạn.
            </p>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="google-client-id-input"
                type="text"
                value={draft.googleClientId}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, googleClientId: e.target.value }));
                  setCheckResult(null);
                }}
                placeholder="Ví dụ: 123456789012-xxxxxx.apps.googleusercontent.com"
                className="h-9 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCheckClientId}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-cyan-300 bg-white px-3 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-50 dark:border-cyan-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kiểm tra</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft((prev) => ({ ...prev, googleClientId: '' }));
                    setCheckResult(null);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xóa</span>
                </button>
              </div>
            </div>

            {checkResult && (
              <div
                className={`mt-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                  checkResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                }`}
              >
                {checkResult.message}
              </div>
            )}

            {/* Accordion hướng dẫn từng bước */}
            <div className="mt-3 overflow-hidden rounded-xl border border-sky-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setGuideOpen((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold text-sky-900 transition hover:bg-sky-50/70 dark:text-sky-300 dark:hover:bg-slate-800/60"
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                  <span>Hướng dẫn từng bước cho người lần đầu sử dụng Google Docs</span>
                </span>
                {guideOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </button>

              {guideOpen && (
                <div className="space-y-3 border-t border-sky-100 px-3.5 py-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
                  {/* Khung lưu ý bảo mật */}
                  <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-100">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <div className="font-bold">Lưu ý bảo mật &amp; quyền riêng tư:</div>
                      <ul className="list-disc space-y-1 pl-4">
                        <li>
                          <strong>Sử dụng tài khoản Gmail cá nhân của bạn</strong> (miễn phí, không
                          cần thẻ ngân hàng và chỉ cần thiết lập 1 lần duy nhất).
                        </li>
                        <li>
                          <strong>
                            Toàn bộ thông tin bệnh án sẽ được lưu trực tiếp trên Google Drive cá
                            nhân của bạn và bảo mật 100%
                          </strong>{' '}
                          (ứng dụng chạy hoàn toàn trên trình duyệt của bạn, không qua máy chủ trung
                          gian, không thu thập hay lưu trữ dữ liệu bệnh nhân ở bất kỳ đâu khác).
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Bước 1 */}
                  <div className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white">
                      1
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div>
                        <strong>Tạo Project mới trên Google Cloud:</strong> Bấm link bên dưới để mở
                        thẳng trang tạo Project và đăng nhập bằng <strong>Gmail cá nhân</strong>{' '}
                        (nếu lần đầu vào Google Cloud, tích đồng ý điều khoản → bấm{' '}
                        <strong>Agree and Continue</strong>).
                      </div>
                      <div>
                        <a
                          href="https://console.cloud.google.com/projectcreate"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                        >
                          <span>Mở trang Tạo Project mới</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                        <li>
                          Ô <strong>Project name</strong> đặt tên dễ nhớ (ví dụ:{' '}
                          <em>Benh An Pro Max</em>), ô <strong>Location</strong> giữ mặc định{' '}
                          <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800">
                            No organization
                          </code>{' '}
                          → bấm <strong>Create</strong>.
                        </li>
                        <li>
                          Chờ 10–15 giây → bấm <strong>Select project</strong> ở thông báo góc trên
                          bên phải (hoặc chọn tên Project ở thanh trên cùng bên trái) để vào đúng
                          Project vừa tạo.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Bước 2 */}
                  <div className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white">
                      2
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div>
                        <strong>Bật Google Drive API:</strong> Bấm link bên dưới để mở thẳng trang{' '}
                        <strong>Google Drive API</strong> (kiểm tra thanh trên cùng bên trái đang
                        chọn đúng Project <em>Benh An Pro Max</em>).
                      </div>
                      <div>
                        <a
                          href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                        >
                          <span>Mở trang Google Drive API</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                        <li>
                          Bấm nút xanh <strong>Enable</strong> (Bật) và chờ vài giây đến khi hiện
                          màn hình quản lý API (có nút <em>Manage / Disable API</em>) là xong.
                        </li>
                        <li>
                          <em>Nếu tìm thủ công:</em> Bấm menu trái ☰ →{' '}
                          <strong>APIs &amp; Services → Library</strong> → gõ{' '}
                          <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800">
                            Google Drive API
                          </code>{' '}
                          → bấm <strong>Enable</strong>.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Bước 3 */}
                  <div className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white">
                      3
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div>
                        <strong>Thiết lập Google Auth Platform (Màn hình đồng ý OAuth):</strong> Bấm
                        link bên dưới để mở trang cấu hình xác thực:
                      </div>
                      <div>
                        <a
                          href="https://console.cloud.google.com/auth/overview"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                        >
                          <span>Mở Google Auth Platform — Overview</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                        <li>
                          Bấm nút <strong>Get started</strong> (Bắt đầu) và điền lần lượt 4 bước:
                        </li>
                        <li>
                          <strong>App Information:</strong> <em>App name</em> nhập{' '}
                          <em>Benh An Pro Max</em>; <em>User support email</em> chọn{' '}
                          <strong>Gmail cá nhân</strong> của bạn → <strong>Next</strong>.
                        </li>
                        <li>
                          <strong>Audience:</strong> Chọn <strong>External</strong> (dành cho tài
                          khoản <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800">@gmail.com</code> cá nhân) →{' '}
                          <strong>Next</strong>.
                        </li>
                        <li>
                          <strong>Contact Information:</strong> Nhập lại <strong>Gmail cá nhân</strong>{' '}
                          → <strong>Next</strong>.
                        </li>
                        <li>
                          <strong>Finish:</strong> Tích đồng ý <em>User Data Policy</em> →{' '}
                          <strong>Continue</strong> → <strong>Create</strong>.
                        </li>
                        <li>
                          <em>Nếu thấy giao diện cũ:</em> Vào{' '}
                          <strong>APIs &amp; Services → OAuth consent screen</strong> → chọn{' '}
                          <strong>External → Create</strong> → điền 3 mục trên rồi bấm{' '}
                          <strong>Save and Continue</strong> đến hết.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Bước 4 */}
                  <div className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white">
                      4
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div>
                        <strong>Thêm Gmail cá nhân vào Test users (Bắt buộc):</strong> Mở thẳng mục{' '}
                        <strong>Audience</strong> bằng link dưới đây:
                      </div>
                      <div>
                        <a
                          href="https://console.cloud.google.com/auth/audience"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                        >
                          <span>Mở mục Audience / Test users</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                        <li>
                          Kéo xuống phần <strong>Test users</strong> (Người dùng thử nghiệm) → bấm{' '}
                          <strong>+ Add users</strong>.
                        </li>
                        <li>
                          Nhập chính xác <strong>địa chỉ Gmail cá nhân</strong> của bạn → bấm{' '}
                          <strong>Save</strong>.
                        </li>
                        <li>
                          Giữ nguyên trạng thái <strong>Testing</strong> (không cần bấm{' '}
                          <em>Publish app</em>). Chỉ email trong danh sách này mới đăng nhập được.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Bước 5 */}
                  <div className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white">
                      5
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div>
                        <strong>Tạo OAuth Client ID và khai báo địa chỉ web:</strong> Bấm mở trang{' '}
                        <strong>Clients</strong> (hoặc trang Credentials nếu dùng giao diện cũ):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href="https://console.cloud.google.com/auth/clients"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/60"
                        >
                          <span>Mở Google Auth Platform — Clients</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                        <a
                          href="https://console.cloud.google.com/apis/credentials"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <span>Mở Credentials (giao diện cũ)</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                      <ul className="list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                        <li>
                          Bấm <strong>+ Create client</strong> (hoặc{' '}
                          <strong>+ Create Credentials → OAuth client ID</strong>).
                        </li>
                        <li>
                          Mục <strong>Application type</strong> chọn <strong>Web application</strong>;
                          ô <strong>Name</strong> giữ mặc định hoặc đặt <em>Benh An Web</em>.
                        </li>
                        <li>
                          Kéo xuống mục <strong>Authorized JavaScript origins</strong>{' '}
                          <em>
                            (chú ý: dán vào <strong>JavaScript origins</strong>, KHÔNG dán vào mục
                            Redirect URIs bên dưới)
                          </em>{' '}
                          → bấm <strong>+ Add URI</strong> → dán URL web hiện tại (không có dấu{' '}
                          <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800">
                            /
                          </code>{' '}
                          ở cuối):
                        </li>
                      </ul>
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="rounded bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-cyan-300">
                          {currentOrigin}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyOrigin}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>{originCopied ? 'Đã chép' : 'Chép URL'}</span>
                        </button>
                      </div>
                      {isFileOrigin && (
                        <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/30 dark:text-amber-200">
                          Địa chỉ hiện tại là tệp mở trực tiếp trên máy (<code>file://</code>). Để
                          tạo Google Docs, hãy mở ứng dụng bằng đường dẫn web{' '}
                          <code>https://...</code> (ví dụ link GitHub Pages của bạn) rồi chép lại
                          URL đó.
                        </div>
                      )}
                      <p className="text-slate-600 dark:text-slate-300">
                        Bấm <strong>Create</strong> → trong hộp thoại hiện ra, bấm biểu tượng sao
                        chép cạnh dòng <strong>Client ID</strong> (có đuôi{' '}
                        <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-cyan-300">
                          .apps.googleusercontent.com
                        </code>
                        ; không cần dùng <em>Client Secret</em>).
                      </p>
                    </div>
                  </div>

                  {/* Bước 6 */}
                  <div className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white">
                      6
                    </span>
                    <div>
                      <strong>Dán Client ID vào ứng dụng &amp; lưu cài đặt:</strong> Dán chuỗi{' '}
                      <strong>Client ID</strong> vào ô <em>Google Client ID</em> ở phía trên hộp
                      thoại này → bấm <strong>Kiểm tra</strong> để xác nhận đúng định dạng → bấm{' '}
                      <strong>Lưu cài đặt</strong> ở góc dưới bên phải (chỉ cần làm{' '}
                      <strong>1 lần duy nhất</strong>, các lần sau tự động nhớ).
                    </div>
                  </div>

                  {/* Bước 7 */}
                  <div className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-[11px] font-bold text-white">
                      7
                    </span>
                    <div className="space-y-1">
                      <div>
                        <strong>Cách xuất bệnh án &amp; xử lý cảnh báo lần đầu:</strong> Trên thanh
                        điều hướng (hoặc thanh đáy trên điện thoại), bấm{' '}
                        <strong>Xuất dữ liệu → Tạo Google Docs</strong> → chọn đúng{' '}
                        <strong>Gmail cá nhân</strong> đã thêm ở Bước 4.
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">
                        Nếu Google hiện cảnh báo{' '}
                        <em>&ldquo;Google hasn&apos;t verified this app&rdquo;</em> (bình thường vì
                        đây là ứng dụng cá nhân do chính bạn tự tạo), hãy bấm{' '}
                        <strong>
                          Advanced (Nâng cao) → Go to Benh An Pro Max (unsafe) → Continue / Allow
                        </strong>
                        . File bệnh án sẽ tự động mở bằng Google Docs và lưu thẳng trong{' '}
                        <a
                          href="https://drive.google.com/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-semibold text-cyan-700 underline dark:text-cyan-400"
                        >
                          <span>Google Drive cá nhân</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>{' '}
                        của bạn (ứng dụng chỉ xin quyền tối thiểu{' '}
                        <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-cyan-300">
                          drive.file
                        </code>
                        , không đọc hay sửa các tệp khác trên Drive).
                      </p>
                    </div>
                  </div>

                  {/* Xử lý nhanh 2 lỗi thường gặp */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/25 dark:text-amber-200">
                    <div className="font-bold">Xử lý nhanh 2 lỗi thường gặp:</div>
                    <ul className="mt-1 list-disc space-y-1 pl-4">
                      <li>
                        <strong>Error 403: access_denied</strong> → Kiểm tra lại{' '}
                        <strong>Bước 4</strong> xem đã thêm đúng Gmail cá nhân vào mục{' '}
                        <strong>Test users</strong> và bấm <strong>Save</strong> chưa.
                      </li>
                      <li>
                        <strong>Error 400: origin_mismatch / redirect_uri_mismatch</strong> → Kiểm
                        tra lại <strong>Bước 5</strong> xem đã dán đúng URL{' '}
                        <code className="rounded bg-white/80 px-1 py-0.5 dark:bg-slate-900">
                          {currentOrigin}
                        </code>{' '}
                        (không có dấu <code>/</code> cuối) vào mục{' '}
                        <strong>Authorized JavaScript origins</strong> (không phải{' '}
                        <em>Redirect URIs</em>) chưa, sau đó đợi 2–5 phút để Google đồng bộ.
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Thông tin sinh viên mặc định */}
          <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Thông tin sinh viên mặc định (tự động điền khi tạo bệnh án mới)
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultStudent: { ...DEFAULT_APP_SETTINGS.defaultStudent },
                  }))
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Khôi phục mặc định</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="def-school"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Trường
                </label>
                <input
                  id="def-school"
                  type="text"
                  value={draft.defaultStudent.school}
                  onChange={(e) => updateStudent('school', e.target.value)}
                  placeholder="TRƯỜNG ĐẠI HỌC KHOA HỌC SỨC KHỎE"
                  className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="def-class"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Lớp
                </label>
                <input
                  id="def-class"
                  type="text"
                  value={draft.defaultStudent.className}
                  onChange={(e) => updateStudent('className', e.target.value)}
                  placeholder="Y2022"
                  className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="def-module"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Module
                </label>
                <input
                  id="def-module"
                  type="text"
                  value={draft.defaultStudent.moduleName}
                  onChange={(e) => updateStudent('moduleName', e.target.value)}
                  placeholder="Nội tổng quát"
                  className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="def-group"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Nhóm
                </label>
                <input
                  id="def-group"
                  type="text"
                  value={draft.defaultStudent.groupName}
                  onChange={(e) => updateStudent('groupName', e.target.value)}
                  placeholder="Nhóm 1"
                  className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="def-student-id"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  MSSV
                </label>
                <input
                  id="def-student-id"
                  type="text"
                  value={draft.defaultStudent.studentId}
                  onChange={(e) => updateStudent('studentId', e.target.value)}
                  placeholder="227720101xxx"
                  className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="def-student-name"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Họ tên sinh viên
                </label>
                <input
                  id="def-student-name"
                  type="text"
                  value={draft.defaultStudent.studentName}
                  onChange={(e) => updateStudent('studentName', e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={onClose}
            className="h-9 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="h-9 cursor-pointer rounded-lg bg-cyan-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
          >
            Lưu cài đặt
          </button>
        </div>
      </form>
    </div>
  );
};
