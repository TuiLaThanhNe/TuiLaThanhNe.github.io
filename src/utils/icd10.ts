export interface Icd10Entry {
  code: string;
  name: string;
  normCode: string;
  normName: string;
}

const FALLBACK_ICD10_RAW: ReadonlyArray<[string, string]> = [
  ['I63.5', 'Nhồi máu não không xác định do tắc hay hẹp ở động mạch não'],
  ['I63.9', 'Nhồi máu não, không đặc hiệu'],
  ['I61.9', 'Xuất huyết nội sọ, không đặc hiệu'],
  ['I64', 'Đột quị, không xác định do xuất huyết hay nhồi máu (Tai biến mạch máu não)'],
  ['G45.9', 'Cơn thiếu máu não thoáng qua không đặc hiệu'],
  ['I10', 'Bệnh lý tăng huyết áp'],
  ['I20.9', 'Cơn đau thắt ngực, không đặc hiệu'],
  ['I21.9', 'Nhồi máu cơ tim cấp, không đặc hiệu'],
  ['I25.9', 'Bệnh tim thiếu máu cục bộ mạn, không đặc hiệu'],
  ['I48', 'Rung nhĩ và cuồng nhĩ'],
  ['I50.9', 'Suy tim, không đặc hiệu'],
  ['I70.8', 'Xơ vữa động mạch khác'],
  ['E10.9', 'Bệnh đái tháo đường phụ thuộc insuline (Chưa có biến chứng)'],
  ['E11.4†', 'Bệnh đái tháo đường không phụ thuộc insuline (Có biến chứng thần kinh)'],
  ['E11.9', 'Bệnh đái tháo đường không phụ thuộc insuline (Chưa có biến chứng)'],
  ['E78.2', 'Tăng lipid máu hỗn hợp'],
  ['E78.5', 'Tăng lipid máu, không đặc hiệu'],
  ['G56.0', 'Hội chứng ống cổ tay'],
  ['G63.2*', 'Bệnh đa dây thần kinh do đái tháo đường (E10-E14 với ký tự thứ tự chung là .4†)'],
  ['D64.9', 'Thiếu máu không đặc hiệu'],
  ['J06.9', 'Nhiễm trùng đường hô hấp trên cấp, không phân loại'],
  ['J18.9', 'Viêm phổi, không đặc hiệu'],
  ['J44.9', 'Bệnh phổi tắc nghẽn mãn tính, không phân loại'],
  ['J45', 'Hen [suyễn]'],
  ['K21.9', 'Bệnh trào ngược dạ dày - thực quản không có viêm thực quản'],
  ['K25.9', 'Loét dạ dày (Không xác định là cấp hay mạn, không xuất huyết hay thủng)'],
  ['K29.7', 'Viêm dạ dày, không đặc hiệu'],
  ['K35.8', 'Viêm ruột thừa cấp tính, khác và không đặc hiệu'],
  ['K74.6', 'Xơ gan khác và không đặc hiệu'],
  ['K80.2', 'Sỏi túi mật không có viêm túi mật'],
  ['K81.0', 'Viêm túi mật cấp'],
  ['N18.9', 'Suy thận mạn, không đặc hiệu'],
  ['N20.0', 'Sỏi thận'],
  ['N39.0', 'Nhiễm khuẩn hệ tiết niệu, vị trí không xác định'],
  ['A09', 'Viêm dạ dày - ruột và đại tràng do nguyên nhân nhiễm trùng và chưa xác định được nguồn gốc nhiễm trùng'],
  ['A97', 'Sốt xuất huyết Dengue'],
  ['B18.1', 'Viêm gan virus B mạn, không có đồng nhiễm viêm gan virus D'],
  ['B18.2', 'Viêm gan virut C mạn tính'],
  ['M54.5', 'Đau cột sống thắt lưng'],
  ['O80.0', 'Đẻ thường ngôi đầu'],
  ['P07.3', 'Trẻ đẻ non khác'],
  ['S06.0', 'Chấn động'],
];

function stripVietnameseAccents(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd');
}

