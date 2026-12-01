import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ClipboardEdit,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  FileUp,
  Printer,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { A4Preview } from './components/A4Preview';
import {
  CalculatorsModal,
  type CalculatorInsertTarget,
} from './components/CalculatorsModal';
import {
  PreExportModal,
  RecordManagerModal,
  SettingsModal,
  type ExportFormat,
} from './components/Modals';
import { RecordForm } from './components/RecordForm';
import { TopToolbar } from './components/TopToolbar';
import {
  createEmptyRecord,
  isSubspecialty,
  SPECIALTY_LABELS,
  SUBSPECIALTIES_CATALOG,
} from './data/medicalData';
import type {
  AppSettings,
  ExportOptions,
  MedicalRecord,
  Specialty,
} from './types/record';
import { prepareExportRecord } from './utils/clinical';
import { exportRecordToDocx } from './utils/exportDocx';
import { exportRecordToGoogleDocs } from './utils/exportGoogleDocs';
import {
  loadActiveRecordId,
  loadRecords,
  loadSettings,
  saveActiveRecordId,
  saveRecords,
  saveSettings,
} from './utils/storage';

interface ToastState {
  id: number;
  type: 'success' | 'info' | 'warning' | 'error';
  text: string;
  linkUrl?: string;
  linkLabel?: string;
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function appendClinicalNote(existing: string, addition: string): string {
  const cleanAdd = addition.trim();
  if (!cleanAdd) return existing;
  const trimmed = existing.trim();
  if (!trimmed) return cleanAdd;
  if (trimmed.includes(cleanAdd)) return existing;
  return `${trimmed}\n- ${cleanAdd}`;
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [records, setRecords] = useState<MedicalRecord[]>(() => {
    const saved = loadRecords();
    if (saved.length > 0) return saved;
    return [createEmptyRecord('noi', settings.defaultStudent)];
  });

  const [activeRecordId, setActiveRecordId] = useState<string>(() => {
    const savedActiveId = loadActiveRecordId();
    if (savedActiveId && records.some((r) => r.id === savedActiveId)) {
      return savedActiveId;
    }
    return records[0]?.id ?? '';
  });

  const [activeStep, setActiveStep] = useState<number>(0);
  const [mobileTab, setMobileTab] = useState<'form' | 'preview'>('form');
  const [mobileExportSheetOpen, setMobileExportSheetOpen] = useState<boolean>(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [lastSavedAt, setLastSavedAt] = useState<string>(() => formatCurrentTime());

  // Modals state
  const [recordsModalOpen, setRecordsModalOpen] = useState<boolean>(false);
  const [calculatorsModalOpen, setCalculatorsModalOpen] = useState<boolean>(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState<boolean>(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [printRecord, setPrintRecord] = useState<MedicalRecord | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const printContainerRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback(
    (
      type: ToastState['type'],
      text: string,
      linkUrl?: string,
      linkLabel?: string,
    ) => {
      setToast({
        id: Date.now(),
        type,
        text,
        linkUrl,
        linkLabel,
      });
    },
    [],
  );

  // Đảm bảo activeRecordId luôn trỏ tới 1 bệnh án hợp lệ
  const activeRecord = useMemo(() => {
    return records.find((r) => r.id === activeRecordId) ?? records[0];
  }, [records, activeRecordId]);

  useEffect(() => {
    if (activeRecord && activeRecord.id !== activeRecordId) {
      setActiveRecordId(activeRecord.id);
    }
  }, [activeRecord, activeRecordId]);

  // Đồng bộ localStorage cho records, activeRecordId và settings + dark mode
  useEffect(() => {
    saveRecords(records);
    setLastSavedAt(formatCurrentTime());
  }, [records]);

  useEffect(() => {
    if (activeRecordId) {
      saveActiveRecordId(activeRecordId);
    }
  }, [activeRecordId]);

  useEffect(() => {
    saveSettings(settings);
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  // Tự ẩn toast
  useEffect(() => {
    if (!toast) return;
    const timeout = toast.linkUrl ? 12000 : 5000;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, timeout);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleUpdateActiveRecord = useCallback((nextRecord: MedicalRecord) => {
    const stamped: MedicalRecord = {
      ...nextRecord,
      updatedAt: new Date().toISOString(),
    };
    setRecords((prev) =>
      prev.map((item) => (item.id === stamped.id ? stamped : item)),
    );
  }, []);

  const handleSaveStudentProfile = useCallback(
    (header: MedicalRecord['header']) => {
      setSettings((prev) => {
        const next: AppSettings = {
          ...prev,
          defaultStudent: {
            school: header.school,
            className: header.className,
            moduleName: header.moduleName,
            groupName: header.groupName,
            studentName: header.studentName,
            studentId: header.studentId,
            score: '',
          },
        };
        saveSettings(next);
        return next;
      });
      showToast('success', 'Đã lưu thông tin sinh viên mặc định');
    },
    [showToast],
  );

  const handleChangeSpecialty = useCallback(
    (specialty: Specialty) => {
      if (!activeRecord || activeRecord.specialty === specialty) return;
      let nextExam = activeRecord.exam;
      if (isSubspecialty(specialty)) {
        const currentSelected = activeRecord.exam.selectedSubspecialties ?? [];
        if (!currentSelected.includes(specialty)) {
          const merged = new Set([...currentSelected, specialty]);
          const orderedSelected = SUBSPECIALTIES_CATALOG.map((item) => item.id).filter(
            (id) => merged.has(id),
          );
          nextExam = {
            ...activeRecord.exam,
            selectedSubspecialties: orderedSelected,
          };
        }
      }
      handleUpdateActiveRecord({
        ...activeRecord,
        specialty,
        exam: nextExam,
      });
      showToast('info', `Đã chuyển chuyên khoa sang ${SPECIALTY_LABELS[specialty]}.`);
    },
    [activeRecord, handleUpdateActiveRecord, showToast],
  );

  const handleCreateRecord = useCallback(
    (newRecord: MedicalRecord) => {
      setRecords((prev) => [newRecord, ...prev]);
      setActiveRecordId(newRecord.id);
      setActiveStep(0);
      setMobileTab('form');
      showToast('success', `Đã mở bệnh án "${newRecord.admin.fullName || newRecord.title}".`);
    },
    [showToast],
  );

  const handleDuplicateRecord = useCallback(
    (id: string) => {
      const source = records.find((r) => r.id === id);
      if (!source) return;
      const now = new Date().toISOString();
      const copy: MedicalRecord = {
        ...structuredClone(source),
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: `${source.title || source.admin.fullName || 'Bệnh án'} (Bản sao)`,
        createdAt: now,
        updatedAt: now,
      };
      setRecords((prev) => [copy, ...prev]);
      setActiveRecordId(copy.id);
      showToast('success', 'Đã nhân bản bệnh án.');
    },
    [records, showToast],
  );

  const handleDeleteRecord = useCallback(
    (id: string) => {
      setRecords((prev) => {
        const remaining = prev.filter((r) => r.id !== id);
        if (remaining.length === 0) {
          const fallback = createEmptyRecord('noi', settings.defaultStudent);
          setActiveRecordId(fallback.id);
          return [fallback];
        }
        if (activeRecordId === id) {
          setActiveRecordId(remaining[0].id);
        }
        return remaining;
      });
      showToast('info', 'Đã xóa bệnh án.');
    },
    [activeRecordId, settings.defaultStudent, showToast],
  );

  const handleInsertCalculatorResult = useCallback(
    (target: CalculatorInsertTarget, text: string) => {
      if (!activeRecord) return;
      const next = structuredClone(activeRecord);
      let nextStep = activeStep;

      switch (target) {
        case 'generalNote':
          next.exam.generalNote = appendClinicalNote(next.exam.generalNote, text);
          nextStep = 3;
          break;
        case 'neuroMsk':
          next.exam.neuroMsk = appendClinicalNote(next.exam.neuroMsk, text);
          nextStep = 3;
          break;
        case 'chestLung':
          next.exam.chestLung = appendClinicalNote(next.exam.chestLung, text);
          nextStep = 3;
          break;
        case 'chestHeart':
          next.exam.chestHeart = appendClinicalNote(next.exam.chestHeart, text);
          nextStep = 3;
          break;
        case 'sanPelvic':
          next.specialtyData.san.pelvicExam = appendClinicalNote(
            next.specialtyData.san.pelvicExam,
            text,
          );
          nextStep = 4;
          break;
        case 'nhiGrowth':
          next.specialtyData.nhi.growthAssessment = appendClinicalNote(
            next.specialtyData.nhi.growthAssessment,
            text,
          );
          nextStep = 4;
          break;
        case 'summary':
          next.summary = appendClinicalNote(next.summary, text);
          nextStep = 5;
          break;
      }

      handleUpdateActiveRecord(next);
      setActiveStep(nextStep);
      setMobileTab('form');
      showToast('success', 'Đã chèn kết quả thang điểm vào bệnh án.');
    },
    [activeRecord, activeStep, handleUpdateActiveRecord, showToast],
  );

  const handleRequestExport = useCallback(
    (format: ExportFormat) => {
      setMobileExportSheetOpen(false);
      setExportError(null);
      if (format === 'gdocs' && !settings.googleClientId.trim()) {
        showToast(
          'warning',
          'Chưa cấu hình Google Client ID. Vui lòng dán Client ID trong Cài đặt để tạo Google Docs.',
        );
        setSettingsModalOpen(true);
        return;
      }
      setExportFormat(format);
    },
    [settings.googleClientId, showToast],
  );

  const handleConfirmExport = useCallback(
    async (options: ExportOptions) => {
      if (!activeRecord || !exportFormat) return;
      setExportError(null);

      if (exportFormat === 'pdf') {
        const prepared = prepareExportRecord(activeRecord, options);
        if (!options.includeImages) {
          prepared.labResults = {
            ...prepared.labResults,
            imagingItems: prepared.labResults.imagingItems.map((item) => ({
              ...item,
              imageId: undefined,
              pendingImage: false,
            })),
          };
        }
        setPrintRecord(prepared);
        setExportFormat(null);

        // Chờ DOM `.print-only` render xong và nạp xong ảnh IndexedDB trước khi gọi window.print()
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            window.setTimeout(async () => {
              const container = printContainerRef.current;
              if (container) {
                const imgs = Array.from(container.querySelectorAll('img'));
                await Promise.all(
                  imgs.map(
                    (img) =>
                      img.complete ||
                      new Promise<void>((resolve) => {
                        img.addEventListener('load', () => resolve(), { once: true });
                        img.addEventListener('error', () => resolve(), { once: true });
                        window.setTimeout(resolve, 1200);
                      }),
                  ),
                );
              }
              window.print();
            }, 120);
          });
        });
        return;
      }

      setIsExporting(true);
      try {
        if (exportFormat === 'docx') {
          await exportRecordToDocx(activeRecord, options);
          setExportFormat(null);
          showToast('success', 'Đã xuất file Word (.docx) thành công.');
          return;
        }

        if (exportFormat === 'gdocs') {
          if (!settings.googleClientId.trim()) {
            setExportFormat(null);
            setSettingsModalOpen(true);
            showToast(
              'warning',
              'Chưa có Google Client ID. Hãy cấu hình trong Cài đặt trước khi tạo Google Docs.',
            );
            return;
          }

          const { webViewLink } = await exportRecordToGoogleDocs(
            activeRecord,
            options,
            settings.googleClientId,
          );
          setExportFormat(null);
          const popup = window.open(webViewLink, '_blank', 'noopener,noreferrer');
          if (popup) {
            showToast(
              'success',
              'Đã tạo Google Docs thành công trên Google Drive.',
              webViewLink,
              'Mở lại Google Docs',
            );
          } else {
            showToast(
              'info',
              'Đã tạo Google Docs! Trình duyệt chặn mở tab tự động — bấm liên kết bên cạnh để mở.',
              webViewLink,
              'Mở Google Docs',
            );
          }
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Có lỗi xảy ra khi xuất tài liệu. Vui lòng thử lại.';
        setExportError(message);
      } finally {
        setIsExporting(false);
      }
    },
    [activeRecord, exportFormat, settings.googleClientId, showToast],
  );

  if (!activeRecord) return null;

  return (
    <>
      <div className="no-print flex min-h-[100dvh] flex-col bg-[var(--bg-app)] pb-16 text-[var(--text-primary)] transition-colors lg:h-dvh lg:overflow-hidden lg:pb-0">
        <TopToolbar
          specialty={activeRecord.specialty}
          onChangeSpecialty={handleChangeSpecialty}
          recordCount={records.length}
          lastSavedAt={lastSavedAt}
          darkMode={settings.darkMode}
          onToggleDarkMode={() =>
            setSettings((prev) => ({ ...prev, darkMode: !prev.darkMode }))
          }
          onOpenRecords={() => setRecordsModalOpen(true)}
          onOpenCalculators={() => setCalculatorsModalOpen(true)}
          onOpenSettings={() => setSettingsModalOpen(true)}
          onExportPdf={() => handleRequestExport('pdf')}
          onExportDocx={() => handleRequestExport('docx')}
          onExportGoogleDocs={() => handleRequestExport('gdocs')}
          isExporting={isExporting}
        />

        {/* Bố cục chính: 2 cột (60% Form / 40% A4 Preview) trên desktop, 1 tab trên mobile/tablet */}
        <main className="mx-auto flex w-full max-w-[1920px] flex-1 flex-col gap-4 p-2.5 sm:p-4 lg:min-h-0 lg:flex-row lg:overflow-hidden">
          {/* Cột trái: Form nhập liệu (cuộn độc lập) */}
          <section
            aria-label="Biểu mẫu nhập bệnh án"
            className={`min-w-0 flex-col lg:flex lg:h-full lg:w-[60%] lg:overflow-y-auto lg:pr-1 ${
              mobileTab === 'form' ? 'flex' : 'hidden'
            }`}
          >
            <RecordForm
              record={activeRecord}
              onChange={handleUpdateActiveRecord}
              onOpenCalculators={() => setCalculatorsModalOpen(true)}
              onSaveStudentProfile={handleSaveStudentProfile}
              activeStep={activeStep}
              onStepChange={setActiveStep}
            />
          </section>

          {/* Cột phải: Xem trước khổ A4 (thanh zoom cố định + vùng A4 cuộn độc lập) */}
          <section
            aria-label="Xem trước bệnh án khổ A4"
            className={`min-w-0 flex-col lg:flex lg:h-full lg:w-[40%] lg:overflow-hidden ${
              mobileTab === 'preview' ? 'flex h-[calc(100dvh-185px)] sm:h-[calc(100dvh-170px)] lg:h-full' : 'hidden'
            }`}
          >
            {/* Thanh điều khiển zoom A4 */}
            <div className="mb-2 flex shrink-0 items-center justify-between rounded-xl border border-sky-200 bg-white/90 px-3 py-1.5 shadow-2xs dark:border-slate-700 dark:bg-slate-900/90">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Eye className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                <span>Xem trước A4 trực tiếp</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setZoomScale((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))
                  }
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  title="Thu nhỏ"
                  aria-label="Thu nhỏ trang xem trước"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[44px] text-center text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoomScale((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))
                  }
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  title="Phóng to"
                  aria-label="Phóng to trang xem trước"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {zoomScale !== 1 && (
                  <button
                    type="button"
                    onClick={() => setZoomScale(1)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    title="Đặt lại 100%"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span className="hidden sm:inline">Vừa khung</span>
                  </button>
                )}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto rounded-2xl">
              <A4Preview record={activeRecord} zoomScale={zoomScale} />
            </div>
          </section>
        </main>

        {/* Menu chọn nhanh xuất file trên mobile/tablet */}
        {mobileExportSheetOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
            onClick={() => setMobileExportSheetOpen(false)}
          >
            <div
              className="fixed inset-x-3 bottom-16 rounded-2xl border border-sky-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Chọn định dạng xuất bệnh án
                </span>
                <button
                  type="button"
                  onClick={() => setMobileExportSheetOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Đóng menu xuất file"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid gap-1.5">
                <button
                  type="button"
                  onClick={() => handleRequestExport('pdf')}
                  className="flex h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
                  <span>Xuất PDF / In khổ A4</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestExport('docx')}
                  className="flex h-10 cursor-pointer items-center gap-2.5 rounded-xl bg-cyan-600 px-3 text-xs font-semibold text-white hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Xuất Word (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestExport('gdocs')}
                  className="flex h-10 cursor-pointer items-center gap-2.5 rounded-xl bg-sky-600 px-3 text-xs font-semibold text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950"
                >
                  <FileUp className="h-4 w-4" aria-hidden="true" />
                  <span>Tạo Google Docs trên Drive</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Thanh điều hướng đáy cho Mobile / Tablet (< lg) */}
        <nav
          aria-label="Điều hướng nhanh trên thiết bị di động"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-sky-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-700 dark:bg-slate-900/95"
        >
          <button
            type="button"
            onClick={() => {
              setMobileTab('form');
              setMobileExportSheetOpen(false);
            }}
            className={`flex h-14 cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              mobileTab === 'form'
                ? 'text-cyan-700 dark:text-cyan-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ClipboardEdit className="h-4 w-4" aria-hidden="true" />
            <span>Nhập liệu</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileTab('preview');
              setMobileExportSheetOpen(false);
            }}
            className={`flex h-14 cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              mobileTab === 'preview'
                ? 'text-cyan-700 dark:text-cyan-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Xem trước A4</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileExportSheetOpen(false);
              setCalculatorsModalOpen(true);
            }}
            className="flex h-14 cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-slate-500 transition hover:text-cyan-700 dark:text-slate-400 dark:hover:text-cyan-400"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>Thang điểm</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileExportSheetOpen((v) => !v)}
            className={`flex h-14 cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
              mobileExportSheetOpen
                ? 'text-cyan-700 dark:text-cyan-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>Xuất dữ liệu</span>
          </button>
        </nav>

        {/* Toast thông báo */}
        {toast && (
          <div className="fixed right-3 bottom-16 z-50 max-w-md lg:right-5 lg:bottom-5">
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs shadow-xl ${
                toast.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                  : toast.type === 'warning'
                    ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200'
                    : toast.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200'
                      : 'border-sky-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-relaxed">{toast.text}</p>
                {toast.linkUrl && (
                  <a
                    href={toast.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 font-bold text-cyan-700 underline dark:text-cyan-300"
                  >
                    <span>{toast.linkLabel || 'Mở liên kết'}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="rounded p-0.5 opacity-70 hover:opacity-100"
                aria-label="Đóng thông báo"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Các hộp thoại Modal */}
        <CalculatorsModal
          isOpen={calculatorsModalOpen}
          onClose={() => setCalculatorsModalOpen(false)}
          onInsertResult={handleInsertCalculatorResult}
          defaultSpecialty={activeRecord.specialty}
        />

        <PreExportModal
          isOpen={exportFormat !== null}
          format={exportFormat}
          record={activeRecord}
          isSubmitting={isExporting}
          errorMessage={exportError}
          onClose={() => {
            if (!isExporting) {
              setExportFormat(null);
              setExportError(null);
            }
          }}
          onConfirm={handleConfirmExport}
        />

        <RecordManagerModal
          isOpen={recordsModalOpen}
          records={records}
          activeRecordId={activeRecord.id}
          defaultStudent={settings.defaultStudent}
          onClose={() => setRecordsModalOpen(false)}
          onSelectRecord={(id) => {
            setActiveRecordId(id);
            setActiveStep(0);
          }}
          onCreateRecord={handleCreateRecord}
          onDuplicateRecord={handleDuplicateRecord}
          onDeleteRecord={handleDeleteRecord}
        />

        <SettingsModal
          isOpen={settingsModalOpen}
          settings={settings}
          onClose={() => setSettingsModalOpen(false)}
          onSave={(next) => {
            setSettings(next);
            showToast('success', 'Đã lưu cài đặt ứng dụng.');
          }}
        />
      </div>

      {/* Vùng in cấp cao nhất (ngoài .no-print) để @media print xuất A4 chuẩn không bị cắt overflow */}
      <div ref={printContainerRef} className="print-only">
        <A4Preview record={printRecord ?? activeRecord} isPrintMode />
      </div>
    </>
  );
}

export default App;
