/**
 * Chuyên khoa bệnh án hỗ trợ theo chuẩn ĐH KHSK.
 */
export type Specialty = 'noi' | 'ngoai' | 'san' | 'nhi';

/**
 * Căn lề giá trị cận lâm sàng theo khoảng tham chiếu:
 * - `'left'`: thấp hơn ngưỡng bình thường (L)
 * - `'center'`: trong giới hạn bình thường
 * - `'right'`: cao hơn ngưỡng bình thường (H)
 */
export type LabAlignment = 'left' | 'center' | 'right';

export interface LabRow {
  id: string;
  name: string;
  value: string;
  unit: string;
  reference: string;
  note?: string;
}

export interface LabTable {
  id: string;
  title: string;
  subtitle?: string;
  rows: LabRow[];
}

export interface ImagingItem {
  id: string;
  modality: string;
  title: string;
  date?: string;
  resultText: string;
  imageId?: string;
  caption?: string;
  pendingImage?: boolean;
}

export interface RecordHeader {
  school: string;
  className: string;
  moduleName: string;
  groupName: string;
  studentName: string;
  studentId: string;
  score: string;
}

export interface AdminInfo {
  fullName: string;
  yearOfBirth: string;
  age: string;
  gender: string;
  ethnicity: string;
  occupation: string;
  address: string;
  contactPerson: string;
  admissionDateTime: string;
  examDateTime: string;
  departmentBed: string;
  recordCode: string;
  dominantHand: string;
}

export interface ChiefComplaint {
  reason: string;
  illnessDay: string;
}

export interface IllnessHistory {
  onsetToAdmission: string;
  admissionStatus: string;
  hospitalProgression: string;
}

export interface PastHistory {
  medical: string;
  surgical: string;
  allergy: string;
  habits: string;
  family: string;
  epidemiology: string;
}

export interface ReviewOfSystems {
  dateLabel: string;
  general: string;
  neuro: string;
  cardio: string;
  respiratory: string;
  gi: string;
  uro: string;
  musculoskeletal: string;
}

export interface VitalSigns {
  consciousness: string;
  pulse: string;
  bpSystolic: string;
  bpDiastolic: string;
  temperature: string;
  respRate: string;
  spo2: string;
  weight: string;
  height: string;
}

export interface PhysicalExam {
  examDateTime: string;
  generalNote: string;
  vitals: VitalSigns;
  headNeck: string;
  chestHeart: string;
  chestLung: string;
  abdomen: string;
  kidneyUro: string;
  neuroMsk: string;
  otherSpecialties: string;
}

export interface NgoaiSpecialtyData {
  preOpDiagnosis: string;
  surgeryReport: string;
  postOpDay: string;
  postOpProgress: string;
  woundAndDrain: string;
}

export interface ParaScore {
  term: string;
  preterm: string;
  abortion: string;
  living: string;
}

export interface SanSpecialtyData {
  para: ParaScore;
  lmp: string;
  gestationalAge: string;
  edd: string;
  obgynHistory: string;
  fetalExam: string;
  pelvicExam: string;
}

export interface NhiSpecialtyData {
  perinatalHistory: string;
  birthWeight: string;
  nutrition: string;
  immunization: string;
  psychomotor: string;
  growthAssessment: string;
}

export interface SpecialtyData {
  ngoai: NgoaiSpecialtyData;
  san: SanSpecialtyData;
  nhi: NhiSpecialtyData;
}

export interface ProposedLabs {
  imaging: string;
  bloodUrine: string;
  functional: string;
}

export interface LabResults {
  tables: LabTable[];
  imagingItems: ImagingItem[];
  summaryNote: string;
}

export interface FinalDiagnosis {
  primary: string;
  secondary: string;
  icdCode: string;
}

export interface TreatmentPlan {
  principles: string;
  specificDrugs: string;
  careNutrition: string;
  rehab: string;
}

export interface Prognosis {
  near: string;
  far: string;
}

/**
 * Cấu trúc bệnh án 17 mục chuẩn ĐH KHSK.
 */
export interface MedicalRecord {
  id: string;
  specialty: Specialty;
  createdAt: string;
  updatedAt: string;
  title: string;
  header: RecordHeader;
  admin: AdminInfo;
  chiefComplaint: ChiefComplaint;
  history: IllnessHistory;
  pastHistory: PastHistory;
  reviewOfSystems: ReviewOfSystems;
  exam: PhysicalExam;
  specialtyData: SpecialtyData;
  summary: string;
  problemList: string;
  prelimDiagnosis: string;
  diffDiagnosis: string;
  clinicalReasoning: string;
  proposedLabs: ProposedLabs;
  labResults: LabResults;
  finalDiagnosis: FinalDiagnosis;
  treatment: TreatmentPlan;
  prognosis: Prognosis;
  prevention: string;
}

export interface ExportOptions {
  anonymize: boolean;
  emptyLabBehavior: 'keep-blank' | 'skip-empty';
  includeImages: boolean;
}

export interface AppSettings {
  googleClientId: string;
  defaultStudent: MedicalRecord['header'];
  darkMode: boolean;
}
