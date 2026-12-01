import type {
  BabinskiResult,
  ClinicalSignChoice,
  ClinicalSignsState,
  ExportOptions,
  LabAlignment,
  MedicalRecord,
} from '../types/record';
import {
  NORMAL_DEFAULTS,
  SPECIALTY_LABELS,
  SUBSPECIALTIES_CATALOG,
} from '../data/medicalData';

/**
 * Trả về giá trị người dùng đã nhập hoặc văn bản mặc định bình thường tương ứng khi ô được để trống.
 */
export function resolveNormalText(fieldKey: string, value: string): string {
  if (value.trim() !== '') {
    return value;
  }
  return NORMAL_DEFAULTS[fieldKey] ?? '';
}

const BABINSKI_LABELS: Record<Exclude<BabinskiResult, ''>, string> = {
  flexor: 'Gập lòng âm tính (-)',
  extensor: 'Ngón cái duỗi lưng dương tính (+)',
  mute: 'Không phản ứng (câm)',
};

const CLINICAL_SIGN_CHOICE_LABELS: Record<Exclude<ClinicalSignChoice, ''>, string> = {
  neg: 'Âm tính (-)',
  pos: 'Dương tính (+)',
  pos_left: 'Dương tính bên Trái (+)',
  pos_right: 'Dương tính bên Phải (+)',
  pos_both: 'Dương tính hai bên (+)',
};

const CLINICAL_SIGN_FIELD_LABELS: ReadonlyArray<{
  key: Exclude<keyof ClinicalSignsState, 'babinskiLeft' | 'babinskiRight'>;
  label: string;
}> = [
  { key: 'murphy', label: 'Nghiệm pháp Murphy' },
  { key: 'mcburney', label: 'Điểm McBurney' },
  { key: 'blumberg', label: 'Phản ứng dội (Blumberg)' },
  { key: 'abdominalGuarding', label: 'Đề kháng thành bụng' },
  { key: 'kidneyTouch', label: 'Chạm thận' },
  { key: 'tinel', label: 'Dấu Tinel' },
  { key: 'phalen', label: 'Nghiệm pháp Phalen' },
  { key: 'meningealSigns', label: 'Dấu màng não (Kernig/Brudzinski)' },
  { key: 'lasegue', label: 'Nghiệm pháp Lasègue' },
  { key: 'hoffmann', label: 'Dấu Hoffmann' },
  { key: 'harzer', label: 'Dấu Harzer' },
  { key: 'thrill', label: 'Rung miêu' },
  { key: 'pittingEdema', label: 'Phù ấn lõm' },
];

/**
 * Xuất danh sách các nghiệm pháp / dấu hiệu lâm sàng đã được đánh dấu, phân biệt rõ Babinski Trái/Phải.
 */
export function formatClinicalSignsSummary(signs?: ClinicalSignsState): string[] {
  if (!signs) {
    return [];
  }

  const lines: string[] = [];

  if (signs.babinskiLeft) {
    lines.push(`Babinski Trái: ${BABINSKI_LABELS[signs.babinskiLeft]}`);
  }
  if (signs.babinskiRight) {
    lines.push(`Babinski Phải: ${BABINSKI_LABELS[signs.babinskiRight]}`);
  }

  for (const item of CLINICAL_SIGN_FIELD_LABELS) {
    const choice = signs[item.key];
    if (choice) {
      lines.push(`${item.label}: ${CLINICAL_SIGN_CHOICE_LABELS[choice]}`);
    }
  }

  return lines;
}

/**
 * Tổng hợp các phần khám chuyên khoa lẻ đã chọn (ô để trống tự lấy giá trị bình thường mặc định).
 */
export function formatSubspecialtySections(
  record: MedicalRecord,
): Array<{ id: string; title: string; items: Array<{ label: string; text: string }> }> {
  const selected = record.exam.selectedSubspecialties ?? [];
  if (selected.length === 0) {
    return [];
  }

  const notes = record.exam.subspecialtyNotes ?? {};
  const sections: Array<{
    id: string;
    title: string;
    items: Array<{ label: string; text: string }>;
  }> = [];

  for (const subId of selected) {
    const def = SUBSPECIALTIES_CATALOG.find((item) => item.id === subId);
    if (!def) {
      continue;
    }

    const subNotes = notes[def.id] ?? {};
    const items = def.fields.map((field) => {
      const raw = subNotes[field.key] ?? '';
      return {
        label: field.label,
        text: raw.trim() !== '' ? raw.trim() : field.normalDefault,
      };
    });

    sections.push({
      id: def.id,
      title: def.name,
      items,
    });
  }

  return sections;
}

function parseLocaleNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned || !/^[+-]?\d+(?:\.\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/**
 * Tính BMI và phân loại thể trạng theo chuẩn IDI & WPRO cho người châu Á.
 */
export function calculateBmiAsia(
  weightKg: string,
  heightCm: string,
): { bmi: number; bmiText: string; category: string } | null {
  const weight = parseLocaleNumber(weightKg);
  const height = parseLocaleNumber(heightCm);

  if (weight === null || height === null || weight <= 0 || height <= 0) {
    return null;
  }

  const heightMeters = height / 100;
  const bmi = weight / (heightMeters * heightMeters);
  if (!Number.isFinite(bmi) || bmi <= 0) {
    return null;
  }

  let category = 'Béo phì độ II';
  if (bmi < 18.5) {
    category = 'Thiếu cân / Gầy';
  } else if (bmi < 23.0) {
    category = 'Bình thường';
  } else if (bmi < 25.0) {
    category = 'Tiền béo phì / Thừa cân';
  } else if (bmi < 30.0) {
    category = 'Béo phì độ I';
  }

  return {
    bmi,
    bmiText: bmi.toFixed(1).replace('.', ','),
    category,
  };
}

function extractSingleLabNumber(valueStr: string): number | null {
  const trimmed = valueStr.trim();
  if (!trimmed) {
    return null;
  }

  // Không đánh giá nếu có dấu ngăn nhiều giá trị (ví dụ "3,69 / 55,4")
  if (trimmed.includes('/')) {
    return null;
  }

  // Bỏ các ký hiệu cờ hoặc xấp xỉ thường gặp ở kết quả
  const stripped = trimmed
    .replace(/\(\s*[LHlh]\s*\)/g, '')
    .replace(/[↑↓~≈]/g, '')
    .trim();

  // Nếu bắt đầu bằng dấu so sánh định tính (< 0.5) thì không tự gắn cờ L/H
  if (/^[<>≤≥]/.test(stripped)) {
    return null;
  }

  const numberMatches = stripped.match(/[+-]?\d+(?:[.,]\d+)?/g);
  if (!numberMatches || numberMatches.length !== 1) {
    return null;
  }

  return parseLocaleNumber(numberMatches[0]);
}

/**
 * Đánh giá kết quả xét nghiệm so với khoảng tham chiếu và trả về hướng căn lề + cờ (L/H).
 */
export function evaluateLabValue(
  valueStr: string,
  referenceStr: string,
): { alignment: LabAlignment; flag: 'L' | 'H' | '' } {
  const val = extractSingleLabNumber(valueStr);
  const refRaw = referenceStr.trim();

  if (val === null || !refRaw) {
    return { alignment: 'center', flag: '' };
  }

  // Chuẩn hóa dấu thập phân, dấu gạch ngang và toán tử so sánh
  const ref = refRaw
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[–—−]/g, '-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=');

  // 1. Kiểm tra dạng khoảng "min - max" không đứng ngay sau toán tử <, <=, >, >=
  const rangeRegex = /(^|[^<>=\d.])([+-]?\d+(?:\.\d+)?)\s*(?:-|đến|to)\s*([+-]?\d+(?:\.\d+)?)/i;
  const rangeMatch = ref.match(rangeRegex);
  if (rangeMatch) {
    const low = Number(rangeMatch[2]);
    const high = Number(rangeMatch[3]);
    if (Number.isFinite(low) && Number.isFinite(high) && low <= high) {
      if (val < low) {
        return { alignment: 'left', flag: 'L' };
      }
      if (val > high) {
        return { alignment: 'right', flag: 'H' };
      }
      return { alignment: 'center', flag: '' };
    }
  }

  // 2. Kiểm tra cận trên: "<= X" hoặc "< X" (hỗ trợ cả "< 1.4-1.8" lấy cận trên)
  const upperMatch = ref.match(/(<=|<)\s*([+-]?\d+(?:\.\d+)?)(?:\s*-\s*([+-]?\d+(?:\.\d+)?))?/);
  if (upperMatch) {
    const op = upperMatch[1];
    const bound = Number(upperMatch[3] ?? upperMatch[2]);
    if (Number.isFinite(bound)) {
      const isHigh = op === '<' ? val >= bound : val > bound;
      return isHigh
        ? { alignment: 'right', flag: 'H' }
        : { alignment: 'center', flag: '' };
    }
  }

  // 3. Kiểm tra cận dưới: ">= X" hoặc "> X"
  const lowerMatch = ref.match(/(>=|>)\s*([+-]?\d+(?:\.\d+)?)/);
  if (lowerMatch) {
    const op = lowerMatch[1];
    const bound = Number(lowerMatch[2]);
    if (Number.isFinite(bound)) {
      const isLow = op === '>' ? val <= bound : val < bound;
      return isLow
        ? { alignment: 'left', flag: 'L' }
        : { alignment: 'center', flag: '' };
    }
  }

  return { alignment: 'center', flag: '' };
}

