import React, { useEffect, useId, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Clock,
  FileImage,
  FlaskConical,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { LAB_PRESETS, type LabPreset } from '../data/medicalData';
import type { ImagingItem, LabResults, LabRow, LabTable } from '../types/record';
import { evaluateLabValue } from '../utils/clinical';
import { compressAndSaveImage, deleteImage, getImageDataUrl } from '../utils/storage';
import { SmartTextarea } from './SmartTextarea';

export interface LabResultsSectionProps {
  labResults: LabResults;
  onChange: (next: LabResults) => void;
}

const IMAGING_MODALITIES = ['CT Scan', 'MRI', 'X-quang', 'ECG', 'Siêu âm', 'Khác'] as const;

const IMAGING_SNIPPETS = [
  'Chưa ghi nhận bất thường cấp tính',
  'Trong giới hạn bình thường',
  'Nhịp xoang đều, không dấu thiếu máu cơ tim cấp',
  'Không tràn dịch màng phổi, bóng tim không to',
];

function createUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function renderOriginBadge(proposalKey?: string, isAdditional?: boolean): React.ReactNode {
  if (proposalKey) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full border border-cyan-300 bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800 dark:border-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-200">
        Theo đề nghị
      </span>
    );
  }
  if (isAdditional) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
        Bổ sung
      </span>
    );
  }
  return null;
}

function createEmptyRow(): LabRow {
  return {
    id: createUniqueId('row'),
    name: '',
    value: '',
    unit: '',
    reference: '',
    note: '',
  };
}

interface LabValueInputProps {
  row: LabRow;
  onValueChange: (val: string) => void;
}