function normalizeCode(code: string): string {
  return code
    .normalize('NFC')
    .replace(/[†*]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .trim();
}

function normalizeName(name: string): string {
  return stripVietnameseAccents(name.normalize('NFC'))
    .toLowerCase()
    .replace(/[^a-z0-9/+\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildEntries(rawPairs: ReadonlyArray<[string, string]>): Icd10Entry[] {
  const entries: Icd10Entry[] = [];
  for (const item of rawPairs) {
    if (!Array.isArray(item) || item.length < 2) {
      continue;
    }
    const code = String(item[0] ?? '').normalize('NFC').trim();
    const name = String(item[1] ?? '').normalize('NFC').trim();
    if (!code || !name) {
      continue;
    }
    entries.push({
      code,
      name,
      normCode: normalizeCode(code),
      normName: normalizeName(name),
    });
  }
  return entries;
}

let cachedCatalog: Icd10Entry[] | null = null;
let inFlightCatalogPromise: Promise<Icd10Entry[]> | null = null;

/**
 * Tải danh mục ICD-10 (cache trong RAM; tự động fallback ~42 mã phổ biến nếu mở offline qua file://).
 */
export async function loadIcd10Catalog(): Promise<Icd10Entry[]> {
  if (cachedCatalog) {
    return cachedCatalog;
  }
  if (inFlightCatalogPromise) {
    return inFlightCatalogPromise;
  }

  inFlightCatalogPromise = (async () => {
    try {
      if (typeof fetch === 'function') {
        const res = await fetch('./icd10.json', { cache: 'force-cache' });
        if (res.ok) {
          const data: unknown = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const parsed = buildEntries(data as Array<[string, string]>);
            if (parsed.length > 0) {
              cachedCatalog = parsed;
              return parsed;
            }
          }
        }
      }
    } catch {
      // Bỏ qua lỗi fetch (ví dụ mở file:// offline) và dùng fallback
    }

    const fallback = buildEntries(FALLBACK_ICD10_RAW);
    cachedCatalog = fallback;
    return fallback;
  })();

  try {
    return await inFlightCatalogPromise;
  } finally {
    inFlightCatalogPromise = null;
  }
}

/**
 * Tìm kiếm nhanh ICD-10 theo mã bệnh và tên bệnh (hỗ trợ cả không dấu và có dấu).
 */
export function searchIcd10(
  entries: Icd10Entry[],
  query: string,
  limit = 30,
): Icd10Entry[] {
  const safeLimit = Math.max(1, limit);
  const rawQuery = query.normalize('NFC').trim();
  if (!rawQuery) {
    return entries.slice(0, safeLimit);
  }

  const qCode = normalizeCode(rawQuery);
  const qCodeCompact = qCode.replace(/\./g, '');
  const qName = normalizeName(rawQuery);
  const qTokens = qName.split(' ').filter(Boolean);
  const qLowerAccented = rawQuery.toLowerCase();

  const scored: Array<{ entry: Icd10Entry; score: number }> = [];

  for (const entry of entries) {
    let score = 0;
    const entryCodeCompact = entry.normCode.replace(/\./g, '');

    if (qCode && entry.normCode === qCode) {
      score += 1000;
    } else if (qCodeCompact && entryCodeCompact === qCodeCompact) {
      score += 950;
    } else if (qCode && entry.normCode.startsWith(qCode)) {
      score += 650 - Math.min(entry.normCode.length, 20);
    } else if (qCodeCompact && entryCodeCompact.startsWith(qCodeCompact)) {
      score += 600 - Math.min(entryCodeCompact.length, 20);
    } else if (qCode && entry.normCode.includes(qCode)) {
      score += 320;
    }

    if (qName) {
      if (entry.normName === qName) {
        score += 550;
      } else if (entry.normName.startsWith(qName)) {
        score += 360;
      } else if (entry.normName.includes(qName)) {
        score += 240;
      } else if (qTokens.length > 0 && qTokens.every((t) => entry.normName.includes(t))) {
        score += 140 + Math.min(qTokens.length * 15, 60);
      }
    }

    if (score > 0) {
      if (entry.name.toLowerCase().includes(qLowerAccented)) {
        score += 30;
      }
      // Ưu tiên mã ngắn / tên súc tích khi đồng điểm
      score -= Math.min(entry.name.length * 0.1, 15);
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    if (a.entry.code.length !== b.entry.code.length) {
      return a.entry.code.length - b.entry.code.length;
    }
    return a.entry.code.localeCompare(b.entry.code);
  });

  return scored.slice(0, safeLimit).map((item) => item.entry);
}

const DIAGNOSIS_SYNONYM_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bđột quỵ thiếu máu não\b/gi, 'nhồi máu não'],
  [/\bđột quỵ xuất huyết não\b/gi, 'xuất huyết nội sọ'],
  [/\bđtđ\s*(?:típ|tuýp|type)?\s*2\b/gi, 'đái tháo đường không phụ thuộc insuline'],
  [/\bđái tháo đường\s*(?:típ|tuýp|type)?\s*2\b/gi, 'đái tháo đường không phụ thuộc insuline'],
  [/\bđtđ\s*(?:típ|tuýp|type)?\s*1\b/gi, 'đái tháo đường phụ thuộc insuline'],
  [/\bđái tháo đường\s*(?:típ|tuýp|type)?\s*1\b/gi, 'đái tháo đường phụ thuộc insuline'],
  [/\btha\b/gi, 'tăng huyết áp'],
  [/\brllm\b/gi, 'tăng lipid máu'],
  [/\brối loạn lipid máu hỗn hợp\b/gi, 'tăng lipid máu hỗn hợp'],
  [/\brối loạn lipid máu\b/gi, 'tăng lipid máu'],
  [/\bcopd\b/gi, 'bệnh phổi tắc nghẽn mãn tính'],
  [/\bnhiễm trùng đường tiểu\b|\bnhiễm trùng tiểu\b/gi, 'nhiễm khuẩn hệ tiết niệu'],
  [/\bviêm loét dạ dày\b/gi, 'loét dạ dày'],
  [/\btia\b/gi, 'cơn thiếu máu não thoáng qua'],
  [/\bsuy thận mạn\b|\bbệnh thận mạn\b/gi, 'suy thận mạn'],
];

const STOP_WORDS = new Set([
  'benh',
  'ly',
  'hoi',
  'chung',
  'cap',
  'man',
  'nhe',
  'vua',
  'nang',
  'trai',
  'phai',
  'hai',
  'ben',
  'tren',
  'nen',
  'kem',
  'theo',
  'bien',
  'chua',
  'khong',
  'co',
  'do',
  'tai',
  'vung',
  'the',
  'muc',
  'ngay',
  'gio',
  'thu',
  'nam',
  'tuoi',
  'nhap',
  'vien',
  'ngoai',
  'cua',
  'va',
  'hay',
  'hoac',
  'ro',
  'nguyen',
  'nhan',
  'ghi',
  'nhan',
  'loai',
  'gia',
  'doan',
  'phut',
  'ban',
  'chan',
  'tay',
  'chan',
]);

function splitDiagnosisClauses(rawText: string): string[] {
  const cleaned = rawText
    .normalize('NFC')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/(?:chẩn đoán (?:sơ bộ|xác định|định khu|chính|kèm)|bệnh chính|bệnh kèm)\s*[:：]?/gi, '\n')
    .replace(/\b(?:trên nền|kèm theo|kèm|biến chứng)\b/gi, '\n');

  return cleaned
    .split(/[\n;|•]+|(?:\s+[-–—]\s+)|,(?=\s*[^\d])/)
    .map((part) => part.replace(/^[\s\-–—•\d.]+/, '').trim())
    .filter((part) => part.length >= 3);
}

