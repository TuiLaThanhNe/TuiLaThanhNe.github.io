import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Baby,
  BookmarkCheck,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSearch,
  FlaskConical,
  HeartPulse,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Scissors,
  Search,
  Sparkles,
  Stethoscope,
  Trash2,
  UserCheck,
  Wand2,
} from 'lucide-react';
import {
  COMMON_COMORBIDITIES,
  createEmptyClinicalSigns,
  isSubspecialty,
  LAB_PRESETS,
  NORMAL_DEFAULTS,
  PROPOSED_LAB_CATALOG,
  QUICK_SNIPPETS,
  SPECIALTY_LABELS,
  SPECIALTY_SHORT_LABELS,
  SUBSPECIALTIES_CATALOG,
  type ComorbidityTemplate,
  type ProposedLabCatalogItem,
} from '../data/medicalData';
import type {
  BabinskiResult,
  ClinicalSignChoice,
  ClinicalSignsState,
  IcdItem,
  ImagingItem,
  LabTable,
  MedicalRecord,
  NgoaiSpecialtyData,
  NhiSpecialtyData,
  SanSpecialtyData,
  SubspecialtyId,
} from '../types/record';
import { calculateBmiAsia, calculateEddFromLmp, generateAutoSummary } from '../utils/clinical';
import {
  loadIcd10Catalog,
  searchIcd10,
  suggestIcd10FromDiagnosis,
  type Icd10Entry,
} from '../utils/icd10';
import { LabResultsSection } from './LabResultsSection';
import { SmartTextarea } from './SmartTextarea';

export interface RecordFormProps {
  record: MedicalRecord;
  onChange: (next: MedicalRecord) => void;
  onOpenCalculators?: () => void;
  activeStep?: number;
  onStepChange?: (step: number) => void;
  onSaveStudentProfile?: (header: MedicalRecord['header']) => void;
}

interface StepDefinition {
  index: number;
  shortTitle: string;
  fullTitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STEPS: StepDefinition[] = [
  { index: 0, shortTitle: '1. Hành chính', fullTitle: 'Bước 1: Thông tin SV & Hành chính', icon: UserCheck },
  { index: 1, shortTitle: '2. Lý do & Bệnh sử', fullTitle: 'Bước 2: Lý do vào viện & Bệnh sử', icon: ClipboardList },
  { index: 2, shortTitle: '3. Tiền căn & Cơ quan', fullTitle: 'Bước 3: Tiền căn & Lược qua cơ quan', icon: HistoryIconFallback },
  { index: 3, shortTitle: '4. Khám lâm sàng', fullTitle: 'Bước 4: Khám lâm sàng & Sinh hiệu', icon: Stethoscope },
  { index: 4, shortTitle: '5. Chuyên khoa', fullTitle: 'Bước 5: Chuyên khoa đặc thù', icon: Activity },
  { index: 5, shortTitle: '6. Tóm tắt & CĐ đầu', fullTitle: 'Bước 6: Tóm tắt, Đặt vấn đề & Biện luận', icon: FileSearch },
  { index: 6, shortTitle: '7. Cận lâm sàng', fullTitle: 'Bước 7: Đề nghị & Kết quả CLS', icon: FlaskConical },
  { index: 7, shortTitle: '8. CĐ xác định & ĐT', fullTitle: 'Bước 8: Chẩn đoán xác định, Điều trị & Tiên lượng', icon: HeartPulse },
];

function HistoryIconFallback({ className }: { className?: string }) {
  return <ClipboardList className={className} />;
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: 'text' | 'date' | 'number';
  className?: string;
  helperText?: string;
}

const TextField: React.FC<TextFieldProps> = ({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  className = '',
  helperText,
}) => {
  const inputId = useId();
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label
        htmlFor={inputId}
        className="text-xs font-semibold text-slate-700 dark:text-slate-200"
      >
        {label}
      </label>
      <input
        id={inputId}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition-colors focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-400"
      />
      {helperText ? (
        <span className="text-[11px] text-slate-500 dark:text-slate-400">{helperText}</span>
      ) : null}
    </div>
  );
};

interface SectionPanelProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