function firstNonEmptySentence(text: string, maxLen = 260): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return '';
  }
  if (cleaned.length <= maxLen) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxLen).trim()}...`;
}

/**
 * Tự động ghép Tóm tắt bệnh án chuẩn ĐH KHSK từ các mục đã nhập.
 */
export function generateAutoSummary(record: MedicalRecord): string {
  const genderText = record.admin.gender.trim()
    ? record.admin.gender.trim().toLowerCase()
    : '...';

  let ageText = record.admin.age.trim();
  if (!ageText && /^\d{4}$/.test(record.admin.yearOfBirth.trim())) {
    const computedAge = new Date().getFullYear() - Number(record.admin.yearOfBirth.trim());
    if (computedAge >= 0 && computedAge <= 130) {
      ageText = String(computedAge);
    }
  }

  const agePart = ageText ? `${ageText} tuổi` : '... tuổi';
  const reasonPart = record.chiefComplaint.reason.trim() || '...';
  const dayPart = record.chiefComplaint.illnessDay.trim()
    ? ` (${record.chiefComplaint.illnessDay.trim()})`
    : '';
  const handPart =
    (record.specialty === 'noi' || record.specialty === 'neuro') && record.admin.dominantHand.trim()
      ? `, thuận tay ${record.admin.dominantHand.trim().toLowerCase()}`
      : '';

  const intro = `Bệnh nhân ${genderText}, ${agePart}${handPart}, vào viện vì ${reasonPart}${dayPart}. Qua hỏi bệnh và thăm khám lâm sàng, ghi nhận:`;

  // TCCN
  const tccnParts: string[] = [];
  if (record.history.onsetToAdmission.trim()) {
    tccnParts.push(firstNonEmptySentence(record.history.onsetToAdmission, 320));
  }
  const rosItems = [
    resolveNormalText('reviewOfSystems.general', record.reviewOfSystems.general),
    resolveNormalText('reviewOfSystems.neuro', record.reviewOfSystems.neuro),
    resolveNormalText('reviewOfSystems.cardio', record.reviewOfSystems.cardio),
    resolveNormalText('reviewOfSystems.respiratory', record.reviewOfSystems.respiratory),
    resolveNormalText('reviewOfSystems.gi', record.reviewOfSystems.gi),
    resolveNormalText('reviewOfSystems.uro', record.reviewOfSystems.uro),
    resolveNormalText('reviewOfSystems.musculoskeletal', record.reviewOfSystems.musculoskeletal),
  ]
    .map((item) => item.trim())
    .filter(Boolean);
  if (rosItems.length > 0 && tccnParts.length === 0) {
    tccnParts.push(rosItems.slice(0, 4).join('; '));
  } else if (rosItems.length > 0) {
    tccnParts.push(`Lược qua cơ quan: ${rosItems.slice(0, 3).join('; ')}`);
  }

  // TCTT
  const vitals = record.exam.vitals;
  const vitalTokens: string[] = [];
  if (vitals.consciousness.trim()) vitalTokens.push(vitals.consciousness.trim());
  if (vitals.pulse.trim()) vitalTokens.push(`M ${vitals.pulse.trim()} l/p`);
  if (vitals.bpSystolic.trim() && vitals.bpDiastolic.trim()) {
    vitalTokens.push(`HA ${vitals.bpSystolic.trim()}/${vitals.bpDiastolic.trim()} mmHg`);
  }
  if (vitals.temperature.trim()) vitalTokens.push(`T ${vitals.temperature.trim()}°C`);
  if (vitals.respRate.trim()) vitalTokens.push(`NT ${vitals.respRate.trim()} l/p`);
  if (vitals.spo2.trim()) vitalTokens.push(`SpO2 ${vitals.spo2.trim()}%`);

  const bmi = calculateBmiAsia(vitals.weight, vitals.height);
  if (bmi) {
    vitalTokens.push(`BMI ${bmi.bmiText} kg/m² (${bmi.category})`);
  }

  const examFindings = [
    resolveNormalText('exam.generalNote', record.exam.generalNote),
    resolveNormalText('exam.headNeck', record.exam.headNeck),
    resolveNormalText('exam.chestHeart', record.exam.chestHeart),
    resolveNormalText('exam.chestLung', record.exam.chestLung),
    resolveNormalText('exam.abdomen', record.exam.abdomen),
    resolveNormalText('exam.kidneyUro', record.exam.kidneyUro),
    resolveNormalText('exam.neuroMsk', record.exam.neuroMsk),
    resolveNormalText('exam.otherSpecialties', record.exam.otherSpecialties),
  ]
    .map((item) => firstNonEmptySentence(item, 180))
    .filter(Boolean);

  const clinicalSignLines = formatClinicalSignsSummary(record.exam.clinicalSigns);

  const tcttParts: string[] = [];
  if (vitalTokens.length > 0) {
    tcttParts.push(`Sinh hiệu & tổng trạng: ${vitalTokens.join(', ')}.`);
  }
  if (examFindings.length > 0) {
    tcttParts.push(examFindings.join(' '));
  }
  if (clinicalSignLines.length > 0) {
    tcttParts.push(`Nghiệm pháp ghi nhận: ${clinicalSignLines.join('; ')}.`);
  }

  // Tiền căn
  const pastMedical = resolveNormalText('pastHistory.medical', record.pastHistory.medical).trim();
  const pastSurgical = resolveNormalText('pastHistory.surgical', record.pastHistory.surgical).trim();
  const pastAllergy = resolveNormalText('pastHistory.allergy', record.pastHistory.allergy).trim();
  const pastHabits = resolveNormalText('pastHistory.habits', record.pastHistory.habits).trim();
  const pastFamily = resolveNormalText('pastHistory.family', record.pastHistory.family).trim();

  const historyParts = [
    pastMedical ? `Nội khoa: ${firstNonEmptySentence(pastMedical, 180)}` : '',
    pastSurgical ? `Ngoại khoa: ${firstNonEmptySentence(pastSurgical, 120)}` : '',
    pastAllergy ? `Dị ứng: ${firstNonEmptySentence(pastAllergy, 100)}` : '',
    pastHabits ? `Thói quen: ${firstNonEmptySentence(pastHabits, 120)}` : '',
    pastFamily ? `Gia đình: ${firstNonEmptySentence(pastFamily, 100)}` : '',
  ].filter(Boolean);

  // Dữ liệu chuyên khoa (Ngoại / Sản / Nhi)
  const specialtyLines: string[] = [];
  if (record.specialty === 'ngoai') {
    const ngoai = record.specialtyData.ngoai;
    const parts = [
      ngoai.preOpDiagnosis.trim() ? `CĐ trước mổ: ${ngoai.preOpDiagnosis.trim()}` : '',
      ngoai.postOpDay.trim() ? `Hậu phẫu ngày: ${ngoai.postOpDay.trim()}` : '',
      ngoai.postOpProgress.trim() ? firstNonEmptySentence(ngoai.postOpProgress, 180) : '',
      ngoai.woundAndDrain.trim() ? `Vết mổ & dẫn lưu: ${firstNonEmptySentence(ngoai.woundAndDrain, 150)}` : '',
    ].filter(Boolean);
    if (parts.length > 0) {
      specialtyLines.push(`- Đặc thù ${SPECIALTY_LABELS.ngoai}: ${parts.join('; ')}.`);
    }
  } else if (record.specialty === 'san') {
    const san = record.specialtyData.san;
    const paraStr = `${san.para.term || '0'}-${san.para.preterm || '0'}-${san.para.abortion || '0'}-${san.para.living || '0'}`;
    const parts = [
      `PARA ${paraStr}`,
      san.gestationalAge.trim() ? `Tuổi thai: ${san.gestationalAge.trim()}` : '',
      san.fetalExam.trim() ? `Khám thai: ${firstNonEmptySentence(san.fetalExam, 150)}` : '',
      san.pelvicExam.trim() ? `Khám âm đạo/CTC: ${firstNonEmptySentence(san.pelvicExam, 150)}` : '',
    ].filter(Boolean);
    if (parts.length > 0) {
      specialtyLines.push(`- Đặc thù ${SPECIALTY_LABELS.san}: ${parts.join('; ')}.`);
    }
  } else if (record.specialty === 'nhi') {
    const nhi = record.specialtyData.nhi;
    const parts = [
      nhi.birthWeight.trim() ? `CNLS: ${nhi.birthWeight.trim()}` : '',
      nhi.nutrition.trim() ? `Dinh dưỡng: ${firstNonEmptySentence(nhi.nutrition, 120)}` : '',
      nhi.immunization.trim() ? `Tiêm chủng: ${firstNonEmptySentence(nhi.immunization, 120)}` : '',
      nhi.psychomotor.trim() ? `Phát triển TT-VĐ: ${firstNonEmptySentence(nhi.psychomotor, 120)}` : '',
      nhi.growthAssessment.trim() ? `Tăng trưởng: ${firstNonEmptySentence(nhi.growthAssessment, 120)}` : '',
    ].filter(Boolean);
    if (parts.length > 0) {
      specialtyLines.push(`- Đặc thù ${SPECIALTY_LABELS.nhi}: ${parts.join('; ')}.`);
    }
  }

  const lines = [
    intro,
    `- Triệu chứng cơ năng: ${tccnParts.length > 0 ? tccnParts.join(' ') : '(chưa ghi nhận)'}`,
    `- Triệu chứng thực thể: ${tcttParts.length > 0 ? tcttParts.join(' ') : '(chưa ghi nhận)'}`,
    `- Tiền căn: ${historyParts.length > 0 ? historyParts.join('; ') : '(chưa ghi nhận)'}`,
    ...specialtyLines,
  ];

  return lines.join('\n');
}

/**
 * Ẩn danh họ tên bệnh nhân theo chuẩn bệnh án giảng dạy (VD: "Nguyễn Văn An" -> "NGUYỄN VĂN A.").
 */
export function anonymizePatientName(fullName: string): string {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return '';
  }

  const parts = cleaned.split(' ');
  const lastPart = parts[parts.length - 1];
  const lastNoDot = lastPart.replace(/\.+$/g, '');

  // Trường hợp đã viết tắt sẵn ở chữ cuối (ví dụ "NGUYỄN VĂN Đ." hoặc "NGUYỄN VĂN Đ")
  const lastChars = Array.from(lastNoDot);
  if (lastChars.length <= 1) {
    const prefix = parts.slice(0, -1).map((p) => p.toLocaleUpperCase('vi-VN'));
    const initial = (lastChars[0] ?? '').toLocaleUpperCase('vi-VN');
    return [...prefix, initial ? `${initial}.` : ''].filter(Boolean).join(' ');
  }

  const prefix = parts.slice(0, -1).map((p) => p.toLocaleUpperCase('vi-VN'));
  const initial = lastChars[0].toLocaleUpperCase('vi-VN');
  return [...prefix, `${initial}.`].join(' ');
}

/**
 * Kiểm tra tên bệnh nhân có khả năng chưa được ẩn danh hay không.
 */
export function isNameLikelyUnanonymized(fullName: string): boolean {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return false;
  }

  const upper = cleaned.toLocaleUpperCase('vi-VN');
  if (upper === 'BN' || upper.startsWith('BỆNH NHÂN') || upper.includes('ẨN DANH')) {
    return false;
  }

  if (/[*×]/.test(cleaned)) {
    return false;
  }

  const parts = cleaned.split(' ');
  const lastPart = parts[parts.length - 1];
  if (lastPart.endsWith('.') || Array.from(lastPart).length <= 1) {
    return false;
  }

  return true;
}

/**
 * Ẩn danh địa chỉ: giữ lại cấp Phường/Xã, Quận/Huyện, Tỉnh/TP; che số nhà và tên đường cụ thể.
 */
export function anonymizeAddress(address: string): string {
  const cleaned = address.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return '';
  }

  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const adminSegmentRegex =
    /^(?:phường|p\.?\s*\d*|xã|thị\s*trấn|tt\.|quận|q\.?\s*\d*|huyện|h\.|thị\s*xã|tx\.|tp\.?|thành\s*phố|tỉnh)\b/i;

  if (parts.length >= 2) {
    const adminIndex = parts.findIndex((seg) => adminSegmentRegex.test(seg));
    if (adminIndex > 0) {
      return parts.slice(adminIndex).join(', ');
    }
    if (adminIndex === 0) {
      return parts.join(', ');
    }
    return parts.slice(1).join(', ');
  }

  // Trường hợp chỉ có 1 cụm không có dấu phẩy
  const inlineMatch = cleaned.match(
    /(phường|xã|thị\s*trấn|quận|huyện|thị\s*xã|tp\.?|thành\s*phố|tỉnh)\b[\s\S]*$/i,
  );
  if (inlineMatch && inlineMatch.index !== undefined && inlineMatch.index > 0) {
    return inlineMatch[0].trim();
  }

  return 'Đã ẩn địa chỉ chi tiết';
}

/**
 * Kiểm tra sơ bộ bệnh án trước khi xuất PDF / Word / Google Docs.
 */
export function auditRecordForExport(record: MedicalRecord): {
  missingVitals: string[];
  missingAllergy: boolean;
  emptyLabRowsCount: number;
  pendingImagingCount: number;
  needsAnonymizePrompt: boolean;
} {
  const vitals = record.exam.vitals;
  const missingVitals: string[] = [];

  if (!vitals.pulse.trim()) missingVitals.push('Mạch');
  if (!vitals.bpSystolic.trim() || !vitals.bpDiastolic.trim()) missingVitals.push('Huyết áp');
  if (!vitals.temperature.trim()) missingVitals.push('Nhiệt độ');
  if (!vitals.respRate.trim()) missingVitals.push('Nhịp thở');
  if (!vitals.spo2.trim()) missingVitals.push('SpO2');
  if (!vitals.weight.trim()) missingVitals.push('Cân nặng');
  if (!vitals.height.trim()) missingVitals.push('Chiều cao');

  const missingAllergy = record.pastHistory.allergy.trim() === '';

  let emptyLabRowsCount = 0;
  for (const table of record.labResults.tables) {
    for (const row of table.rows) {
      if (row.value.trim() === '') {
        emptyLabRowsCount += 1;
      }
    }
  }

  let pendingImagingCount = 0;
  for (const item of record.labResults.imagingItems) {
    if (item.pendingImage || (!item.imageId && item.resultText.trim() === '')) {
      pendingImagingCount += 1;
    }
  }

  return {
    missingVitals,
    missingAllergy,
    emptyLabRowsCount,
    pendingImagingCount,
    needsAnonymizePrompt: isNameLikelyUnanonymized(record.admin.fullName),
  };
}

function stripPhoneNumbers(text: string): string {
  return text
    .replace(/(?:sđt|đt|tel|phone)\s*[:.]?\s*(?:(?:\+|00)84|0)(?:[\s.\-()]*\d){8,10}/gi, '')
    .replace(/(?:(?:\+|00)84|0)(?:[\s.\-()]*\d){8,10}/g, '')
    .replace(/\s*[-–:,/]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Tạo bản sao bệnh án đã xử lý theo tùy chọn xuất (điền mặc định bình thường cho ô để trống, ẩn danh, lọc dòng CLS trống, ẩn ảnh).
 */
export function prepareExportRecord(
  record: MedicalRecord,
  options: ExportOptions,
): MedicalRecord {
  const copy: MedicalRecord = JSON.parse(JSON.stringify(record)) as MedicalRecord;

  copy.pastHistory.medical = resolveNormalText('pastHistory.medical', copy.pastHistory.medical);
  copy.pastHistory.surgical = resolveNormalText('pastHistory.surgical', copy.pastHistory.surgical);
  copy.pastHistory.allergy = resolveNormalText('pastHistory.allergy', copy.pastHistory.allergy);
  copy.pastHistory.habits = resolveNormalText('pastHistory.habits', copy.pastHistory.habits);
  copy.pastHistory.family = resolveNormalText('pastHistory.family', copy.pastHistory.family);
  copy.pastHistory.epidemiology = resolveNormalText(
    'pastHistory.epidemiology',
    copy.pastHistory.epidemiology,
  );

  copy.reviewOfSystems.general = resolveNormalText(
    'reviewOfSystems.general',
    copy.reviewOfSystems.general,
  );
  copy.reviewOfSystems.neuro = resolveNormalText(
    'reviewOfSystems.neuro',
    copy.reviewOfSystems.neuro,
  );
  copy.reviewOfSystems.cardio = resolveNormalText(
    'reviewOfSystems.cardio',
    copy.reviewOfSystems.cardio,
  );
  copy.reviewOfSystems.respiratory = resolveNormalText(
    'reviewOfSystems.respiratory',
    copy.reviewOfSystems.respiratory,
  );
  copy.reviewOfSystems.gi = resolveNormalText('reviewOfSystems.gi', copy.reviewOfSystems.gi);
  copy.reviewOfSystems.uro = resolveNormalText('reviewOfSystems.uro', copy.reviewOfSystems.uro);
  copy.reviewOfSystems.musculoskeletal = resolveNormalText(
    'reviewOfSystems.musculoskeletal',
    copy.reviewOfSystems.musculoskeletal,
  );

  copy.exam.generalNote = resolveNormalText('exam.generalNote', copy.exam.generalNote);
  copy.exam.headNeck = resolveNormalText('exam.headNeck', copy.exam.headNeck);
  copy.exam.chestHeart = resolveNormalText('exam.chestHeart', copy.exam.chestHeart);
  copy.exam.chestLung = resolveNormalText('exam.chestLung', copy.exam.chestLung);
  copy.exam.abdomen = resolveNormalText('exam.abdomen', copy.exam.abdomen);
  copy.exam.kidneyUro = resolveNormalText('exam.kidneyUro', copy.exam.kidneyUro);
  copy.exam.neuroMsk = resolveNormalText('exam.neuroMsk', copy.exam.neuroMsk);
  copy.exam.otherSpecialties = resolveNormalText(
    'exam.otherSpecialties',
    copy.exam.otherSpecialties,
  );

  if (options.anonymize) {
    copy.admin.fullName = copy.admin.fullName.trim()
      ? anonymizePatientName(copy.admin.fullName)
      : '';
    copy.admin.address = copy.admin.address.trim()
      ? anonymizeAddress(copy.admin.address)
      : '';
    copy.admin.recordCode = '';
    copy.admin.contactPerson = stripPhoneNumbers(copy.admin.contactPerson);
  }

  if (!options.includeImages) {
    copy.labResults.imagingItems = copy.labResults.imagingItems.map((item) => ({
      ...item,
      imageId: undefined,
      pendingImage: false,
    }));
  }

  if (options.emptyLabBehavior === 'skip-empty') {
    copy.labResults.tables = copy.labResults.tables
      .map((table) => ({
        ...table,
        rows: table.rows.filter((row) => row.value.trim() !== ''),
      }))
      .filter((table) => table.rows.length > 0);

    copy.labResults.imagingItems = copy.labResults.imagingItems.filter(
      (item) => item.resultText.trim() !== '' || Boolean(item.imageId),
    );
  }

  return copy;
}

/**
 * Tính ngày dự sinh (theo quy tắc Naegele +280 ngày) và tuổi thai từ ngày đầu kỳ kinh cuối (YYYY-MM-DD).
 */
export function calculateEddFromLmp(
  lmpIsoDate: string,
): { edd: string; gestationalAge: string } | null {
  const raw = lmpIsoDate.trim();
  if (!raw) {
    return null;
  }

  let year: number;
  let month: number;
  let day: number;

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const vnMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (vnMatch) {
    day = Number(vnMatch[1]);
    month = Number(vnMatch[2]);
    year = Number(vnMatch[3]);
  } else {
    return null;
  }

  const lmpDate = new Date(year, month - 1, day);
  if (
    Number.isNaN(lmpDate.getTime()) ||
    lmpDate.getFullYear() !== year ||
    lmpDate.getMonth() !== month - 1 ||
    lmpDate.getDate() !== day
  ) {
    return null;
  }

  const eddDate = new Date(year, month - 1, day + 280);
  const eddDay = String(eddDate.getDate()).padStart(2, '0');
  const eddMonth = String(eddDate.getMonth() + 1).padStart(2, '0');
  const eddYear = eddDate.getFullYear();
  const edd = `${eddDay}/${eddMonth}/${eddYear}`;

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayMidnight.getTime() - lmpDate.getTime()) / 86_400_000);

  if (diffDays < 0) {
    return null;
  }

  const weeks = Math.floor(diffDays / 7);
  const days = diffDays % 7;

  return {
    edd,
    gestationalAge: `${weeks} tuần ${days} ngày`,
  };
}