const LabValueInput: React.FC<LabValueInputProps> = ({ row, onValueChange }) => {
  const { alignment, flag } = evaluateLabValue(row.value, row.reference);

  const alignClass =
    alignment === 'left'
      ? 'text-left text-blue-700 font-semibold dark:text-blue-300'
      : alignment === 'right'
        ? 'text-right text-red-600 font-semibold dark:text-red-300'
        : 'text-center text-slate-900 dark:text-slate-100';

  const borderAccent =
    flag === 'L'
      ? 'border-blue-300 bg-blue-50/50 dark:border-blue-700/70 dark:bg-blue-950/30'
      : flag === 'H'
        ? 'border-red-300 bg-red-50/50 dark:border-red-700/70 dark:bg-red-950/30'
        : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900';

  return (
    <div className="flex flex-col gap-1">
      <div
        className={`flex min-h-[38px] items-center gap-1 rounded-lg border px-2 transition-colors focus-within:ring-2 focus-within:ring-cyan-500/25 ${borderAccent}`}
      >
        {flag === 'L' ? (
          <span
            className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-900/70 dark:text-blue-200"
            title="Thấp hơn khoảng tham chiếu (căn trái khi xuất)"
          >
            (L)
          </span>
        ) : null}
        <input
          type="text"
          value={row.value}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder="Kết quả"
          aria-label={`Kết quả ${row.name || 'xét nghiệm'}`}
          className={`min-w-0 flex-1 bg-transparent py-1 text-sm focus:outline-none ${alignClass}`}
        />
        {flag === 'H' ? (
          <span
            className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700 dark:bg-red-900/70 dark:text-red-200"
            title="Cao hơn khoảng tham chiếu (căn phải khi xuất)"
          >
            (H)
          </span>
        ) : null}
      </div>
      <div className="flex items-center justify-between px-0.5 text-[10px] text-slate-400 dark:text-slate-500">
        <span className={flag === 'L' ? 'font-semibold text-blue-600 dark:text-blue-400' : ''}>
          Thấp (L)
        </span>
        <span className={!flag && row.value.trim() ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
          Bình thường
        </span>
        <span className={flag === 'H' ? 'font-semibold text-red-600 dark:text-red-400' : ''}>
          Cao (H)
        </span>
      </div>
    </div>
  );
};

interface ImagingCardProps {
  item: ImagingItem;
  index: number;
  onUpdate: (patch: Partial<ImagingItem>) => void;
  onRemove: () => void;
}

const ImagingCard: React.FC<ImagingCardProps> = ({ item, index, onUpdate, onRemove }) => {
  const fileInputId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!item.imageId) {
      setPreviewUrl(null);
      setIsLoadingImage(false);
      return;
    }

    setIsLoadingImage(true);
    getImageDataUrl(item.imageId)
      .then((url) => {
        if (active) {
          setPreviewUrl(url);
        }
      })
      .catch(() => {
        if (active) {
          setPreviewUrl(null);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingImage(false);
        }
      });

    return () => {
      active = false;
    };
  }, [item.imageId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    const oldImageId = item.imageId;

    try {
      const saved = await compressAndSaveImage(file);
      setPreviewUrl(saved.dataUrl);
      onUpdate({
        imageId: saved.imageId,
        pendingImage: false,
      });
      if (oldImageId && oldImageId !== saved.imageId) {
        deleteImage(oldImageId).catch(() => {});
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể nén và lưu ảnh. Vui lòng thử ảnh khác.';
      setUploadError(message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    const oldId = item.imageId;
    setPreviewUrl(null);
    onUpdate({ imageId: undefined, caption: '' });
    if (oldId) {
      deleteImage(oldId).catch(() => {});
    }
  };

  const handleTogglePendingImage = async () => {
    if (!item.pendingImage && item.imageId) {
      const oldId = item.imageId;
      setPreviewUrl(null);
      onUpdate({ imageId: undefined, pendingImage: true });
      deleteImage(oldId).catch(() => {});
      return;
    }
    onUpdate({ pendingImage: !item.pendingImage });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900/70">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-100 text-xs font-bold text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
            {index + 1}
          </span>
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {item.title.trim() || item.modality || 'Cận lâm sàng hình ảnh'}
          </span>
          {renderOriginBadge(item.proposalKey, item.isAdditional)}
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-900/60"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Xóa mục</span>
        </button>
      </div>

      <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Loại CLS
          </label>
          <select
            value={IMAGING_MODALITIES.includes(item.modality as (typeof IMAGING_MODALITIES)[number]) ? item.modality : 'Khác'}
            onChange={(e) => onUpdate({ modality: e.target.value })}
            className="min-h-[38px] w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {IMAGING_MODALITIES.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Tên kỹ thuật / Vùng khảo sát
          </label>
          <input
            type="text"
            value={item.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            placeholder="VD: CT Scan sọ não không cản quang"
            className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Thời gian / Nơi thực hiện
          </label>
          <input
            type="text"
            value={item.date ?? ''}
            onChange={(e) => onUpdate({ date: e.target.value })}
            placeholder="VD: 22/11/2026 - BV Quận 6"
            className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      <SmartTextarea
        label="Mô tả kết quả"
        value={item.resultText}
        onChange={(val) => onUpdate({ resultText: val })}
        rows={3}
        snippets={IMAGING_SNIPPETS}
        placeholder="Nhập mô tả tổn thương, kết luận của bác sĩ chẩn đoán hình ảnh..."
        className="mb-4"
      />

      {/* Khu vực hình ảnh cận lâm sàng */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/40">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            <FileImage className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            Hình ảnh cận lâm sàng
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={fileInputId}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                item.imageId
                  ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  : 'bg-cyan-600 text-white hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400'
              }`}
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : item.imageId ? (
                <RefreshCw className="h-3.5 w-3.5" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              <span>{item.imageId ? 'Đổi ảnh' : 'Tải ảnh ngay'}</span>
            </label>
            <input
              id={fileInputId}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
            />

            <button
              type="button"
              onClick={handleTogglePendingImage}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                item.pendingImage && !item.imageId
                  ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{item.pendingImage && !item.imageId ? 'Đang hẹn nhập ảnh sau' : 'Nhập ảnh sau'}</span>
            </button>
          </div>
        </div>

        {uploadError ? (
          <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
            {uploadError}
          </p>
        ) : null}

        {item.imageId ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="relative flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-950/5 sm:w-52 dark:border-slate-700 dark:bg-slate-950/40">
              {isLoadingImage ? (
                <Loader2 className="h-6 w-6 animate-spin text-cyan-600" />
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={item.caption || item.title || item.modality}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="px-3 text-center text-xs text-slate-500 dark:text-slate-400">
                  Không tìm thấy dữ liệu ảnh trong bộ nhớ trình duyệt
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Chú thích hình ảnh (hiển thị dưới ảnh khi xuất A4 / Word)
                </label>
                <input
                  type="text"
                  value={item.caption ?? ''}
                  onChange={(e) => onUpdate({ caption: e.target.value })}
                  placeholder="VD: Hình 1. CT sọ não cho thấy ổ giảm đậm độ vùng bao trong phải"
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa ảnh này</span>
                </button>
              </div>
            </div>
          </div>
        ) : item.pendingImage ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-amber-400 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/30 dark:text-amber-200">
            <span>
              Đã đánh dấu <strong>Nhập ảnh sau</strong> — Khi xuất file có thể chọn chừa khung trống để dán ảnh bổ sung.
            </span>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chưa đính kèm hình ảnh. Chọn <strong>Tải ảnh ngay</strong> (tự động nén gọn) hoặc đánh dấu <strong>Nhập ảnh sau</strong> nếu chưa có phim/ảnh khi làm bệnh án trực.
          </p>
        )}
      </div>
    </div>
  );
};

export const LabResultsSection: React.FC<LabResultsSectionProps> = ({ labResults, onChange }) => {
  const updateTables = (tables: LabTable[]) => {
    onChange({ ...labResults, tables });
  };

  const handleAddPresetTable = (preset: LabPreset) => {
    const newTable: LabTable = {
      id: createUniqueId('tbl'),
      title: preset.title,
      subtitle: preset.subtitle ?? '',
      isAdditional: true,
      rows: preset.rows.map((r) => ({
        ...r,
        id: createUniqueId('row'),
      })),
    };
    updateTables([...labResults.tables, newTable]);
  };

  const handleUpdateTable = (tableId: string, patch: Partial<LabTable>) => {
    updateTables(
      labResults.tables.map((tbl) => (tbl.id === tableId ? { ...tbl, ...patch } : tbl)),
    );
  };

  const handleDeleteTable = (tableId: string) => {
    updateTables(labResults.tables.filter((tbl) => tbl.id !== tableId));
  };

  const handleUpdateRow = (tableId: string, rowId: string, patch: Partial<LabRow>) => {
    updateTables(
      labResults.tables.map((tbl) => {
        if (tbl.id !== tableId) return tbl;
        return {
          ...tbl,
          rows: tbl.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
        };
      }),
    );
  };

  const handleInsertRowAt = (tableId: string, index: number) => {
    updateTables(
      labResults.tables.map((tbl) => {
        if (tbl.id !== tableId) return tbl;
        const nextRows = [...tbl.rows];
        nextRows.splice(index, 0, createEmptyRow());
        return { ...tbl, rows: nextRows };
      }),
    );
  };

  const handleDeleteRow = (tableId: string, rowId: string) => {
    updateTables(
      labResults.tables.map((tbl) => {
        if (tbl.id !== tableId) return tbl;
        return {
          ...tbl,
          rows: tbl.rows.filter((r) => r.id !== rowId),
        };
      }),
    );
  };

  const handleAddImagingItem = (modality: string) => {
    const newItem: ImagingItem = {
      id: createUniqueId('img'),
      modality,
      title: modality === 'Khác' ? '' : `${modality} `,
      date: '',
      resultText: '',
      pendingImage: false,
      isAdditional: true,
    };
    onChange({
      ...labResults,
      imagingItems: [...labResults.imagingItems, newItem],
    });
  };

  const handleUpdateImagingItem = (itemId: string, patch: Partial<ImagingItem>) => {
    onChange({
      ...labResults,
      imagingItems: labResults.imagingItems.map((it) =>
        it.id === itemId ? { ...it, ...patch } : it,
      ),
    });
  };

  const handleRemoveImagingItem = (itemId: string) => {
    const target = labResults.imagingItems.find((it) => it.id === itemId);
    if (target?.imageId) {
      deleteImage(target.imageId).catch(() => {});
    }
    onChange({
      ...labResults,
      imagingItems: labResults.imagingItems.filter((it) => it.id !== itemId),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Phần 13A: Bảng xét nghiệm thông minh */}
      <section className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 dark:border-slate-700 dark:bg-slate-900/40">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <FlaskConical className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              13A. Bảng xét nghiệm thông minh
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Tự động căn lề kết quả theo trị số tham chiếu: Trái <span className="font-semibold text-blue-600 dark:text-blue-400">(L)</span> • Giữa (Bình thường) • Phải <span className="font-semibold text-red-600 dark:text-red-400">(H)</span>. Sửa khoảng tham chiếu sẽ cập nhật ngay.
            </p>
          </div>
        </div>

        {labResults.tables.length === 0 ? (
          <div className="mb-4 rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
            Chưa có bảng xét nghiệm nào. Tích chọn ở <strong>Mục 12 Đề nghị CLS</strong> phía trên để tự tạo bảng, hoặc dùng khu vực <strong>Thêm cận lâm sàng bổ sung</strong> bên dưới.
          </div>
        ) : (
          <div className="mb-4 flex flex-col gap-5">
            {labResults.tables.map((table) => (
              <div
                key={table.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {/* Header bảng xét nghiệm */}
                <div className="flex flex-col gap-2 border-b border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-800/70">
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={table.title}
                        onChange={(e) => handleUpdateTable(table.id, { title: e.target.value })}
                        placeholder="Tên bảng xét nghiệm (VD: Tổng phân tích tế bào máu)"
                        aria-label="Tên bảng xét nghiệm"
                        className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-cyan-600 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        value={table.subtitle ?? ''}
                        onChange={(e) => handleUpdateTable(table.id, { subtitle: e.target.value })}
                        placeholder="Ghi chú / Ngày giờ / Máy XN (tùy chọn)"
                        aria-label="Ghi chú bảng xét nghiệm"
                        className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-cyan-600 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
                    {renderOriginBadge(table.proposalKey, table.isAdditional)}
                    <button
                      type="button"
                      onClick={() => handleInsertRowAt(table.id, table.rows.length)}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 transition-colors hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200 dark:hover:bg-cyan-900/70"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm dòng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTable(table.id)}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-900/60"
                      title="Xóa bảng xét nghiệm này"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Xóa bảng</span>
                    </button>
                  </div>
                </div>

                {/* Desktop / Tablet: Bảng cuộn ngang mượt */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-300">
                        <th className="w-[22%] px-3 py-2.5">Tên xét nghiệm</th>
                        <th className="w-[22%] px-3 py-2.5">Kết quả (Tự căn lề)</th>
                        <th className="w-[12%] px-3 py-2.5">Đơn vị</th>
                        <th className="w-[18%] px-3 py-2.5">Khoảng tham chiếu</th>
                        <th className="w-[14%] px-3 py-2.5">Nhận định</th>
                        <th className="w-[12%] px-3 py-2.5 text-right">Chèn / Xóa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {table.rows.map((row, rowIdx) => (
                        <tr key={row.id} className="align-top hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                          <td className="px-2.5 py-2">
                            <input
                              type="text"
                              value={row.name}
                              onChange={(e) =>
                                handleUpdateRow(table.id, row.id, { name: e.target.value })
                              }
                              placeholder="Tên chỉ số"
                              aria-label="Tên xét nghiệm"
                              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-2.5 py-2">
                            <LabValueInput
                              row={row}
                              onValueChange={(val) =>
                                handleUpdateRow(table.id, row.id, { value: val })
                              }
                            />
                          </td>
                          <td className="px-2.5 py-2">
                            <input
                              type="text"
                              value={row.unit}
                              onChange={(e) =>
                                handleUpdateRow(table.id, row.id, { unit: e.target.value })
                              }
                              placeholder="Đơn vị"
                              aria-label="Đơn vị"
                              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-2.5 py-2">
                            <input
                              type="text"
                              value={row.reference}
                              onChange={(e) =>
                                handleUpdateRow(table.id, row.id, { reference: e.target.value })
                              }
                              placeholder="VD: 4,0 – 10,0"
                              aria-label="Khoảng tham chiếu"
                              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-2.5 py-2">
                            <input
                              type="text"
                              value={row.note ?? ''}
                              onChange={(e) =>
                                handleUpdateRow(table.id, row.id, { note: e.target.value })
                              }
                              placeholder="Tùy chọn"
                              aria-label="Nhận định"
                              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-2.5 py-2">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleInsertRowAt(table.id, rowIdx)}
                                title="Chèn 1 dòng mới ngay phía trên"
                                aria-label="Thêm dòng phía trên"
                                className="inline-flex min-h-[36px] cursor-pointer items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-cyan-400 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                <ArrowUpToLine className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                                <span>+Trên</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleInsertRowAt(table.id, rowIdx + 1)}
                                title="Chèn 1 dòng mới ngay phía dưới"
                                aria-label="Thêm dòng phía dưới"
                                className="inline-flex min-h-[36px] cursor-pointer items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-cyan-400 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                <ArrowDownToLine className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                                <span>+Dưới</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(table.id, row.id)}
                                title="Xóa dòng này"
                                aria-label="Xóa dòng"
                                className="inline-flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-900/60"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile (< md): Bố cục thẻ gọn gàng, dễ chạm */}
                <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800">
                  {table.rows.map((row, rowIdx) => (
                    <div key={row.id} className="flex flex-col gap-2.5 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) =>
                            handleUpdateRow(table.id, row.id, { name: e.target.value })
                          }
                          placeholder="Tên xét nghiệm"
                          aria-label="Tên xét nghiệm"
                          className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(table.id, row.id)}
                          aria-label="Xóa dòng"
                          className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="col-span-2">
                          <LabValueInput
                            row={row}
                            onValueChange={(val) =>
                              handleUpdateRow(table.id, row.id, { value: val })
                            }
                          />
                        </div>
                        <input
                          type="text"
                          value={row.unit}
                          onChange={(e) =>
                            handleUpdateRow(table.id, row.id, { unit: e.target.value })
                          }
                          placeholder="Đơn vị"
                          aria-label="Đơn vị"
                          className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <input
                          type="text"
                          value={row.reference}
                          onChange={(e) =>
                            handleUpdateRow(table.id, row.id, { reference: e.target.value })
                          }
                          placeholder="Tham chiếu"
                          aria-label="Khoảng tham chiếu"
                          className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={row.note ?? ''}
                          onChange={(e) =>
                            handleUpdateRow(table.id, row.id, { note: e.target.value })
                          }
                          placeholder="Nhận định (tùy chọn)"
                          aria-label="Nhận định"
                          className="min-h-[36px] min-w-[140px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleInsertRowAt(table.id, rowIdx)}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <ArrowUpToLine className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                            <span>+ Trên</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertRowAt(table.id, rowIdx + 1)}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <ArrowDownToLine className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                            <span>+ Dưới</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Khối Thêm cận lâm sàng bổ sung (Bảng xét nghiệm) */}
        <div className="rounded-xl border border-dashed border-amber-300 bg-white/80 p-3.5 dark:border-amber-800/70 dark:bg-slate-900/60">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                Thêm cận lâm sàng bổ sung (Xét nghiệm)
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Dành cho các xét nghiệm sinh viên muốn bổ sung kết quả dù chưa tích chọn ở Mục 12 Đề nghị CLS.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {LAB_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleAddPresetTable(preset)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-200 bg-white px-3 py-1.5 text-xs font-semibold text-cyan-900 shadow-2xs transition-colors hover:border-cyan-400 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-200 dark:hover:border-cyan-500 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Phần 13B: Chẩn đoán hình ảnh & Thăm dò chức năng */}
      <section className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4 dark:border-slate-700 dark:bg-slate-900/40">
        <div className="mb-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <ScanLine className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
            13B. Chẩn đoán hình ảnh & Thăm dò chức năng
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Thêm CT Scan, MRI, X-quang, ECG, Siêu âm kèm ảnh chụp hoặc đánh dấu chừa trống bổ sung sau.
          </p>
        </div>

        {labResults.imagingItems.length === 0 ? (
          <div className="mb-4 rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
            Chưa có mục Chẩn đoán hình ảnh / Thăm dò chức năng nào. Tích chọn ở <strong>Mục 12 Đề nghị CLS</strong> phía trên hoặc dùng khu vực <strong>Thêm cận lâm sàng bổ sung</strong> bên dưới.
          </div>
        ) : (
          <div className="mb-4 flex flex-col gap-4">
            {labResults.imagingItems.map((item, idx) => (
              <ImagingCard
                key={item.id}
                item={item}
                index={idx}
                onUpdate={(patch) => handleUpdateImagingItem(item.id, patch)}
                onRemove={() => handleRemoveImagingItem(item.id)}
              />
            ))}
          </div>
        )}

        {/* Khối Thêm cận lâm sàng bổ sung (CĐHA & Thăm dò chức năng) */}
        <div className="rounded-xl border border-dashed border-amber-300 bg-white/80 p-3.5 dark:border-amber-800/70 dark:bg-slate-900/60">
          <div className="mb-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">
              Thêm cận lâm sàng bổ sung (CĐHA & Thăm dò chức năng)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Dành cho CĐHA / Thăm dò chức năng sinh viên muốn bổ sung kết quả dù chưa tích chọn ở Mục 12 Đề nghị CLS.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {IMAGING_MODALITIES.map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => handleAddImagingItem(mod)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-200 bg-white px-3 py-1.5 text-xs font-semibold text-cyan-900 shadow-2xs transition-colors hover:border-cyan-400 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-200 dark:hover:border-cyan-500 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>{mod}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <SmartTextarea
        label="Ghi chú tổng hợp kết quả CLS (tùy chọn)"
        value={labResults.summaryNote}
        onChange={(val) => onChange({ ...labResults, summaryNote: val })}
        rows={2}
        placeholder="VD: Các xét nghiệm còn thiếu đang chờ kết quả hoặc bổ sung sau hội chẩn..."
      />
    </div>
  );
};