const SectionPanel: React.FC<SectionPanelProps> = ({ title, subtitle, action, children }) => (
  <section className="rounded-2xl border border-sky-100 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900/80">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
      <div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
        {subtitle ? (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
    <div className="flex flex-col gap-4">{children}</div>
  </section>
);

function getBmiBadgeStyle(bmi: number): string {
  if (bmi < 18.5) {
    return 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200';
  }
  if (bmi < 23.0) {
    return 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200';
  }
  if (bmi < 25.0) {
    return 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200';
  }
  return 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200';
}

const BABINSKI_OPTIONS: ReadonlyArray<{ value: BabinskiResult; label: string }> = [
  { value: '', label: 'Chưa khám' },
  { value: 'flexor', label: 'Gập lòng (Âm tính)' },
  { value: 'extensor', label: 'Ngón cái duỗi lưng + xòe nan quạt (Dương tính)' },
  { value: 'mute', label: 'Không phản ứng (Câm)' },
];

type OtherClinicalSignKey = Exclude<keyof ClinicalSignsState, 'babinskiLeft' | 'babinskiRight'>;

const CLINICAL_SIGN_CONFIGS: ReadonlyArray<{
  key: OtherClinicalSignKey;
  label: string;
  bilateral?: boolean;
}> = [
  { key: 'murphy', label: 'Nghiệm pháp Murphy' },
  { key: 'mcburney', label: 'Điểm McBurney' },
  { key: 'blumberg', label: 'Phản ứng dội (Blumberg)' },
  { key: 'abdominalGuarding', label: 'Co cứng thành bụng' },
  { key: 'kidneyTouch', label: 'Chạm thận / Bập bềnh thận', bilateral: true },
  { key: 'tinel', label: 'Dấu Tinel', bilateral: true },
  { key: 'phalen', label: 'Nghiệm pháp Phalen', bilateral: true },
  { key: 'meningealSigns', label: 'Dấu màng não (Cổ gượng/Kernig/Brudzinski)' },
  { key: 'lasegue', label: 'Nghiệm pháp Lasègue', bilateral: true },
  { key: 'hoffmann', label: 'Dấu Hoffmann', bilateral: true },
  { key: 'harzer', label: 'Dấu Harzer' },
  { key: 'thrill', label: 'Rung miêu' },
  { key: 'pittingEdema', label: 'Phù ấn lõm', bilateral: true },
];

const SINGLE_SIGN_OPTIONS: ReadonlyArray<{ value: ClinicalSignChoice; label: string }> = [
  { value: '', label: 'Chưa khám' },
  { value: 'neg', label: 'Âm tính' },
  { value: 'pos', label: 'Dương tính' },
];

const BILATERAL_SIGN_OPTIONS: ReadonlyArray<{ value: ClinicalSignChoice; label: string }> = [
  { value: '', label: 'Chưa khám' },
  { value: 'neg', label: 'Âm tính' },
  { value: 'pos_left', label: 'Dương tính Trái' },
  { value: 'pos_right', label: 'Dương tính Phải' },
  { value: 'pos_both', label: 'Dương tính Hai bên' },
];

function getClinicalChoiceStyle(value: string, isActive: boolean): string {
  if (!isActive) {
    return 'border-slate-200 bg-white text-slate-600 hover:border-cyan-300 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800';
  }
  if (value === '') {
    return 'border-slate-400 bg-slate-100 text-slate-800 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100';
  }
  if (value === 'neg' || value === 'flexor') {
    return 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
  }
  if (value === 'mute') {
    return 'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-200';
  }
  return 'border-rose-500 bg-rose-50 text-rose-800 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200';
}

function createLabUniqueId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function appendTemplateLine(existing: string, block: string): string {
  const cleanBlock = block.trim();
  if (!cleanBlock) return existing;
  const trimmed = existing.trimEnd();
  if (!trimmed) return cleanBlock;
  if (trimmed.toLocaleLowerCase('vi').includes(cleanBlock.toLocaleLowerCase('vi'))) {
    return existing;
  }
  return `${trimmed}\n${cleanBlock}`;
}

function appendProposalLine(existing: string, proposalText: string): string {
  const cleanText = proposalText.trim();
  if (!cleanText) return existing;
  const trimmed = existing.trimEnd();
  if (!trimmed) return `- ${cleanText}`;
  if (trimmed.toLocaleLowerCase('vi').includes(cleanText.toLocaleLowerCase('vi'))) {
    return existing;
  }
  return `${trimmed}\n- ${cleanText}`;
}

function removeProposalLine(existing: string, proposalText: string): string {
  const target = proposalText.trim().toLocaleLowerCase('vi');
  if (!target || !existing.trim()) return existing;
  const nextLines = existing
    .split(/\r?\n/)
    .filter((line) => {
      const normalized = line.replace(/^[-•*]\s*/, '').trim().toLocaleLowerCase('vi');
      return normalized !== target;
    });
  return nextLines.join('\n').trimEnd();
}

function isLabTableEmpty(table: LabTable): boolean {
  return table.rows.every((row) => row.value.trim() === '' && (row.note ?? '').trim() === '');
}

function isImagingItemEmpty(item: ImagingItem): boolean {
  return (
    item.resultText.trim() === '' &&
    !item.imageId &&
    !item.pendingImage &&
    !(item.date ?? '').trim() &&
    !(item.caption ?? '').trim()
  );
}

function formatIcdSummaryCode(items: IcdItem[]): string {
  const primaries = items.filter((item) => item.role === 'primary').map((item) => item.code);
  const secondaries = items.filter((item) => item.role === 'secondary').map((item) => item.code);
  if (primaries.length > 0 && secondaries.length > 0) {
    return `${primaries.join(', ')} | Kèm: ${secondaries.join(', ')}`;
  }
  if (primaries.length > 0) {
    return primaries.join(', ');
  }
  return secondaries.join(', ');
}

const PROPOSED_LAB_GROUPS: ReadonlyArray<{
  group: ProposedLabCatalogItem['group'];
  title: string;
}> = [
  { group: 'bloodUrine', title: 'Xét nghiệm máu & nước tiểu' },
  { group: 'imaging', title: 'Chẩn đoán hình ảnh' },
  { group: 'functional', title: 'Thăm dò chức năng' },
];

export const RecordForm: React.FC<RecordFormProps> = ({
  record,
  onChange,
  onOpenCalculators,
  activeStep: controlledStep,
  onStepChange,
  onSaveStudentProfile,
}) => {
  const [internalStep, setInternalStep] = useState(0);
  const [previousSummaryForUndo, setPreviousSummaryForUndo] = useState<string | null>(null);
  const [eddFeedback, setEddFeedback] = useState<string | null>(null);
  const [studentProfileSaved, setStudentProfileSaved] = useState(false);
  const saveStudentTimerRef = useRef<number | null>(null);

  const [icdCatalog, setIcdCatalog] = useState<Icd10Entry[]>([]);
  const [icdLoading, setIcdLoading] = useState(false);
  const [icdLoaded, setIcdLoaded] = useState(false);
  const [icdQuery, setIcdQuery] = useState('');

  const currentStep = Math.max(0, Math.min(STEPS.length - 1, controlledStep ?? internalStep));

  const ensureIcdCatalogLoaded = () => {
    if (icdLoaded || icdLoading) return;
    setIcdLoading(true);
    loadIcd10Catalog()
      .then((entries) => {
        setIcdCatalog(entries);
        setIcdLoaded(true);
      })
      .finally(() => {
        setIcdLoading(false);
      });
  };

  useEffect(() => {
    if (currentStep === 7) {
      ensureIcdCatalogLoaded();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep]);

  useEffect(() => {
    return () => {
      if (saveStudentTimerRef.current !== null) {
        window.clearTimeout(saveStudentTimerRef.current);
      }
    };
  }, []);

  const goToStep = (nextStep: number) => {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, nextStep));
    if (onStepChange) {
      onStepChange(clamped);
    } else {
      setInternalStep(clamped);
    }
  };

  const bmiResult = useMemo(
    () => calculateBmiAsia(record.exam.vitals.weight, record.exam.vitals.height),
    [record.exam.vitals.weight, record.exam.vitals.height],
  );

  const touchUpdate = (patch: Partial<MedicalRecord>) => {
    onChange({
      ...record,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateHeader = (patch: Partial<MedicalRecord['header']>) =>
    touchUpdate({ header: { ...record.header, ...patch } });

  const updateAdmin = (patch: Partial<MedicalRecord['admin']>) =>
    touchUpdate({ admin: { ...record.admin, ...patch } });

  const updateChief = (patch: Partial<MedicalRecord['chiefComplaint']>) =>
    touchUpdate({ chiefComplaint: { ...record.chiefComplaint, ...patch } });

  const updateHistory = (patch: Partial<MedicalRecord['history']>) =>
    touchUpdate({ history: { ...record.history, ...patch } });

  const updatePast = (patch: Partial<MedicalRecord['pastHistory']>) =>
    touchUpdate({ pastHistory: { ...record.pastHistory, ...patch } });

  const updateRos = (patch: Partial<MedicalRecord['reviewOfSystems']>) =>
    touchUpdate({ reviewOfSystems: { ...record.reviewOfSystems, ...patch } });

  const updateExam = (patch: Partial<MedicalRecord['exam']>) =>
    touchUpdate({ exam: { ...record.exam, ...patch } });

  const updateVitals = (patch: Partial<MedicalRecord['exam']['vitals']>) =>
    touchUpdate({
      exam: {
        ...record.exam,
        vitals: { ...record.exam.vitals, ...patch },
      },
    });

  const updateNgoai = (patch: Partial<NgoaiSpecialtyData>) =>
    touchUpdate({
      specialtyData: {
        ...record.specialtyData,
        ngoai: { ...record.specialtyData.ngoai, ...patch },
      },
    });

  const updateSan = (patch: Partial<SanSpecialtyData>) =>
    touchUpdate({
      specialtyData: {
        ...record.specialtyData,
        san: { ...record.specialtyData.san, ...patch },
      },
    });

  const updateNhi = (patch: Partial<NhiSpecialtyData>) =>
    touchUpdate({
      specialtyData: {
        ...record.specialtyData,
        nhi: { ...record.specialtyData.nhi, ...patch },
      },
    });

  const handleYearOfBirthChange = (yob: string) => {
    const trimmed = yob.trim();
    const numericYear = Number(trimmed);
    const currentYear = new Date().getFullYear();
    if (/^\d{4}$/.test(trimmed) && numericYear >= 1900 && numericYear <= currentYear) {
      updateAdmin({ yearOfBirth: yob, age: String(currentYear - numericYear) });
    } else {
      updateAdmin({ yearOfBirth: yob });
    }
  };

  const handleGenerateSummary = () => {
    const generated = generateAutoSummary(record);
    if (record.summary.trim() && record.summary.trim() !== generated.trim()) {
      setPreviousSummaryForUndo(record.summary);
    }
    touchUpdate({ summary: generated });
  };

  const handleCalculateEdd = () => {
    const result = calculateEddFromLmp(record.specialtyData.san.lmp);
    if (!result) {
      setEddFeedback('Vui lòng nhập ngày kinh cuối hợp lệ (YYYY-MM-DD hoặc chọn trên lịch).');
      return;
    }
    setEddFeedback(null);
    updateSan({
      edd: result.edd,
      gestationalAge: result.gestationalAge,
    });
  };

  const handleSaveStudentProfileClick = () => {
    onSaveStudentProfile?.(record.header);
    setStudentProfileSaved(true);
    if (saveStudentTimerRef.current !== null) {
      window.clearTimeout(saveStudentTimerRef.current);
    }
    saveStudentTimerRef.current = window.setTimeout(() => {
      setStudentProfileSaved(false);
    }, 2500);
  };

  const handleInsertComorbidity = (item: ComorbidityTemplate) => {
    if (item.id === 'smoking_alcohol') {
      updatePast({ habits: appendTemplateLine(record.pastHistory.habits, item.template) });
    } else {
      updatePast({ medical: appendTemplateLine(record.pastHistory.medical, item.template) });
    }
  };

  const currentClinicalSigns = record.exam.clinicalSigns ?? createEmptyClinicalSigns();

  const updateClinicalSign = <K extends keyof ClinicalSignsState>(
    key: K,
    value: ClinicalSignsState[K],
  ) => {
    updateExam({
      clinicalSigns: {
        ...currentClinicalSigns,
        [key]: value,
      },
    });
  };

  const handleResetClinicalSigns = () => {
    updateExam({ clinicalSigns: createEmptyClinicalSigns() });
  };

  const selectedSubspecialties = record.exam.selectedSubspecialties ?? [];
  const subspecialtyNotes = record.exam.subspecialtyNotes ?? {};

  const handleToggleSubspecialty = (subId: SubspecialtyId) => {
    const isSelected = selectedSubspecialties.includes(subId);
    if (isSelected) {
      updateExam({
        selectedSubspecialties: selectedSubspecialties.filter((id) => id !== subId),
      });
    } else {
      const nextSet = new Set<SubspecialtyId>([...selectedSubspecialties, subId]);
      const ordered = SUBSPECIALTIES_CATALOG.map((item) => item.id).filter((id) => nextSet.has(id));
      updateExam({ selectedSubspecialties: ordered });
    }
  };

  const updateSubspecialtyField = (subId: SubspecialtyId, fieldKey: string, val: string) => {
    const existingForSub = subspecialtyNotes[subId] ?? {};
    updateExam({
      subspecialtyNotes: {
        ...subspecialtyNotes,
        [subId]: {
          ...existingForSub,
          [fieldKey]: val,
        },
      },
    });
  };

  const selectedProposedKeys = record.proposedLabs.selectedKeys ?? [];

  const handleToggleProposedLab = (item: ProposedLabCatalogItem) => {
    const isSelected = selectedProposedKeys.includes(item.key);
    if (isSelected) {
      const nextKeys = selectedProposedKeys.filter((k) => k !== item.key);
      const nextProposalText = removeProposalLine(
        record.proposedLabs[item.group],
        item.proposalText,
      );
      const nextTables =
        item.targetType === 'table'
          ? record.labResults.tables.filter(
              (tbl) => !(tbl.proposalKey === item.key && isLabTableEmpty(tbl)),
            )
          : record.labResults.tables;
      const nextImaging =
        item.targetType === 'imaging'
          ? record.labResults.imagingItems.filter(
              (img) => !(img.proposalKey === item.key && isImagingItemEmpty(img)),
            )
          : record.labResults.imagingItems;

      touchUpdate({
        proposedLabs: {
          ...record.proposedLabs,
          [item.group]: nextProposalText,
          selectedKeys: nextKeys,
        },
        labResults: {
          ...record.labResults,
          tables: nextTables,
          imagingItems: nextImaging,
        },
      });
      return;
    }

    const nextKeys = [...selectedProposedKeys, item.key];
    const nextProposalText = appendProposalLine(
      record.proposedLabs[item.group],
      item.proposalText,
    );

    let nextTables = record.labResults.tables;
    let nextImaging = record.labResults.imagingItems;

    if (item.targetType === 'table') {
      const alreadyExists = nextTables.some((tbl) => tbl.proposalKey === item.key);
      if (!alreadyExists) {
        const preset = LAB_PRESETS.find((p) => p.id === item.presetId);
        if (preset) {
          const newTable: LabTable = {
            id: createLabUniqueId('tbl'),
            proposalKey: item.key,
            title: preset.title,
            subtitle: preset.subtitle ?? '',
            rows: preset.rows.map((r) => ({
              ...r,
              id: createLabUniqueId('row'),
            })),
          };
          nextTables = [...nextTables, newTable];
        }
      }
    } else if (item.targetType === 'imaging') {
      const alreadyExists = nextImaging.some((img) => img.proposalKey === item.key);
      if (!alreadyExists) {
        const newImaging: ImagingItem = {
          id: createLabUniqueId('img'),
          proposalKey: item.key,
          modality: item.modality ?? 'Khác',
          title: item.defaultTitle ?? item.label,
          date: '',
          resultText: '',
          pendingImage: false,
        };
        nextImaging = [...nextImaging, newImaging];
      }
    }

    touchUpdate({
      proposedLabs: {
        ...record.proposedLabs,
        [item.group]: nextProposalText,
        selectedKeys: nextKeys,
      },
      labResults: {
        ...record.labResults,
        tables: nextTables,
        imagingItems: nextImaging,
      },
    });
  };

  const icdItems = record.finalDiagnosis.icdItems ?? [];

  const suggestedIcdEntries = useMemo(() => {
    if (icdCatalog.length === 0) return [];
    const combinedDiagnosis = `${record.finalDiagnosis.primary}\n${record.finalDiagnosis.secondary}`;
    return suggestIcd10FromDiagnosis(icdCatalog, combinedDiagnosis, 8);
  }, [icdCatalog, record.finalDiagnosis.primary, record.finalDiagnosis.secondary]);

  const icdSearchResults = useMemo(() => {
    if (!icdQuery.trim() || icdCatalog.length === 0) return [];
    return searchIcd10(icdCatalog, icdQuery, 20);
  }, [icdCatalog, icdQuery]);

  const updateIcdItems = (nextItems: IcdItem[]) => {
    touchUpdate({
      finalDiagnosis: {
        ...record.finalDiagnosis,
        icdItems: nextItems,
        icdCode: formatIcdSummaryCode(nextItems),
      },
    });
  };

  const handleAddIcdEntry = (entry: Icd10Entry, forcedRole?: 'primary' | 'secondary') => {
    const existing = icdItems.find((it) => it.code === entry.code);
    if (existing) {
      if (forcedRole && existing.role !== forcedRole) {
        updateIcdItems(
          icdItems.map((it) => (it.code === entry.code ? { ...it, role: forcedRole } : it)),
        );
      }
      return;
    }
    const hasPrimary = icdItems.some((it) => it.role === 'primary');
    const role: 'primary' | 'secondary' = forcedRole ?? (hasPrimary ? 'secondary' : 'primary');
    updateIcdItems([...icdItems, { code: entry.code, name: entry.name, role }]);
  };

  const handleToggleIcdRole = (code: string) => {
    updateIcdItems(
      icdItems.map((it) =>
        it.code === code
          ? { ...it, role: it.role === 'primary' ? 'secondary' : 'primary' }
          : it,
      ),
    );
  };

  const handleRemoveIcdItem = (code: string) => {
    updateIcdItems(icdItems.filter((it) => it.code !== code));
  };

  const progressPercent = Math.round(((currentStep + 1) / STEPS.length) * 100);
  const currentStepDef = STEPS[currentStep];

  return (
    <div className="flex flex-col gap-4">
      {/* Thanh tiến độ + Tabs 8 bước cuộn ngang dễ chạm trên mobile/tablet */}
      <div className="rounded-2xl border border-sky-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-400">
              Tiến độ soạn bệnh án
            </span>
            <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[11px] font-bold text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200">
              {currentStep + 1}/{STEPS.length}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {progressPercent}%
          </span>
        </div>

        <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-sky-500 transition-all duration-300 dark:from-cyan-400 dark:to-sky-400"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <nav
          aria-label="Các bước nhập bệnh án"
          className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:thin]"
        >
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isActive = step.index === currentStep;
            const isCompleted = step.index < currentStep;
            return (
              <button
                key={step.index}
                type="button"
                onClick={() => goToStep(step.index)}
                aria-current={isActive ? 'step' : undefined}
                className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                  isActive
                    ? 'border-cyan-600 bg-cyan-600 text-white shadow-xs dark:border-cyan-400 dark:bg-cyan-500 dark:text-slate-950'
                    : isCompleted
                      ? 'border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-300 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{step.shortTitle}</span>
                {step.index === 4 ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                        : 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300'
                    }`}
                  >
                    {SPECIALTY_SHORT_LABELS[record.specialty]}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tiêu đề bước hiện tại */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {currentStepDef.fullTitle}
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200">
          Chuyên khoa: {SPECIALTY_LABELS[record.specialty]}
        </span>
      </div>

      {/* NỘI DUNG TỪNG BƯỚC */}
      {currentStep === 0 ? (
        <div className="flex flex-col gap-4">
          <SectionPanel
            title="Thông tin sinh viên & Khung đầu trang bệnh án"
            subtitle="Hiển thị trong bảng khung đầu trang khổ A4 chuẩn ĐH KHSK"
            action={
              <button
                type="button"
                onClick={handleSaveStudentProfileClick}
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  studentProfileSaved
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200 dark:hover:bg-cyan-900/70'
                }`}
              >
                {studentProfileSaved ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{studentProfileSaved ? 'Đã lưu thông tin sinh viên' : 'Lưu thông tin sinh viên'}</span>
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <TextField
                label="Trường"
                value={record.header.school}
                onChange={(v) => updateHeader({ school: v })}
                placeholder="TRƯỜNG ĐẠI HỌC KHOA HỌC SỨC KHỎE"
                className="sm:col-span-2 lg:col-span-2"
              />
              <TextField
                label="Lớp"
                value={record.header.className}
                onChange={(v) => updateHeader({ className: v })}
                placeholder="Y2022"
              />
              <TextField
                label="Module / Bộ môn"
                value={record.header.moduleName}
                onChange={(v) => updateHeader({ moduleName: v })}
                placeholder="Nội tổng quát"
              />
              <TextField
                label="Nhóm thực tập"
                value={record.header.groupName}
                onChange={(v) => updateHeader({ groupName: v })}
                placeholder="Nhóm 1"
              />
              <TextField
                label="Họ tên sinh viên"
                value={record.header.studentName}
                onChange={(v) => updateHeader({ studentName: v })}
                placeholder="Nguyễn Văn A"
              />
              <TextField
                label="Mã số sinh viên (MSSV)"
                value={record.header.studentId}
                onChange={(v) => updateHeader({ studentId: v })}
                placeholder="227720101xxx"
              />
              <TextField
                label="Điểm / Ghi chú giảng viên"
                value={record.header.score}
                onChange={(v) => updateHeader({ score: v })}
                placeholder="Để trống nếu giảng viên chấm sau"
              />
            </div>
          </SectionPanel>

          <SectionPanel
            title="1. Hành chính bệnh nhân"
            subtitle="Khi xuất file, bạn có thể chọn ẩn danh tên, địa chỉ chi tiết và mã hồ sơ"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <TextField
                label="Họ và tên bệnh nhân"
                value={record.admin.fullName}
                onChange={(v) => updateAdmin({ fullName: v })}
                placeholder="NGUYỄN VĂN A"
                className="sm:col-span-2 lg:col-span-1"
              />
              <TextField
                label="Năm sinh"
                value={record.admin.yearOfBirth}
                onChange={handleYearOfBirthChange}
                placeholder="1960"
              />
              <TextField
                label="Tuổi"
                value={record.admin.age}
                onChange={(v) => updateAdmin({ age: v })}
                placeholder="66"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Giới tính
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['Nam', 'Nữ'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateAdmin({ gender: g })}
                      className={`min-h-[40px] min-w-[3.25rem] flex-1 cursor-pointer rounded-xl border px-2 text-sm font-medium transition-colors ${
                        record.admin.gender === g
                          ? 'border-cyan-600 bg-cyan-50 text-cyan-800 dark:border-cyan-400 dark:bg-cyan-950/60 dark:text-cyan-200'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                  <input
                    type="text"
                    value={record.admin.gender}
                    onChange={(e) => updateAdmin({ gender: e.target.value })}
                    placeholder="Khác"
                    aria-label="Giới tính (nhập tùy chọn)"
                    className="min-h-[40px] min-w-[4.5rem] flex-1 rounded-xl border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              <TextField
                label="Dân tộc"
                value={record.admin.ethnicity}
                onChange={(v) => updateAdmin({ ethnicity: v })}
                placeholder="Kinh"
              />
              <TextField
                label="Nghề nghiệp"
                value={record.admin.occupation}
                onChange={(v) => updateAdmin({ occupation: v })}
                placeholder="VD: Hưu trí, buôn bán nhỏ"
              />
              <TextField
                label="Địa chỉ"
                value={record.admin.address}
                onChange={(v) => updateAdmin({ address: v })}
                placeholder="Quận ..., TP. ..."
                className="sm:col-span-2"
              />
              <TextField
                label="Người nhà liên hệ"
                value={record.admin.contactPerson}
                onChange={(v) => updateAdmin({ contactPerson: v })}
                placeholder="VD: Bà Nguyễn Thị B (vợ)"
              />
              <TextField
                label="Ngày giờ nhập viện"
                value={record.admin.admissionDateTime}
                onChange={(v) => updateAdmin({ admissionDateTime: v })}
                placeholder="VD: 08h00 ngày .../.../2026"
              />
              <TextField
                label="Ngày giờ làm bệnh án"
                value={record.admin.examDateTime}
                onChange={(v) => updateAdmin({ examDateTime: v })}
                placeholder="VD: 09h00 ngày .../.../2026"
              />
              <TextField
                label="Khoa / Phòng / Giường"
                value={record.admin.departmentBed}
                onChange={(v) => updateAdmin({ departmentBed: v })}
                placeholder="VD: Khoa Nội tổng quát - Phòng ... - Giường ..."
              />
              <TextField
                label="Mã hồ sơ / Số lưu trữ"
                value={record.admin.recordCode}
                onChange={(v) => updateAdmin({ recordCode: v })}
                placeholder="VD: HS-2026-xxx"
              />
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Thuận tay
                </label>
                <div className="flex gap-1.5">
                  {['Phải', 'Trái', 'Hai tay'].map((hand) => (
                    <button
                      key={hand}
                      type="button"
                      onClick={() => updateAdmin({ dominantHand: hand })}
                      className={`min-h-[40px] flex-1 cursor-pointer rounded-xl border px-2 text-xs font-medium transition-colors ${
                        record.admin.dominantHand === hand
                          ? 'border-cyan-600 bg-cyan-50 text-cyan-800 dark:border-cyan-400 dark:bg-cyan-950/60 dark:text-cyan-200'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {hand}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </SectionPanel>
        </div>
      ) : null}

      {currentStep === 1 ? (
        <div className="flex flex-col gap-4">
          <SectionPanel title="2. Lý do vào viện">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <TextField
                label="Lý do vào viện chính"
                value={record.chiefComplaint.reason}
                onChange={(v) => updateChief({ reason: v })}
                placeholder="VD: Yếu chân trái tăng dần"
                className="sm:col-span-2"
              />
              <TextField
                label="Ngày thứ mấy của bệnh / Giờ thứ"
                value={record.chiefComplaint.illnessDay}
                onChange={(v) => updateChief({ illnessDay: v })}
                placeholder="VD: Ngày thứ 2 của bệnh"
              />
            </div>
          </SectionPanel>

          <SectionPanel
            title="3. Bệnh sử"
            subtitle="Ghi rõ thời điểm khởi phát, tính chất triệu chứng theo trình tự thời gian và các triệu chứng âm tính có giá trị"
          >
            <SmartTextarea
              label="Diễn tiến trước nhập viện"
              value={record.history.onsetToAdmission}
              onChange={(v) => updateHistory({ onsetToAdmission: v })}
              rows={5}
              placeholder="Mô tả khởi phát, xử trí tuyến trước (nếu có), diễn tiến đến lúc nhập viện..."
            />
            <SmartTextarea
              label="Tình trạng lúc nhập viện"
              value={record.history.admissionStatus}
              onChange={(v) => updateHistory({ admissionStatus: v })}
              rows={4}
              snippets={QUICK_SNIPPETS.generalNote}
              placeholder="Tri giác, sinh hiệu, triệu chứng thực thể ghi nhận tại khoa Cấp cứu / lúc nhập khoa..."
            />
            <SmartTextarea
              label="Diễn tiến nằm viện (từ lúc nhập viện đến lúc khám)"
              value={record.history.hospitalProgression}
              onChange={(v) => updateHistory({ hospitalProgression: v })}
              rows={4}
              placeholder="Diễn tiến lâm sàng qua từng ngày, đáp ứng với thuốc đã sử dụng..."
            />
          </SectionPanel>
        </div>
      ) : null}

      {currentStep === 2 ? (
        <div className="flex flex-col gap-4">
          <SectionPanel title="4. Tiền căn">
            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                <div className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  Bệnh nền phổ biến (click để chèn mẫu chi tiết)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_COMORBIDITIES.map((item) => {
                    const targetText =
                      item.id === 'smoking_alcohol'
                        ? record.pastHistory.habits
                        : record.pastHistory.medical;
                    const isAdded = targetText
                      .toLocaleLowerCase('vi')
                      .includes(item.template.trim().toLocaleLowerCase('vi'));
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleInsertComorbidity(item)}
                        title={
                          item.id === 'smoking_alcohol'
                            ? 'Chèn mẫu chi tiết vào mục Thói quen sinh hoạt'
                            : 'Chèn mẫu chi tiết vào mục Tiền căn Nội khoa'
                        }
                        className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          isAdded
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'border-cyan-200 bg-white text-cyan-900 hover:border-cyan-400 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-200 dark:hover:border-cyan-500 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isAdded ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Plus className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                        )}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SmartTextarea
                label="4.1. Bản thân — Nội khoa"
                value={record.pastHistory.medical}
                onChange={(v) => updatePast({ medical: v })}
                rows={3}
                defaultNormalText={NORMAL_DEFAULTS['pastHistory.medical']}
                snippets={QUICK_SNIPPETS.pastHistory}
                placeholder="Tăng huyết áp, Đái tháo đường, bệnh tim mạch, hen/COPD, thuốc đang dùng..."
              />
              <SmartTextarea
                label="4.1. Bản thân — Ngoại khoa"
                value={record.pastHistory.surgical}
                onChange={(v) => updatePast({ surgical: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['pastHistory.surgical']}
                snippets={['Chưa ghi nhận tiền căn phẫu thuật hay chấn thương']}
                placeholder="Tiền sử phẫu thuật, chấn thương..."
              />
              <SmartTextarea
                label="4.1. Bản thân — Dị ứng (Quan trọng)"
                value={record.pastHistory.allergy}
                onChange={(v) => updatePast({ allergy: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['pastHistory.allergy']}
                snippets={['Chưa ghi nhận dị ứng thuốc hay thức ăn']}
                placeholder="Dị ứng thuốc, thức ăn, hóa chất, thời tiết..."
                helperText="Nếu để trống, hệ thống sẽ nhắc nhẹ trước khi xuất file bệnh án."
              />
              <SmartTextarea
                label="4.1. Bản thân — Thói quen sinh hoạt"
                value={record.pastHistory.habits}
                onChange={(v) => updatePast({ habits: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['pastHistory.habits']}
                snippets={[
                  'Không hút thuốc lá, không uống rượu bia',
                  'Không dùng thuốc Nam, thuốc Bắc không rõ nguồn gốc',
                ]}
                placeholder="Hút thuốc lá (gói-năm), rượu bia, vận động, chế độ ăn..."
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SmartTextarea
                  label="4.2. Gia đình"
                  value={record.pastHistory.family}
                  onChange={(v) => updatePast({ family: v })}
                  rows={2}
                  defaultNormalText={NORMAL_DEFAULTS['pastHistory.family']}
                  snippets={['Gia đình chưa ghi nhận bệnh lý di truyền hay bệnh mạn tính liên quan']}
                  placeholder="Bệnh lý tương tự hoặc bệnh tim mạch, ĐTĐ, ung thư trong gia đình..."
                />
                <SmartTextarea
                  label="4.3. Dịch tễ & Hoàn cảnh xã hội"
                  value={record.pastHistory.epidemiology}
                  onChange={(v) => updatePast({ epidemiology: v })}
                  rows={2}
                  defaultNormalText={NORMAL_DEFAULTS['pastHistory.epidemiology']}
                  snippets={['Chưa ghi nhận yếu tố dịch tễ bất thường']}
                  placeholder="Nơi cư trú, tiếp xúc nguồn lây, điều kiện chăm sóc..."
                />
              </div>
            </div>
          </SectionPanel>

          <SectionPanel
            title="5. Lược qua các hệ cơ quan"
            subtitle="Hỏi lại các triệu chứng cơ năng ở tất cả các hệ cơ quan tại thời điểm làm bệnh án"
          >
            <TextField
              label="Thời điểm lược qua các cơ quan"
              value={record.reviewOfSystems.dateLabel}
              onChange={(v) => updateRos({ dateLabel: v })}
              placeholder="VD: 09h00 ngày .../.../2026"
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SmartTextarea
                label="Toàn thân"
                value={record.reviewOfSystems.general}
                onChange={(v) => updateRos({ general: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['reviewOfSystems.general']}
                snippets={QUICK_SNIPPETS.reviewOfSystems}
              />
              <SmartTextarea
                label="Thần kinh"
                value={record.reviewOfSystems.neuro}
                onChange={(v) => updateRos({ neuro: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['reviewOfSystems.neuro']}
                snippets={QUICK_SNIPPETS.reviewOfSystems}
              />
              <SmartTextarea
                label="Tim mạch"
                value={record.reviewOfSystems.cardio}
                onChange={(v) => updateRos({ cardio: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['reviewOfSystems.cardio']}
                snippets={QUICK_SNIPPETS.reviewOfSystems}
              />
              <SmartTextarea
                label="Hô hấp"
                value={record.reviewOfSystems.respiratory}
                onChange={(v) => updateRos({ respiratory: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['reviewOfSystems.respiratory']}
                snippets={QUICK_SNIPPETS.reviewOfSystems}
              />
              <SmartTextarea
                label="Tiêu hóa"
                value={record.reviewOfSystems.gi}
                onChange={(v) => updateRos({ gi: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['reviewOfSystems.gi']}
                snippets={QUICK_SNIPPETS.reviewOfSystems}
              />
              <SmartTextarea
                label="Tiết niệu"
                value={record.reviewOfSystems.uro}
                onChange={(v) => updateRos({ uro: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['reviewOfSystems.uro']}
                snippets={QUICK_SNIPPETS.reviewOfSystems}
              />
              <SmartTextarea
                label="Cơ xương khớp"
                value={record.reviewOfSystems.musculoskeletal}
                onChange={(v) => updateRos({ musculoskeletal: v })}
                rows={2}
                defaultNormalText={NORMAL_DEFAULTS['reviewOfSystems.musculoskeletal']}
                snippets={QUICK_SNIPPETS.reviewOfSystems}
                className="md:col-span-2"
              />
            </div>
          </SectionPanel>
        </div>
      ) : null}

      {currentStep === 3 ? (
        <div className="flex flex-col gap-4">
          <SectionPanel
            title="6.1. Khám toàn trạng & Dấu hiệu sinh tồn"
            action={
              onOpenCalculators ? (
                <button
                  type="button"
                  onClick={onOpenCalculators}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                >
                  <Calculator className="h-4 w-4" />
                  <span>Bảng tính Thang điểm y khoa</span>
                </button>
              ) : null
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Ngày giờ khám lâm sàng"
                value={record.exam.examDateTime}
                onChange={(v) => updateExam({ examDateTime: v })}
                placeholder="VD: 09h00 ngày 25/11/2026"
              />
              <TextField
                label="Tri giác (VD: Tỉnh, GCS 15 điểm)"
                value={record.exam.vitals.consciousness}
                onChange={(v) => updateVitals({ consciousness: v })}
                placeholder="VD: Tỉnh, tiếp xúc tốt (GCS 15đ)"
              />
            </div>

            {/* Bảng sinh hiệu */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  Sinh hiệu & Nhân trắc
                </span>
                {bmiResult ? (
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${getBmiBadgeStyle(bmiResult.bmi)}`}
                  >
                    <span>BMI: {bmiResult.bmiText} kg/m²</span>
                    <span>•</span>
                    <span>{bmiResult.category} (IDI & WPRO)</span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Nhập Cân nặng & Chiều cao để tính BMI châu Á tự động
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <TextField
                  label="Mạch (lần/phút)"
                  value={record.exam.vitals.pulse}
                  onChange={(v) => updateVitals({ pulse: v })}
                  placeholder="80"
                />
                <TextField
                  label="HA tâm thu (mmHg)"
                  value={record.exam.vitals.bpSystolic}
                  onChange={(v) => updateVitals({ bpSystolic: v })}
                  placeholder="120"
                />
                <TextField
                  label="HA tâm trương (mmHg)"
                  value={record.exam.vitals.bpDiastolic}
                  onChange={(v) => updateVitals({ bpDiastolic: v })}
                  placeholder="70"
                />
                <TextField
                  label="Nhiệt độ (°C)"
                  value={record.exam.vitals.temperature}
                  onChange={(v) => updateVitals({ temperature: v })}
                  placeholder="37,0"
                />
                <TextField
                  label="Nhịp thở (lần/phút)"
                  value={record.exam.vitals.respRate}
                  onChange={(v) => updateVitals({ respRate: v })}
                  placeholder="18"
                />
                <TextField
                  label="SpO2 (%)"
                  value={record.exam.vitals.spo2}
                  onChange={(v) => updateVitals({ spo2: v })}
                  placeholder="98"
                />
                <TextField
                  label="Cân nặng (kg)"
                  value={record.exam.vitals.weight}
                  onChange={(v) => updateVitals({ weight: v })}
                  placeholder="68"
                />
                <TextField
                  label="Chiều cao (cm)"
                  value={record.exam.vitals.height}
                  onChange={(v) => updateVitals({ height: v })}
                  placeholder="169"
                />
              </div>
            </div>

            <SmartTextarea
              label="Mô tả khám toàn trạng"
              value={record.exam.generalNote}
              onChange={(v) => updateExam({ generalNote: v })}
              rows={3}
              defaultNormalText={NORMAL_DEFAULTS['exam.generalNote']}
              snippets={QUICK_SNIPPETS.generalNote}
              placeholder="Da niêm, phù, xuất huyết dưới da, hạch ngoại vi, chi ấm, CRT..."
            />
          </SectionPanel>

          <SectionPanel title="6.2. Khám các cơ quan">
            <SmartTextarea
              label="Đầu – Mặt – Cổ"
              value={record.exam.headNeck}
              onChange={(v) => updateExam({ headNeck: v })}
              rows={3}
              defaultNormalText={NORMAL_DEFAULTS['exam.headNeck']}
              snippets={QUICK_SNIPPETS.headNeck}
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SmartTextarea
                label="Ngực – Tim mạch"
                value={record.exam.chestHeart}
                onChange={(v) => updateExam({ chestHeart: v })}
                rows={3}
                defaultNormalText={NORMAL_DEFAULTS['exam.chestHeart']}
                snippets={QUICK_SNIPPETS.chestHeart}
              />
              <SmartTextarea
                label="Ngực – Hô hấp (Phổi)"
                value={record.exam.chestLung}
                onChange={(v) => updateExam({ chestLung: v })}
                rows={3}
                defaultNormalText={NORMAL_DEFAULTS['exam.chestLung']}
                snippets={QUICK_SNIPPETS.chestLung}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SmartTextarea
                label="Bụng – Tiêu hóa"
                value={record.exam.abdomen}
                onChange={(v) => updateExam({ abdomen: v })}
                rows={3}
                defaultNormalText={NORMAL_DEFAULTS['exam.abdomen']}
                snippets={QUICK_SNIPPETS.abdomen}
              />
              <SmartTextarea
                label="Thận – Tiết niệu"
                value={record.exam.kidneyUro}
                onChange={(v) => updateExam({ kidneyUro: v })}
                rows={3}
                defaultNormalText={NORMAL_DEFAULTS['exam.kidneyUro']}
                snippets={QUICK_SNIPPETS.kidneyUro}
              />
            </div>
            <SmartTextarea
              label="Thần kinh – Cơ xương khớp (12 đôi dây sọ, vận động, cảm giác, phản xạ, NIHSS/mRS...)"
              value={record.exam.neuroMsk}
              onChange={(v) => updateExam({ neuroMsk: v })}
              rows={5}
              defaultNormalText={NORMAL_DEFAULTS['exam.neuroMsk']}
              snippets={QUICK_SNIPPETS.neuroMsk}
              actionButton={
                onOpenCalculators ? (
                  <button
                    type="button"
                    onClick={onOpenCalculators}
                    className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    <span>Tính GCS / NIHSS / mRS</span>
                  </button>
                ) : null
              }
            />
            <SmartTextarea
              label="Khám chuyên khoa khác / Tứ chi – Mạch máu"
              value={record.exam.otherSpecialties}
              onChange={(v) => updateExam({ otherSpecialties: v })}
              rows={3}
              defaultNormalText={NORMAL_DEFAULTS['exam.otherSpecialties']}
              snippets={QUICK_SNIPPETS.otherSpecialties}
            />
          </SectionPanel>

          <SectionPanel
            title="Tick nhanh Nghiệm pháp & Dấu hiệu lâm sàng"
            subtitle="Chọn nhanh kết quả khám dấu hiệu thực thể — tự động tổng hợp vào Mục 6 khi xem trước A4 và xuất Word"
            action={
              <button
                type="button"
                onClick={handleResetClinicalSigns}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Đặt lại</span>
              </button>
            }
          >
            {/* Dấu Babinski 2 bên */}
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/50 p-3.5 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="mb-2.5 text-xs font-bold uppercase tracking-wide text-cyan-900 dark:text-cyan-200">
                Dấu Babinski (Khám riêng từng chân)
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {(
                  [
                    { key: 'babinskiLeft', sideLabel: 'Chân Trái' },
                    { key: 'babinskiRight', sideLabel: 'Chân Phải' },
                  ] as const
                ).map(({ key, sideLabel }) => (
                  <div
                    key={key}
                    className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/80"
                  >
                    <div className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Babinski — {sideLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {BABINSKI_OPTIONS.map((opt) => {
                        const isActive = currentClinicalSigns[key] === opt.value;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => updateClinicalSign(key, opt.value)}
                            className={`inline-flex min-h-[34px] cursor-pointer items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${getClinicalChoiceStyle(
                              opt.value,
                              isActive,
                            )}`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Các nghiệm pháp & dấu hiệu khác */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {CLINICAL_SIGN_CONFIGS.map((config) => {
                const options = config.bilateral ? BILATERAL_SIGN_OPTIONS : SINGLE_SIGN_OPTIONS;
                const currentValue = currentClinicalSigns[config.key];
                return (
                  <div
                    key={config.key}
                    className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-800/30"
                  >
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {config.label}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {options.map((opt) => {
                        const isActive = currentValue === opt.value;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => updateClinicalSign(config.key, opt.value)}
                            className={`inline-flex min-h-[32px] cursor-pointer items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${getClinicalChoiceStyle(
                              opt.value,
                              isActive,
                            )}`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionPanel>
        </div>
      ) : null}

      {currentStep === 4 ? (
        <div className="flex flex-col gap-4">
          {record.specialty === 'noi' ? (
            <SectionPanel
              title="Chuyên khoa Nội khoa"
              subtitle="Bệnh án Nội khoa sử dụng đầy đủ hệ thống Khám tổng quát & Cơ quan ở Bước 4"
              action={
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Stethoscope className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>Quay lại Khám lâm sàng</span>
                  </button>
                  {onOpenCalculators ? (
                    <button
                      type="button"
                      onClick={onOpenCalculators}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      <span>Thang điểm Nội khoa</span>
                    </button>
                  ) : null}
                </div>
              }
            >
              <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-4 text-sm text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-100">
                <p className="font-semibold">
                  Bạn đang chọn chuyên khoa Nội khoa.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-cyan-900/90 dark:text-cyan-200/90">
                  Các mục khám chuyên sâu Nội khoa (Tim mạch, Hô hấp, Thần kinh, Tiêu hóa, Thận...) được trình bày chuẩn mực trong Mục 6 ở Bước 4. Bạn có thể bổ sung thêm ghi chú đánh giá chuyên sâu Nội khoa hoặc chuyển tiếp sang Bước 6 để tạo Tóm tắt bệnh án tự động.
                </p>
              </div>
              <SmartTextarea
                label="Ghi chú đánh giá chuyên sâu Nội khoa / Khám cơ quan bổ sung (tùy chọn)"
                value={record.exam.otherSpecialties}
                onChange={(v) => updateExam({ otherSpecialties: v })}
                rows={4}
                snippets={QUICK_SNIPPETS.otherSpecialties}
                placeholder="VD: Phân tầng nguy cơ tim mạch, thang điểm NIHSS/mRS/CURB-65/NYHA, đánh giá bàn chân ĐTĐ..."
              />
            </SectionPanel>
          ) : null}

          {record.specialty === 'ngoai' ? (
            <SectionPanel
              title="Đặc thù Ngoại khoa & Hậu phẫu"
              subtitle="Hiển thị trong Mục 6 khi xuất bệnh án Ngoại khoa"
              action={<Scissors className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  label="Chẩn đoán trước mổ"
                  value={record.specialtyData.ngoai.preOpDiagnosis}
                  onChange={(v) => updateNgoai({ preOpDiagnosis: v })}
                  placeholder="VD: Viêm ruột thừa cấp"
                />
                <TextField
                  label="Hậu phẫu ngày thứ..."
                  value={record.specialtyData.ngoai.postOpDay}
                  onChange={(v) => updateNgoai({ postOpDay: v })}
                  placeholder="VD: Hậu phẫu ngày thứ 2"
                />
              </div>
              <SmartTextarea
                label="Tường trình phẫu thuật / Thủ thuật"
                value={record.specialtyData.ngoai.surgeryReport}
                onChange={(v) => updateNgoai({ surgeryReport: v })}
                rows={4}
                snippets={QUICK_SNIPPETS.ngoai}
                placeholder="Phương pháp vô cảm, đường mổ, thương tổn trong mổ, phương pháp xử trí..."
              />
              <SmartTextarea
                label="Diễn tiến hậu phẫu"
                value={record.specialtyData.ngoai.postOpProgress}
                onChange={(v) => updateNgoai({ postOpProgress: v })}
                rows={3}
                snippets={QUICK_SNIPPETS.ngoai}
                placeholder="Trung tiện, ăn uống, vận động, sốt, đau vết mổ sau phẫu thuật..."
              />
              <SmartTextarea
                label="Tình trạng vết mổ & Ống dẫn lưu"
                value={record.specialtyData.ngoai.woundAndDrain}
                onChange={(v) => updateNgoai({ woundAndDrain: v })}
                rows={3}
                snippets={QUICK_SNIPPETS.ngoai}
                placeholder="Vết mổ khô/thấm dịch, cắt chỉ, ống dẫn lưu ra dịch màu sắc và số lượng..."
              />
            </SectionPanel>
          ) : null}

          {record.specialty === 'san' ? (
            <SectionPanel
              title="Đặc thù Sản phụ khoa"
              subtitle="Bảng PARA, tính ngày dự sinh (Naegele) & khám sản phụ khoa"
              action={
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-100 px-3 py-1 text-xs font-bold text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200">
                  PARA: {record.specialtyData.san.para.term || '0'}-
                  {record.specialtyData.san.para.preterm || '0'}-
                  {record.specialtyData.san.para.abortion || '0'}-
                  {record.specialtyData.san.para.living || '0'}
                </span>
              }
            >
              {/* Bảng PARA 4 ô */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 dark:border-slate-700 dark:bg-slate-800/40">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  Tiền sử sản khoa — Bảng PARA
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <TextField
                    label="Đủ tháng (P)"
                    value={record.specialtyData.san.para.term}
                    onChange={(v) =>
                      updateSan({ para: { ...record.specialtyData.san.para, term: v } })
                    }
                    placeholder="0"
                  />
                  <TextField
                    label="Thiếu tháng (A)"
                    value={record.specialtyData.san.para.preterm}
                    onChange={(v) =>
                      updateSan({ para: { ...record.specialtyData.san.para, preterm: v } })
                    }
                    placeholder="0"
                  />
                  <TextField
                    label="Sẩy / Hút (R)"
                    value={record.specialtyData.san.para.abortion}
                    onChange={(v) =>
                      updateSan({ para: { ...record.specialtyData.san.para, abortion: v } })
                    }
                    placeholder="0"
                  />
                  <TextField
                    label="Con sống (A)"
                    value={record.specialtyData.san.para.living}
                    onChange={(v) =>
                      updateSan({ para: { ...record.specialtyData.san.para, living: v } })
                    }
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Kinh cuối + Tính ngày dự sinh tự động */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-700 dark:bg-slate-800/30">
                <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
                  <TextField
                    label="Ngày đầu kỳ kinh cuối (LMP)"
                    type="date"
                    value={record.specialtyData.san.lmp}
                    onChange={(v) => updateSan({ lmp: v })}
                  />
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={handleCalculateEdd}
                      className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
                    >
                      <CalendarClock className="h-4 w-4" />
                      <span>Tính Ngày dự sinh & Tuổi thai</span>
                    </button>
                  </div>
                  <TextField
                    label="Ngày dự sinh (EDD)"
                    value={record.specialtyData.san.edd}
                    onChange={(v) => updateSan({ edd: v })}
                    placeholder="DD/MM/YYYY"
                  />
                </div>
                {eddFeedback ? (
                  <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{eddFeedback}</p>
                ) : null}
                <div className="mt-3">
                  <TextField
                    label="Tuổi thai hiện tại"
                    value={record.specialtyData.san.gestationalAge}
                    onChange={(v) => updateSan({ gestationalAge: v })}
                    placeholder="VD: 38 tuần 2 ngày"
                  />
                </div>
              </div>

              <SmartTextarea
                label="Tiền sử sản phụ khoa"
                value={record.specialtyData.san.obgynHistory}
                onChange={(v) => updateSan({ obgynHistory: v })}
                rows={3}
                snippets={QUICK_SNIPPETS.san}
              />
              <SmartTextarea
                label="Khám thai (BCTC, vòng bụng, ngôi thai, tim thai, cơn gò)"
                value={record.specialtyData.san.fetalExam}
                onChange={(v) => updateSan({ fetalExam: v })}
                rows={3}
                snippets={QUICK_SNIPPETS.san}
              />
              <SmartTextarea
                label="Khám âm đạo / Cổ tử cung / Khung chậu"
                value={record.specialtyData.san.pelvicExam}
                onChange={(v) => updateSan({ pelvicExam: v })}
                rows={3}
                snippets={QUICK_SNIPPETS.san}
                actionButton={
                  onOpenCalculators ? (
                    <button
                      type="button"
                      onClick={onOpenCalculators}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      <span>Tính điểm Bishop</span>
                    </button>
                  ) : null
                }
              />
            </SectionPanel>
          ) : null}

          {record.specialty === 'nhi' ? (
            <SectionPanel
              title="Đặc thù Nhi khoa"
              subtitle="Tiền sử chu sinh, dinh dưỡng, tiêm chủng & phát triển tâm thần vận động"
              action={<Baby className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField
                  label="Cân nặng lúc sinh"
                  value={record.specialtyData.nhi.birthWeight}
                  onChange={(v) => updateNhi({ birthWeight: v })}
                  placeholder="VD: 3.200 gram (đủ tháng)"
                />
                {onOpenCalculators ? (
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={onOpenCalculators}
                      className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-cyan-300 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200"
                    >
                      <Calculator className="h-4 w-4" />
                      <span>Mở bảng tính Apgar (Nhi sơ sinh)</span>
                    </button>
                  </div>
                ) : null}
              </div>

              <SmartTextarea
                label="Tiền sử sản khoa – chu sinh"
                value={record.specialtyData.nhi.perinatalHistory}
                onChange={(v) => updateNhi({ perinatalHistory: v })}
                rows={3}
                snippets={QUICK_SNIPPETS.nhi}
              />
              <SmartTextarea
                label="Dinh dưỡng (Bú mẹ / Sữa công thức / Ăn dặm)"
                value={record.specialtyData.nhi.nutrition}
                onChange={(v) => updateNhi({ nutrition: v })}
                rows={3}
                snippets={QUICK_SNIPPETS.nhi}
              />
              <SmartTextarea
                label="Tiêm chủng (Chương trình TCMR & Dịch vụ)"
                value={record.specialtyData.nhi.immunization}
                onChange={(v) => updateNhi({ immunization: v })}
                rows={2}
                snippets={QUICK_SNIPPETS.nhi}
              />
              <SmartTextarea
                label="Phát triển tâm thần – vận động theo tuổi"
                value={record.specialtyData.nhi.psychomotor}
                onChange={(v) => updateNhi({ psychomotor: v })}
                rows={2}
                snippets={QUICK_SNIPPETS.nhi}
              />
              <SmartTextarea
                label="Đánh giá tăng trưởng nhi khoa (Cân nặng/tuổi, Chiều cao/tuổi, Z-score)"
                value={record.specialtyData.nhi.growthAssessment}
                onChange={(v) => updateNhi({ growthAssessment: v })}
                rows={2}
                snippets={QUICK_SNIPPETS.nhi}
              />
            </SectionPanel>
          ) : null}

          {isSubspecialty(record.specialty) ? (
            <SectionPanel
              title={`Chuyên khoa lẻ: ${SPECIALTY_LABELS[record.specialty]}`}
              subtitle="Khám tổng quát & cơ quan thực hiện ở Bước 4; biểu mẫu chuyên sâu được bật bên dưới"
              action={
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Stethoscope className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Quay lại Khám lâm sàng</span>
                </button>
              }
            >
              <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-4 text-sm text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-100">
                <p className="font-semibold">
                  Bạn đang chọn chuyên khoa lẻ {SPECIALTY_LABELS[record.specialty]}.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-cyan-900/90 dark:text-cyan-200/90">
                  Biểu mẫu khám chuyên sâu tương ứng đã được tự động bật ngay bên dưới. Bạn có thể bổ sung thêm hoặc bật kết hợp các chuyên khoa lẻ khác nếu người bệnh có bệnh lý phối hợp.
                </p>
              </div>
            </SectionPanel>
          ) : null}

          {/* Chuyên khoa lẻ (Mở rộng khám chuyên khoa sâu) */}
          <SectionPanel
            title="Chuyên khoa lẻ (Mở rộng khám chuyên khoa sâu)"
            subtitle="Bật chọn 1 hoặc nhiều chuyên khoa lẻ để mở biểu mẫu khám chi tiết kèm mẫu bình thường mặc định"
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200">
                <Layers className="h-3.5 w-3.5" />
                <span>Đã bật: {selectedSubspecialties.length}/{SUBSPECIALTIES_CATALOG.length}</span>
              </span>
            }
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SUBSPECIALTIES_CATALOG.map((sub) => {
                const isSelected = selectedSubspecialties.includes(sub.id);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleToggleSubspecialty(sub.id)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[54px] cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-50/80 text-cyan-950 shadow-2xs dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-100'
                        : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-cyan-300 hover:bg-sky-50/70 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold">{sub.name}</div>
                      <div className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {sub.description}
                      </div>
                    </div>
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                        isSelected
                          ? 'border-cyan-600 bg-cyan-600 text-white dark:border-cyan-400 dark:bg-cyan-500 dark:text-slate-950'
                          : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-900'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedSubspecialties.length > 0 ? (
              <div className="mt-2 flex flex-col gap-4">
                {SUBSPECIALTIES_CATALOG.filter((sub) => selectedSubspecialties.includes(sub.id)).map(
                  (sub) => {
                    const currentNotes = subspecialtyNotes[sub.id] ?? {};
                    return (
                      <div
                        key={sub.id}
                        className="rounded-2xl border border-cyan-200 bg-cyan-50/30 p-4 dark:border-cyan-900/60 dark:bg-slate-900/70"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-cyan-100 pb-2.5 dark:border-slate-800">
                          <div>
                            <h4 className="text-sm font-bold text-cyan-900 dark:text-cyan-200">
                              {sub.name}
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Các ô để trống sẽ tự dùng mẫu bình thường chuẩn khi xem trước A4 và xuất Word.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleSubspecialty(sub.id)}
                            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                          >
                            Thu gọn / Tắt mục này
                          </button>
                        </div>

                        <div className="flex flex-col gap-3.5">
                          {sub.fields.map((field) => (
                            <SmartTextarea
                              key={field.key}
                              label={field.label}
                              value={currentNotes[field.key] ?? ''}
                              onChange={(val) => updateSubspecialtyField(sub.id, field.key, val)}
                              rows={2}
                              defaultNormalText={field.normalDefault}
                              placeholder={field.placeholder}
                              snippets={field.snippets}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            ) : null}
          </SectionPanel>
        </div>
      ) : null}

      {currentStep === 5 ? (
        <div className="flex flex-col gap-4">
          <SectionPanel
            title="7. Tóm tắt bệnh án & Biện luận lâm sàng"
            subtitle="Bạn có thể bấm Tạo tóm tắt tự động từ dữ liệu đã nhập rồi chỉnh sửa lại cho mượt"
          >
            <SmartTextarea
              label="7. Tóm tắt bệnh án"
              value={record.summary}
              onChange={(v) => touchUpdate({ summary: v })}
              rows={6}
              placeholder="Bệnh nhân..., ... tuổi, nhập viện vì... Qua hỏi bệnh và thăm khám ghi nhận..."
              actionButton={
                <div className="flex flex-wrap items-center gap-2">
                  {previousSummaryForUndo !== null ? (
                    <button
                      type="button"
                      onClick={() => {
                        touchUpdate({ summary: previousSummaryForUndo });
                        setPreviousSummaryForUndo(null);
                      }}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Hoàn tác</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleGenerateSummary}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:from-cyan-700 hover:to-sky-700 dark:from-cyan-500 dark:to-sky-500 dark:text-slate-950"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Tạo tóm tắt tự động</span>
                  </button>
                </div>
              }
            />

            <SmartTextarea
              label="8. Đặt vấn đề"
              value={record.problemList}
              onChange={(v) => touchUpdate({ problemList: v })}
              rows={4}
              placeholder="Liệt kê các hội chứng, vấn đề lâm sàng nổi bật..."
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SmartTextarea
                label="9. Chẩn đoán sơ bộ"
                value={record.prelimDiagnosis}
                onChange={(v) => touchUpdate({ prelimDiagnosis: v })}
                rows={4}
                placeholder="Chẩn đoán định khu / mức độ / biến chứng / nguyên nhân / bệnh nền..."
              />
              <SmartTextarea
                label="10. Chẩn đoán phân biệt"
                value={record.diffDiagnosis}
                onChange={(v) => touchUpdate({ diffDiagnosis: v })}
                rows={4}
                placeholder="Các chẩn đoán phân biệt cần loại trừ..."
              />
            </div>

            <SmartTextarea
              label="11. Biện luận lâm sàng"
              value={record.clinicalReasoning}
              onChange={(v) => touchUpdate({ clinicalReasoning: v })}
              rows={7}
              placeholder="Biện luận từng bước: lý do nghĩ nhiều chẩn đoán sơ bộ, định khu giải phẫu, và yếu tố ủng hộ / không ủng hộ các chẩn đoán phân biệt..."
            />
          </SectionPanel>
        </div>
      ) : null}

      {currentStep === 6 ? (
        <div className="flex flex-col gap-4">
          <SectionPanel
            title="12. Đề nghị cận lâm sàng"
            subtitle="Tích chọn nhanh để vừa điền đề nghị ở Mục 12 vừa tự động tạo bảng/khung kết quả tương ứng ở Mục 13"
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200">
                <FlaskConical className="h-3.5 w-3.5" />
                <span>Đã chọn: {selectedProposedKeys.length} mục</span>
              </span>
            }
          >
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-cyan-900 dark:text-cyan-200">
                    Chọn nhanh CLS đồng bộ với Mục 13 Kết quả
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Bật chọn sẽ tự tạo bảng xét nghiệm hoặc khung CĐHA bên dưới; bỏ chọn sẽ tự dọn nếu khung còn trống.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                {PROPOSED_LAB_GROUPS.map(({ group, title }) => {
                  const groupItems = PROPOSED_LAB_CATALOG.filter((it) => it.group === group);
                  return (
                    <div key={group} className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {title}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {groupItems.map((item) => {
                          const isSelected = selectedProposedKeys.includes(item.key);
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => handleToggleProposedLab(item)}
                              aria-pressed={isSelected}
                              className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                isSelected
                                  ? 'border-cyan-600 bg-cyan-600 text-white shadow-2xs dark:border-cyan-400 dark:bg-cyan-500 dark:text-slate-950'
                                  : 'border-slate-300 bg-white text-slate-700 hover:border-cyan-400 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-cyan-500 dark:hover:bg-slate-800'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Plus className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                              )}
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <SmartTextarea
              label="12.1. Chẩn đoán hình ảnh đề nghị"
              value={record.proposedLabs.imaging}
              onChange={(v) =>
                touchUpdate({
                  proposedLabs: { ...record.proposedLabs, imaging: v },
                })
              }
              rows={3}
              placeholder="VD: CT Scan sọ não không cản quang, X-quang ngực thẳng..."
            />
            <SmartTextarea
              label="12.2. Xét nghiệm máu & nước tiểu thường quy / chuyên biệt"
              value={record.proposedLabs.bloodUrine}
              onChange={(v) =>
                touchUpdate({
                  proposedLabs: { ...record.proposedLabs, bloodUrine: v },
                })
              }
              rows={3}
              placeholder="VD: CTM, Sinh hóa máu (Glucose, HbA1c, AST, ALT, Ure, Creatinin, eGFR, Ion đồ, Bilan Lipid), Đông máu, TPTNT..."
            />
            <SmartTextarea
              label="12.3. Thăm dò chức năng & Cận lâm sàng khác"
              value={record.proposedLabs.functional}
              onChange={(v) =>
                touchUpdate({
                  proposedLabs: { ...record.proposedLabs, functional: v },
                })
              }
              rows={3}
              placeholder="VD: ECG 12 chuyển đạo, Siêu âm Doppler mạch cảnh, Siêu âm tim..."
            />
          </SectionPanel>

          <SectionPanel
            title="13. Kết quả cận lâm sàng"
            subtitle="Bảng xét nghiệm tự động căn lề (L)/(H) & Khu vực hình ảnh cận lâm sàng"
          >
            <LabResultsSection
              labResults={record.labResults}
              onChange={(nextLabs) => touchUpdate({ labResults: nextLabs })}
            />
          </SectionPanel>
        </div>
      ) : null}

      {currentStep === 7 ? (
        <div className="flex flex-col gap-4">
          <SectionPanel title="14. Chẩn đoán xác định">
            <SmartTextarea
              label="Bệnh chính (Chẩn đoán xác định)"
              value={record.finalDiagnosis.primary}
              onChange={(v) =>
                touchUpdate({
                  finalDiagnosis: { ...record.finalDiagnosis, primary: v },
                })
              }
              rows={3}
              placeholder="Chẩn đoán xác định sau khi đã tổng hợp lâm sàng và cận lâm sàng..."
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SmartTextarea
                label="Bệnh kèm theo"
                value={record.finalDiagnosis.secondary}
                onChange={(v) =>
                  touchUpdate({
                    finalDiagnosis: { ...record.finalDiagnosis, secondary: v },
                  })
                }
                rows={2}
                className="sm:col-span-2"
                placeholder="Các bệnh nền / biến chứng đi kèm..."
              />
              <TextField
                label="Mã ICD-10 / ICD-11 (Tóm tắt)"
                value={record.finalDiagnosis.icdCode}
                onChange={(v) =>
                  touchUpdate({
                    finalDiagnosis: { ...record.finalDiagnosis, icdCode: v },
                  })
                }
                placeholder="VD: I63.5 | Kèm: E11.4, I10"
                helperText="Tự đồng bộ khi gắn mã ICD-10 bên dưới (vẫn có thể sửa tay)."
              />
            </div>

            {/* Tích hợp tra cứu & gợi ý ICD-10 QĐ 4469/QĐ-BYT */}
            <div className="rounded-2xl border border-cyan-200 bg-sky-50/50 p-4 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Mã bệnh ICD-10 (QĐ 4469/QĐ-BYT)
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Gợi ý tự động theo chẩn đoán hoặc tra cứu toàn bộ danh mục 12.218 mã ICD-10 tiếng Việt.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {icdLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-600" />
                      <span>Đang tải danh mục ICD-10...</span>
                    </>
                  ) : icdLoaded ? (
                    <span>Sẵn sàng {icdCatalog.length.toLocaleString('vi-VN')} mã ICD-10</span>
                  ) : (
                    <span>Chưa tải danh mục</span>
                  )}
                </span>
              </div>

              {/* Hàng chip gợi ý tự động */}
              <div className="mb-4">
                <div className="mb-1.5 text-xs font-semibold text-cyan-900 dark:text-cyan-200">
                  Gợi ý ICD-10 tự động theo chẩn đoán (QĐ 4469/QĐ-BYT):
                </div>
                {suggestedIcdEntries.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nhập Bệnh chính hoặc Bệnh kèm theo ở trên để nhận gợi ý mã ICD-10 tự động.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedIcdEntries.map((entry) => {
                      const alreadyAdded = icdItems.some((it) => it.code === entry.code);
                      return (
                        <button
                          key={entry.code}
                          type="button"
                          onClick={() => handleAddIcdEntry(entry)}
                          className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-left text-xs transition-colors ${
                            alreadyAdded
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                              : 'border-cyan-300 bg-white text-slate-800 hover:border-cyan-500 hover:bg-cyan-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-cyan-500 dark:hover:bg-slate-800'
                          }`}
                          title={`Bấm để gắn mã ${entry.code} — ${entry.name}`}
                        >
                          {alreadyAdded ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Plus className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                          )}
                          <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                            {entry.code}
                          </span>
                          <span className="line-clamp-1">{entry.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ô tra cứu nhanh ICD-10 */}
              <div className="mb-4">
                <label
                  htmlFor="icd10-search-input"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Tra cứu nhanh 12.218 mã ICD-10 (hỗ trợ có dấu & không dấu)
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="icd10-search-input"
                    type="text"
                    value={icdQuery}
                    onFocus={ensureIcdCatalogLoaded}
                    onChange={(e) => setIcdQuery(e.target.value)}
                    placeholder="Nhập mã (VD: I63.5, E11) hoặc tên bệnh (VD: nhoi mau nao, tang huyet ap)..."
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white pr-20 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  {icdQuery.trim() ? (
                    <button
                      type="button"
                      onClick={() => setIcdQuery('')}
                      className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      Xóa
                    </button>
                  ) : null}
                </div>

                {icdQuery.trim() ? (
                  <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                    {icdSearchResults.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-500 dark:text-slate-400">
                        {icdLoading
                          ? 'Đang tải danh mục ICD-10...'
                          : 'Không tìm thấy mã ICD-10 phù hợp.'}
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {icdSearchResults.map((entry) => {
                          const existingItem = icdItems.find((it) => it.code === entry.code);
                          return (
                            <li
                              key={entry.code}
                              className="flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded bg-cyan-100 px-1.5 py-0.5 font-mono text-xs font-bold text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200">
                                    {entry.code}
                                  </span>
                                  {existingItem ? (
                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                                      Đã gắn ({existingItem.role === 'primary' ? 'Bệnh chính' : 'Bệnh kèm'})
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">
                                  {entry.name}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAddIcdEntry(entry, 'primary')}
                                  className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200 dark:hover:bg-cyan-900/70"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  <span>Bệnh chính</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAddIcdEntry(entry, 'secondary')}
                                  className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  <span>Bệnh kèm</span>
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Danh sách thẻ mã ICD-10 đã gắn */}
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Danh sách mã ICD-10 đã gắn ({icdItems.length})
                </div>
                {icdItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                    Chưa gắn mã ICD-10 nào. Bấm chọn từ gợi ý hoặc ô tra cứu ở trên.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {icdItems.map((item) => (
                      <div
                        key={item.code}
                        className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              item.role === 'primary'
                                ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {item.role === 'primary' ? 'Bệnh chính' : 'Bệnh kèm'}
                          </span>
                          <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                            {item.code}
                          </span>
                          <span className="text-xs text-slate-800 dark:text-slate-100">
                            {item.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => handleToggleIcdRole(item.code)}
                            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            title="Chuyển vai trò Bệnh chính / Bệnh kèm"
                          >
                            <ArrowLeftRight className="h-3 w-3 text-cyan-600 dark:text-cyan-400" />
                            <span>
                              {item.role === 'primary' ? 'Chuyển Bệnh kèm' : 'Đặt Bệnh chính'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveIcdItem(item.code)}
                            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-900/60"
                            aria-label={`Xóa mã ${item.code}`}
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </SectionPanel>

          <SectionPanel title="15. Điều trị">
            <SmartTextarea
              label="15.1. Nguyên tắc điều trị"
              value={record.treatment.principles}
              onChange={(v) =>
                touchUpdate({
                  treatment: { ...record.treatment, principles: v },
                })
              }
              rows={3}
              snippets={QUICK_SNIPPETS.treatment}
            />
            <SmartTextarea
              label="15.2. Điều trị cụ thể (Thuốc, liều lượng, đường dùng)"
              value={record.treatment.specificDrugs}
              onChange={(v) =>
                touchUpdate({
                  treatment: { ...record.treatment, specificDrugs: v },
                })
              }
              rows={5}
              placeholder="Ghi rõ tên hoạt chất/biệt dược, hàm lượng, liều dùng, số lần/ngày, thời điểm uống..."
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SmartTextarea
                label="15.3. Chăm sóc & Dinh dưỡng"
                value={record.treatment.careNutrition}
                onChange={(v) =>
                  touchUpdate({
                    treatment: { ...record.treatment, careNutrition: v },
                  })
                }
                rows={3}
              />
              <SmartTextarea
                label="15.4. Phục hồi chức năng & Theo dõi"
                value={record.treatment.rehab}
                onChange={(v) =>
                  touchUpdate({
                    treatment: { ...record.treatment, rehab: v },
                  })
                }
                rows={3}
              />
            </div>
          </SectionPanel>

          <SectionPanel title="16. Tiên lượng & 17. Dự phòng">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SmartTextarea
                label="16.1. Tiên lượng gần"
                value={record.prognosis.near}
                onChange={(v) =>
                  touchUpdate({
                    prognosis: { ...record.prognosis, near: v },
                  })
                }
                rows={3}
                snippets={['Tiên lượng gần: khá / dè dặt, cần theo dõi sát dấu hiệu sinh tồn']}
              />
              <SmartTextarea
                label="16.2. Tiên lượng xa"
                value={record.prognosis.far}
                onChange={(v) =>
                  touchUpdate({
                    prognosis: { ...record.prognosis, far: v },
                  })
                }
                rows={3}
                snippets={['Tiên lượng xa: phụ thuộc mức độ tuân thủ điều trị và kiểm soát yếu tố nguy cơ']}
              />
            </div>
            <SmartTextarea
              label="17. Dự phòng & Giáo dục sức khỏe"
              value={record.prevention}
              onChange={(v) => touchUpdate({ prevention: v })}
              rows={4}
              snippets={QUICK_SNIPPETS.prevention}
              placeholder="Hướng dẫn tuân thủ thuốc, chế độ ăn, tái khám, dấu hiệu cảnh báo cần tái nhập viện ngay..."
            />
          </SectionPanel>
        </div>
      ) : null}

      {/* Thanh điều hướng Bước trước / Bước tiếp theo */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          disabled={currentStep === 0}
          onClick={() => goToStep(currentStep - 1)}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Bước trước</span>
        </button>

        <div className="hidden items-center gap-1 text-xs font-medium text-slate-500 sm:flex dark:text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
          <span>Mục {currentStep + 1} / {STEPS.length}</span>
        </div>

        <button
          type="button"
          disabled={currentStep === STEPS.length - 1}
          onClick={() => goToStep(currentStep + 1)}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
        >
          <span>Bước tiếp theo</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