function expandClinicalSynonyms(clause: string): string {
  let result = clause;
  for (const [pattern, replacement] of DIAGNOSIS_SYNONYM_REPLACEMENTS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

/**
 * Tách cụm chẩn đoán chính / bệnh kèm để tự gợi ý các mã ICD-10 khớp nhất.
 */
export function suggestIcd10FromDiagnosis(
  entries: Icd10Entry[],
  diagnosisText: string,
  limit = 8,
): Icd10Entry[] {
  const safeLimit = Math.max(1, limit);
  if (!diagnosisText.trim() || entries.length === 0) {
    return [];
  }

  const clauses = splitDiagnosisClauses(diagnosisText);
  if (clauses.length === 0) {
    return [];
  }

  const results: Icd10Entry[] = [];
  const seenCodes = new Set<string>();

  for (const rawClause of clauses) {
    if (results.length >= safeLimit) {
      break;
    }

    const expanded = expandClinicalSynonyms(rawClause);
    const normClause = normalizeName(expanded);
    if (!normClause) {
      continue;
    }

    const meaningfulTokens = normClause
      .split(' ')
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

    if (meaningfulTokens.length === 0) {
      continue;
    }

    let bestEntry: Icd10Entry | null = null;
    let bestScore = 0;

    for (const entry of entries) {
      let score = 0;
      if (entry.normName === normClause) {
        score += 1000;
      } else if (entry.normName.includes(normClause)) {
        score += 400;
      }

      let matchedTokens = 0;
      for (const token of meaningfulTokens) {
        if (entry.normName.includes(token)) {
          matchedTokens += 1;
        }
      }

      if (matchedTokens === 0) {
        continue;
      }

      const recall = matchedTokens / meaningfulTokens.length;
      if (recall < 0.5 && matchedTokens < 2) {
        continue;
      }

      score += matchedTokens * 80 + recall * 150;
      if (entry.normName.includes('khong dac hieu')) {
        score += 20;
      }
      if (entry.code.includes('.')) {
        score += 10;
      }
      score -= Math.min(entry.name.length * 0.15, 25);

      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
      }
    }

    if (bestEntry && !seenCodes.has(bestEntry.code)) {
      seenCodes.add(bestEntry.code);
      results.push(bestEntry);
    }
  }

  return results;
}
