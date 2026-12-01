import React from 'react';
import {
  Calculator,
  CheckCircle2,
  FileText,
  FileUp,
  FolderOpen,
  Loader2,
  Moon,
  Printer,
  Settings,
  Sun,
} from 'lucide-react';
import { SPECIALTY_LABELS } from '../data/medicalData';
import type { Specialty } from '../types/record';

export interface TopToolbarProps {
  specialty: Specialty;
  onChangeSpecialty: (specialty: Specialty) => void;
  recordCount: number;
  lastSavedAt?: string;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenRecords: () => void;
  onOpenCalculators: () => void;
  onOpenSettings: () => void;
  onExportPdf: () => void;
  onExportDocx: () => void;
  onExportGoogleDocs: () => void;
  isExporting?: boolean;
}

const SPECIALTY_ORDER: Specialty[] = ['noi', 'ngoai', 'san', 'nhi'];

const SPECIALTY_SHORT_LABELS: Record<Specialty, string> = {
  noi: 'Nội',
  ngoai: 'Ngoại',
  san: 'Sản',
  nhi: 'Nhi',
};

export const TopToolbar: React.FC<TopToolbarProps> = ({
  specialty,
  onChangeSpecialty,
  recordCount,
  lastSavedAt,
  darkMode,
  onToggleDarkMode,
  onOpenRecords,
  onOpenCalculators,
  onOpenSettings,
  onExportPdf,
  onExportDocx,
  onExportGoogleDocs,
  isExporting = false,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-sky-200/80 bg-white/88 backdrop-blur-md transition-colors dark:border-slate-700/80 dark:bg-slate-900/90">
      <div className="mx-auto flex max-w-[1920px] flex-col gap-2 px-3 py-2 sm:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        {/* Hàng 1: Thương hiệu + trạng thái lưu + điều khiển nhanh trên mobile */}
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-cyan-600 to-sky-500 text-white shadow-sm shadow-cyan-500/20">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 128 128"
                fill="none"
                className="h-9 w-9"
                aria-label="Bệnh Án Pro Max"
                role="img"
              >
                <rect x="6" y="6" width="116" height="116" rx="28" fill="#0891B2" />
                <path
                  d="M36 22H76L94 40V102C94 105.314 91.314 108 88 108H36C32.686 108 30 105.314 30 102V28C30 24.686 32.686 22 36 22Z"
                  fill="#FFFFFF"
                />
                <path d="M76 22V36C76 38.209 77.791 40 80 40H94L76 22Z" fill="#7DD3FC" />
                <rect x="44" y="34" width="14" height="4.5" rx="2.25" fill="#0891B2" />
                <rect x="48.75" y="29.25" width="4.5" height="14" rx="2.25" fill="#0891B2" />
                <rect x="40" y="51" width="40" height="4" rx="2" fill="#0284C7" fillOpacity="0.35" />
                <rect x="40" y="60" width="32" height="4" rx="2" fill="#0284C7" fillOpacity="0.28" />
                <path
                  d="M52 72V82C52 89.732 58.268 96 66 96C73.732 96 80 89.732 80 82V74"
                  stroke="#0891B2"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
                <circle cx="80" cy="72" r="9.5" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="3" />
                <circle cx="80" cy="72" r="3.5" fill="#FFFFFF" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base dark:text-slate-100">
                  Bệnh Án Pro Max
                </span>
                <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/70">
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Đã lưu tự động{lastSavedAt ? ` · ${lastSavedAt}` : ''}</span>
                </span>
              </div>
              <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 sm:hidden dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">Đã lưu tự động</span>
              </p>
            </div>
          </div>

          {/* Cụm icon tiện ích hiển thị gọn bên phải ở mobile */}
          <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={onOpenRecords}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
              title="Danh sách bệnh án"
              aria-label={`Danh sách bệnh án (${recordCount})`}
            >
              <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="rounded-full bg-cyan-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white dark:bg-cyan-500 dark:text-slate-950">
                {recordCount}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenCalculators}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Thang điểm Y khoa"
              aria-label="Thang điểm Y khoa"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
              title={darkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
              aria-label={darkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
            >
              {darkMode ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Cài đặt"
              aria-label="Cài đặt"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Hàng 2 trên mobile / Cụm giữa & phải trên desktop */}
        <div className="flex flex-wrap items-center justify-between gap-2 lg:flex-1 lg:justify-end">
          {/* Chọn chuyên khoa bệnh án */}
          <div
            role="group"
            aria-label="Chọn chuyên khoa bệnh án"
            className="grid flex-1 grid-cols-4 rounded-xl border border-sky-200/90 bg-sky-50/70 p-0.5 sm:flex sm:flex-none dark:border-slate-700 dark:bg-slate-800/80"
          >
            {SPECIALTY_ORDER.map((item) => {
              const active = specialty === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onChangeSpecialty(item)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold transition sm:px-2.5 ${
                    active
                      ? 'bg-cyan-600 text-white shadow-sm dark:bg-cyan-500 dark:text-slate-950'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">{SPECIALTY_SHORT_LABELS[item]}</span>
                  <span className="hidden sm:inline">{SPECIALTY_LABELS[item]}</span>
                </button>
              );
            })}
          </div>

          {/* Cụm công cụ trên desktop */}
          <div className="hidden items-center gap-1.5 lg:flex">
            <button
              type="button"
              onClick={onOpenRecords}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/80 px-3 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-200 dark:hover:bg-slate-700"
            >
              <FolderOpen className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Danh sách bệnh án</span>
              <span className="rounded-full bg-cyan-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white dark:bg-cyan-500 dark:text-slate-950">
                {recordCount}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCalculators}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Calculator className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Thang điểm Y khoa</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
              title={darkMode ? 'Nền sáng' : 'Nền tối'}
              aria-label={darkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
            >
              {darkMode ? (
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">{darkMode ? 'Nền sáng' : 'Nền tối'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Cài đặt"
              aria-label="Cài đặt"
            >
              <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Cài đặt</span>
            </button>
          </div>

          {/* Cụm nút xuất file: Xuất PDF / In, Xuất Word (.docx), Tạo Google Docs */}
          <div className="flex w-full items-center gap-1.5 sm:w-auto">
            <button
              type="button"
              disabled={isExporting}
              onClick={onExportPdf}
              aria-label="Xuất PDF / In"
              className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              <span className="sm:hidden">PDF / In</span>
              <span className="hidden sm:inline">Xuất PDF / In</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onExportDocx}
              aria-label="Xuất Word (.docx)"
              className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-cyan-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="sm:hidden">Word (.docx)</span>
              <span className="hidden sm:inline">Xuất Word (.docx)</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onExportGoogleDocs}
              aria-label="Tạo Google Docs"
              className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <FileUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Google Docs</span>
              <span className="hidden sm:inline">Tạo Google Docs</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopToolbar;
