import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calculator,
  Check,
  ChevronDown,
  FileDown,
  FileText,
  FileUp,
  FolderOpen,
  Loader2,
  Moon,
  Pin,
  PinOff,
  Printer,
  Settings,
  Sun,
} from 'lucide-react';
import {
  MAIN_SPECIALTIES,
  SPECIALTY_LABELS,
  SPECIALTY_SHORT_LABELS,
  SUBSPECIALTIES_CATALOG,
} from '../data/medicalData';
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

interface PopoverPosition {
  top: number;
  left: number;
  width: number;
}

function computePopoverPosition(
  triggerEl: HTMLElement,
  align: 'left' | 'right',
  desiredWidth = 288,
): PopoverPosition {
  const viewportPadding = 12;
  const maxWidth = Math.max(220, window.innerWidth - viewportPadding * 2);
  const width = Math.min(desiredWidth, maxWidth);
  const rect = triggerEl.getBoundingClientRect();
  const rawLeft = align === 'left' ? rect.left : rect.right - width;
  const left = Math.max(
    viewportPadding,
    Math.min(rawLeft, window.innerWidth - width - viewportPadding),
  );
  return {
    top: rect.bottom + 6,
    left,
    width,
  };
}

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
  const [isPinned, setIsPinned] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [specialtyMenuOpen, setSpecialtyMenuOpen] = useState<boolean>(false);
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [exportAnchorSource, setExportAnchorSource] = useState<'collapsed' | 'expanded'>('expanded');
  const [specialtyPos, setSpecialtyPos] = useState<PopoverPosition | null>(null);
  const [exportPos, setExportPos] = useState<PopoverPosition | null>(null);

  const closeTimerRef = useRef<number | null>(null);
  const touchLockTimerRef = useRef<number | null>(null);
  const isTouchRef = useRef<boolean>(false);
  const prevPopoverOpenRef = useRef<boolean>(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const specialtyTriggerRef = useRef<HTMLButtonElement | null>(null);
  const collapsedExportTriggerRef = useRef<HTMLButtonElement | null>(null);
  const expandedExportTriggerRef = useRef<HTMLButtonElement | null>(null);
  const exportAnchorRef = useRef<HTMLButtonElement | null>(null);
  const specialtyPopoverRef = useRef<HTMLDivElement | null>(null);
  const exportPopoverRef = useRef<HTMLDivElement | null>(null);

  const isOpen = isPinned || isExpanded;
  const anyPopoverOpen = specialtyMenuOpen || exportMenuOpen;

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearCloseTimer();
      if (touchLockTimerRef.current !== null) {
        window.clearTimeout(touchLockTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!anyPopoverOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      if (specialtyMenuOpen) {
        const insideTrigger = specialtyTriggerRef.current?.contains(target);
        const insidePopover = specialtyPopoverRef.current?.contains(target);
        if (!insideTrigger && !insidePopover) {
          setSpecialtyMenuOpen(false);
        }
      }

      if (exportMenuOpen) {
        const insideTrigger = exportAnchorRef.current?.contains(target);
        const insidePopover = exportPopoverRef.current?.contains(target);
        if (!insideTrigger && !insidePopover) {
          setExportMenuOpen(false);
        }
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSpecialtyMenuOpen(false);
        setExportMenuOpen(false);
      }
    };

    const handleResize = () => {
      setSpecialtyMenuOpen(false);
      setExportMenuOpen(false);
    };

    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (target) {
        if (specialtyMenuOpen && specialtyPopoverRef.current?.contains(target)) {
          return;
        }
        if (exportMenuOpen && exportPopoverRef.current?.contains(target)) {
          return;
        }
      }
      setSpecialtyMenuOpen(false);
      setExportMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [anyPopoverOpen, specialtyMenuOpen, exportMenuOpen]);

  useEffect(() => {
    const wasOpen = prevPopoverOpenRef.current;
    prevPopoverOpenRef.current = anyPopoverOpen;

    if (wasOpen && !anyPopoverOpen && !isPinned && !isTouchRef.current && isExpanded) {
      const stillHoveringHeader = headerRef.current?.matches(':hover') ?? false;
      if (!stillHoveringHeader) {
        clearCloseTimer();
        closeTimerRef.current = window.setTimeout(() => {
          setIsExpanded(false);
        }, 250);
      }
    }
  }, [anyPopoverOpen, isPinned, isExpanded]);

  const handleMouseEnter = () => {
    if (isTouchRef.current) return;
    clearCloseTimer();
    setIsExpanded(true);
  };

  const handleMouseLeave = () => {
    if (isTouchRef.current || isPinned || anyPopoverOpen) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setIsExpanded(false);
    }, 250);
  };

  const handleTouchStart = () => {
    isTouchRef.current = true;
    if (touchLockTimerRef.current !== null) {
      window.clearTimeout(touchLockTimerRef.current);
    }
    touchLockTimerRef.current = window.setTimeout(() => {
      isTouchRef.current = false;
    }, 600);
  };

  const handleToggleExpand = () => {
    clearCloseTimer();
    setSpecialtyMenuOpen(false);
    setExportMenuOpen(false);
    if (isPinned) {
      setIsPinned(false);
      setIsExpanded(false);
      return;
    }
    setIsExpanded((prev) => !prev);
  };

  const handleTogglePin = () => {
    clearCloseTimer();
    setSpecialtyMenuOpen(false);
    setExportMenuOpen(false);
    setIsPinned((prev) => {
      const next = !prev;
      setIsExpanded(next);
      return next;
    });
  };

  const handleToggleSpecialtyMenu = () => {
    setExportMenuOpen(false);
    setSpecialtyMenuOpen((prev) => {
      if (prev) return false;
      if (specialtyTriggerRef.current) {
        setSpecialtyPos(computePopoverPosition(specialtyTriggerRef.current, 'left', 288));
      }
      return true;
    });
  };

  const handleToggleExportMenu = (source: 'collapsed' | 'expanded') => {
    setSpecialtyMenuOpen(false);
    const triggerEl =
      source === 'collapsed'
        ? collapsedExportTriggerRef.current
        : expandedExportTriggerRef.current;

    if (exportMenuOpen && exportAnchorSource === source) {
      setExportMenuOpen(false);
      return;
    }

    exportAnchorRef.current = triggerEl;
    setExportAnchorSource(source);
    if (triggerEl) {
      setExportPos(computePopoverPosition(triggerEl, 'right', 288));
    }
    setExportMenuOpen(true);
  };

  const savedLabel = `Đã lưu tự động${lastSavedAt ? ` · ${lastSavedAt}` : ''}`;

  return (
    <header
      ref={headerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      className="no-print sticky top-0 z-40 border-b border-sky-200/80 bg-white/92 backdrop-blur-md transition-colors dark:border-slate-700/80 dark:bg-slate-900/92"
    >
      {/* Dải thanh công cụ mỏng gọn ở mép trên (~40px) */}
      <div className="mx-auto flex h-10 max-w-[1920px] items-center justify-between gap-2 px-3 sm:px-4">
        {/* Bên trái: Logo + Tên app + Badge chuyên khoa + Chấm trạng thái đã lưu */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-cyan-600 to-sky-500 text-white shadow-xs shadow-cyan-500/20">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 128 128"
              fill="none"
              className="h-7 w-7"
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

          <span className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Bệnh Án Pro Max
          </span>

          <span className="shrink-0 rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800 ring-1 ring-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:ring-cyan-800/70">
            <span className="sm:hidden">{SPECIALTY_SHORT_LABELS[specialty]}</span>
            <span className="hidden sm:inline">{SPECIALTY_LABELS[specialty]}</span>
          </span>

          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50/90 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800/60"
            title={savedLabel}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="hidden md:inline">
              Đã lưu{lastSavedAt ? ` · ${lastSavedAt}` : ''}
            </span>
          </span>
        </div>

        {/* Bên phải: Cụm icon nhanh khi thu gọn + nút Ghim & nút Mở rộng */}
        <div className="flex shrink-0 items-center gap-1">
          {!isOpen && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenRecords}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/80 px-2 text-xs font-semibold text-sky-800 transition hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
                title="Danh sách bệnh án"
                aria-label={`Danh sách bệnh án (${recordCount})`}
              >
                <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="rounded-full bg-cyan-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white dark:bg-cyan-500 dark:text-slate-950">
                  {recordCount}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenCalculators}
                className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                title="Thang điểm Y khoa"
                aria-label="Thang điểm Y khoa"
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onToggleDarkMode}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
                title={darkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
                aria-label={darkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
              >
                {darkMode ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                title="Cài đặt"
                aria-label="Cài đặt"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                ref={collapsedExportTriggerRef}
                type="button"
                disabled={isExporting}
                onClick={() => handleToggleExportMenu('collapsed')}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen && exportAnchorSource === 'collapsed'}
                className="hidden h-7 cursor-pointer items-center gap-1 rounded-lg bg-cyan-600 px-2 text-xs font-semibold text-white transition hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60 sm:inline-flex dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                title="Xuất dữ liệu"
                aria-label="Xuất dữ liệu"
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden md:inline">Xuất dữ liệu</span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                    exportMenuOpen && exportAnchorSource === 'collapsed' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
          )}

          {/* Nút Ghim / Bỏ ghim */}
          <button
            type="button"
            onClick={handleTogglePin}
            aria-pressed={isPinned}
            title={
              isPinned
                ? 'Bỏ ghim thanh công cụ (tự thu gọn)'
                : 'Ghim thanh công cụ luôn mở'
            }
            aria-label={isPinned ? 'Bỏ ghim thanh công cụ' : 'Ghim thanh công cụ'}
            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition ${
              isPinned
                ? 'border-cyan-500 bg-cyan-50 text-cyan-700 dark:border-cyan-400 dark:bg-cyan-950/60 dark:text-cyan-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {isPinned ? (
              <PinOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Pin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">{isPinned ? 'Đã ghim' : 'Ghim'}</span>
          </button>

          {/* Nút mũi tên mở / thu gọn (hỗ trợ cả thiết bị cảm ứng) */}
          <button
            type="button"
            onClick={handleToggleExpand}
            aria-expanded={isOpen}
            title={isOpen ? 'Thu gọn thanh công cụ' : 'Mở rộng thanh công cụ'}
            aria-label={isOpen ? 'Thu gọn thanh công cụ' : 'Mở rộng thanh công cụ'}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-sky-200 bg-sky-50/80 text-sky-700 transition hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : 'rotate-0'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Bảng điều khiển đầy đủ: bung mượt khi rê chuột, chạm mở hoặc ghim cố định */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isPinned
            ? 'relative border-t border-sky-100/90 dark:border-slate-800'
            : 'absolute inset-x-0 top-full z-40 border-b border-sky-200/90 bg-white/95 shadow-lg backdrop-blur-md dark:border-slate-700/90 dark:bg-slate-900/95'
        } ${
          isOpen
            ? 'pointer-events-auto grid-rows-[1fr] opacity-100'
            : 'pointer-events-none grid-rows-[0fr] border-b-0 opacity-0 shadow-none'
        }`}
      >
        <div className="overflow-hidden">
          <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
            {/* Chọn chuyên khoa bệnh án */}
            <button
              ref={specialtyTriggerRef}
              type="button"
              onClick={handleToggleSpecialtyMenu}
              aria-haspopup="listbox"
              aria-expanded={specialtyMenuOpen}
              aria-label={`Chọn chuyên khoa bệnh án: ${SPECIALTY_LABELS[specialty]}`}
              className="inline-flex min-h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200/90 bg-sky-50/70 px-2.5 py-1 text-xs transition hover:border-cyan-400 hover:bg-sky-100/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-cyan-500 dark:hover:bg-slate-800"
            >
              <span className="shrink-0 font-medium text-slate-500 dark:text-slate-400">
                Chuyên khoa:
              </span>
              <span className="truncate font-semibold text-cyan-800 dark:text-cyan-300">
                {SPECIALTY_LABELS[specialty]}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400 ${
                  specialtyMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {/* Cụm nút công cụ & xuất file */}
            <div className="flex w-full flex-wrap items-center justify-between gap-1.5 lg:w-auto lg:justify-end">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenRecords}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/80 px-2.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-200 dark:hover:bg-slate-700"
                >
                  <FolderOpen
                    className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400"
                    aria-hidden="true"
                  />
                  <span>Danh sách bệnh án</span>
                  <span className="rounded-full bg-cyan-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white dark:bg-cyan-500 dark:text-slate-950">
                    {recordCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCalculators}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Calculator
                    className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400"
                    aria-hidden="true"
                  />
                  <span>Thang điểm</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
                  title={darkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
                  aria-label={darkMode ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
                >
                  {darkMode ? (
                    <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{darkMode ? 'Nền sáng' : 'Nền tối'}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  title="Cài đặt"
                  aria-label="Cài đặt"
                >
                  <Settings className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Cài đặt</span>
                </button>
              </div>

              {/* Nút xuất dữ liệu hợp nhất */}
              <button
                ref={expandedExportTriggerRef}
                type="button"
                disabled={isExporting}
                onClick={() => handleToggleExportMenu('expanded')}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen && exportAnchorSource === 'expanded'}
                aria-label="Xuất dữ liệu"
                className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-cyan-600 px-3 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                ) : (
                  <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>Xuất dữ liệu</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                    exportMenuOpen && exportAnchorSource === 'expanded' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Popover chọn chuyên khoa (14 chuyên khoa) qua Portal */}
      {specialtyMenuOpen &&
        specialtyPos &&
        createPortal(
          <div
            ref={specialtyPopoverRef}
            role="listbox"
            aria-label="Danh sách chuyên khoa"
            style={{
              top: specialtyPos.top,
              left: specialtyPos.left,
              width: specialtyPos.width,
            }}
            className="fixed z-50 max-h-[min(360px,65dvh)] w-72 max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border border-sky-200 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10"
          >
            <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Chuyên khoa chính
            </div>
            <div className="space-y-0.5">
              {MAIN_SPECIALTIES.map((item) => {
                const active = specialty === item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChangeSpecialty(item);
                      setSpecialtyMenuOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      active
                        ? 'bg-cyan-50 font-semibold text-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-200'
                        : 'font-medium text-slate-700 hover:bg-sky-50/70 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate">{SPECIALTY_LABELS[item]}</span>
                      {item === 'noi' && (
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                            active
                              ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/80 dark:text-cyan-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          mặc định
                        </span>
                      )}
                    </span>
                    {active && (
                      <Check
                        className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="my-1.5 border-t border-slate-100 dark:border-slate-800" />

            <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Các chuyên khoa lẻ
            </div>
            <div className="space-y-0.5">
              {SUBSPECIALTIES_CATALOG.map((sub) => {
                const active = specialty === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChangeSpecialty(sub.id);
                      setSpecialtyMenuOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      active
                        ? 'bg-cyan-50 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-100'
                        : 'text-slate-700 hover:bg-sky-50/70 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-xs ${
                          active
                            ? 'font-semibold text-cyan-800 dark:text-cyan-200'
                            : 'font-semibold text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {SPECIALTY_LABELS[sub.id]}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {sub.description}
                      </span>
                    </span>
                    {active && (
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}

      {/* Popover chọn định dạng xuất dữ liệu qua Portal */}
      {exportMenuOpen &&
        exportPos &&
        createPortal(
          <div
            ref={exportPopoverRef}
            role="menu"
            aria-label="Chọn định dạng xuất dữ liệu"
            style={{
              top: exportPos.top,
              left: exportPos.left,
              width: exportPos.width,
            }}
            className="fixed z-50 w-72 max-w-[calc(100vw-24px)] rounded-2xl border border-sky-200 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:ring-white/10"
          >
            <button
              type="button"
              role="menuitem"
              disabled={isExporting}
              onClick={() => {
                setExportMenuOpen(false);
                onExportPdf();
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-slate-800"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Printer className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Xuất PDF / In khổ A4
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  In trực tiếp hoặc lưu file PDF chuẩn A4
                </span>
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={isExporting}
              onClick={() => {
                setExportMenuOpen(false);
                onExportDocx();
              }}
              className="mt-0.5 flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-cyan-50/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-cyan-950/40"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Xuất Word (.docx)
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Tải file Word chỉnh sửa trên máy tính
                </span>
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={isExporting}
              onClick={() => {
                setExportMenuOpen(false);
                onExportGoogleDocs();
              }}
              className="mt-0.5 flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-sky-50/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-sky-950/40"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
                <FileUp className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Tạo Google Docs
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Lưu trực tiếp vào Google Drive cá nhân
                </span>
              </span>
            </button>
          </div>,
          document.body,
        )}
    </header>
  );
};

export default TopToolbar;
