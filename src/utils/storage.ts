import { saveAs } from 'file-saver';
import type { AppSettings, MedicalRecord } from '../types/record';
import { DEFAULT_APP_SETTINGS } from '../data/medicalData';

const RECORDS_STORAGE_KEY = 'benhan_records_v1';
const ACTIVE_RECORD_KEY = 'benhan_active_record_id_v1';
const SETTINGS_STORAGE_KEY = 'benhan_settings_v1';

const IMAGE_DB_NAME = 'benhan_images_db';
const IMAGE_STORE_NAME = 'images';
const IMAGE_DB_VERSION = 1;
const MAX_IMAGE_DIMENSION = 1400;
const JPEG_QUALITY = 0.82;

export function isLegacyOldPatientRecord(rec: MedicalRecord): boolean {
  if (!rec || typeof rec !== 'object') {
    return false;
  }

  if (rec.id?.startsWith('rec_ntk')) {
    return true;
  }

  const combined = [
    rec.title,
    rec.admin?.fullName,
    rec.admin?.address,
    rec.admin?.departmentBed,
    rec.admin?.recordCode,
    rec.admin?.contactPerson,
    rec.header?.studentName,
    rec.header?.studentId,
  ]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .join(' ')
    .toLowerCase();

  const legacyTokens = [
    'nguyễn văn đông',
    'nguyễn văn đ.',
    'trần duy công thành',
    '227720101031',
    'mh-2026-ntk-001',
    'ca mẫu minh họa nội thần kinh',
    'kinh dương vương',
    'trần thị l.',
    'nhân dân 115',
  ];

  if (legacyTokens.some((token) => combined.includes(token))) {
    return true;
  }

  if (combined.includes('nguyễn văn a')) {
    const hasSampleContext =
      rec.admin?.recordCode === 'MH-2026-NTK-001' ||
      rec.title?.toLowerCase().includes('ca mẫu minh họa') ||
      rec.header?.studentId === '227720101xxx';
    if (hasSampleContext) {
      return true;
    }
  }

  return false;
}

export function loadRecords(): MedicalRecord[] {
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const records = parsed as MedicalRecord[];
    const removedIds = new Set<string>();
    const cleaned = records.filter((rec) => {
      if (isLegacyOldPatientRecord(rec)) {
        if (rec?.id) {
          removedIds.add(rec.id);
        }
        return false;
      }
      return true;
    });

    if (cleaned.length !== records.length) {
      localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(cleaned));
      const activeId = localStorage.getItem(ACTIVE_RECORD_KEY);
      if (activeId && removedIds.has(activeId)) {
        localStorage.removeItem(ACTIVE_RECORD_KEY);
      }
    }

    return cleaned;
  } catch {
    return [];
  }
}

export function saveRecords(records: MedicalRecord[]): void {
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch (error) {
    console.error('Không thể lưu danh sách bệnh án vào localStorage:', error);
  }
}

export function loadActiveRecordId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_RECORD_KEY);
  } catch {
    return null;
  }
}

export function saveActiveRecordId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_RECORD_KEY, id);
  } catch (error) {
    console.error('Không thể lưu ID bệnh án đang mở:', error);
  }
}

const LEGACY_STUDENT_TOKENS = ['trần duy công thành', '227720101031'];

function containsLegacyStudentToken(value: unknown): boolean {
  if (typeof value !== 'string' || !value) {
    return false;
  }
  const lower = value.toLowerCase();
  return LEGACY_STUDENT_TOKENS.some((token) => lower.includes(token));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_APP_SETTINGS,
        defaultStudent: { ...DEFAULT_APP_SETTINGS.defaultStudent },
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const defaultStudent: MedicalRecord['header'] = {
      ...DEFAULT_APP_SETTINGS.defaultStudent,
      ...(parsed.defaultStudent ?? {}),
    };

    const hasLegacyStudent = Object.values(defaultStudent).some(containsLegacyStudentToken);
    if (hasLegacyStudent) {
      (Object.keys(defaultStudent) as Array<keyof MedicalRecord['header']>).forEach((key) => {
        if (
          key === 'studentName' ||
          key === 'studentId' ||
          containsLegacyStudentToken(defaultStudent[key])
        ) {
          defaultStudent[key] = '';
        }
      });
    }

    const settings: AppSettings = {
      googleClientId:
        typeof parsed.googleClientId === 'string'
          ? parsed.googleClientId
          : DEFAULT_APP_SETTINGS.googleClientId,
      darkMode:
        typeof parsed.darkMode === 'boolean'
          ? parsed.darkMode
          : DEFAULT_APP_SETTINGS.darkMode,
      defaultStudent,
    };

    if (hasLegacyStudent) {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    }

    return settings;
  } catch {
    return {
      ...DEFAULT_APP_SETTINGS,
      defaultStudent: { ...DEFAULT_APP_SETTINGS.defaultStudent },
    };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Không thể lưu cài đặt vào localStorage:', error);
  }
}

function openImageDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB để lưu ảnh cận lâm sàng.'));
      return;
    }

    const request = indexedDB.open(IMAGE_DB_NAME, IMAGE_DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) {
        db.createObjectStore(IMAGE_STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Không thể mở cơ sở dữ liệu ảnh IndexedDB.'));
  });
}

export async function saveImageDataUrl(imageId: string, dataUrl: string): Promise<void> {
  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite');
    const store = tx.objectStore(IMAGE_STORE_NAME);
    store.put(dataUrl, imageId);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Không thể lưu hình ảnh vào IndexedDB.'));
    };
  });
}

export async function getImageDataUrl(imageId: string): Promise<string | null> {
  if (!imageId) {
    return null;
  }

  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IMAGE_STORE_NAME, 'readonly');
    const store = tx.objectStore(IMAGE_STORE_NAME);
    const req = store.get(imageId);

    req.onsuccess = () => {
      const value = req.result as unknown;
      if (typeof value === 'string') {
        resolve(value);
      } else if (
        value &&
        typeof value === 'object' &&
        'dataUrl' in value &&
        typeof (value as { dataUrl: unknown }).dataUrl === 'string'
      ) {
        resolve((value as { dataUrl: string }).dataUrl);
      } else {
        resolve(null);
      }
    };
    req.onerror = () => reject(req.error ?? new Error('Không thể đọc hình ảnh từ IndexedDB.'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteImage(imageId: string): Promise<void> {
  if (!imageId) {
    return;
  }

  const db = await openImageDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IMAGE_STORE_NAME, 'readwrite');
    const store = tx.objectStore(IMAGE_STORE_NAME);
    store.delete(imageId);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Không thể xóa hình ảnh khỏi IndexedDB.'));
    };
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc tệp hình ảnh đã chọn.'));
    };
    img.src = objectUrl;
  });
}

export async function compressAndSaveImage(
  file: File,
): Promise<{ imageId: string; dataUrl: string; width: number; height: number }> {
  const img = await loadImageFromFile(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(srcWidth, srcHeight, 1));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo Canvas để nén hình ảnh.');
  }

  // Nền trắng để tránh nền đen khi chuyển PNG trong suốt sang JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const imageId = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  await saveImageDataUrl(imageId, dataUrl);

  return { imageId, dataUrl, width, height };
}

interface DraftJsonEnvelope {
  format?: string;
  version?: number;
  exportedAt?: string;
  record: MedicalRecord;
  embeddedImages?: Record<string, string>;
}

function buildSafeFileSlug(raw: string): string {
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'benh-an';
}

export async function exportDraftJson(record: MedicalRecord): Promise<void> {
  const embeddedImages: Record<string, string> = {};

  for (const item of record.labResults.imagingItems) {
    if (item.imageId) {
      const dataUrl = await getImageDataUrl(item.imageId);
      if (dataUrl) {
        embeddedImages[item.imageId] = dataUrl;
      }
    }
  }

  const payload: DraftJsonEnvelope = {
    format: 'benhan-pro-max-draft',
    version: 1,
    exportedAt: new Date().toISOString(),
    record,
    embeddedImages,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const slug = buildSafeFileSlug(record.admin.fullName || record.title);
  saveAs(blob, `${slug}-nhap.json`);
}

export async function importDraftJson(file: File): Promise<MedicalRecord> {
  const text = await file.text();
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Tệp JSON không hợp lệ hoặc bị hỏng.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Cấu trúc tệp bệnh án nháp không hợp lệ.');
  }

  const envelope = parsed as Partial<DraftJsonEnvelope>;
  const candidate = (envelope.record ?? parsed) as Partial<MedicalRecord>;

  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !candidate.admin ||
    !candidate.exam ||
    !candidate.labResults
  ) {
    throw new Error('Tệp JSON không đúng định dạng bệnh án Bệnh Án Pro Max.');
  }

  const now = new Date().toISOString();
  const cloned = JSON.parse(JSON.stringify(candidate)) as MedicalRecord;
  cloned.id = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  cloned.updatedAt = now;
  if (!cloned.createdAt) {
    cloned.createdAt = now;
  }

  const embeddedImages = envelope.embeddedImages;
  if (embeddedImages && typeof embeddedImages === 'object') {
    const idMap = new Map<string, string>();
    for (const [oldId, dataUrl] of Object.entries(embeddedImages)) {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        const newImageId = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        await saveImageDataUrl(newImageId, dataUrl);
        idMap.set(oldId, newImageId);
      }
    }

    cloned.labResults.imagingItems = cloned.labResults.imagingItems.map((item) => {
      if (item.imageId && idMap.has(item.imageId)) {
        return {
          ...item,
          imageId: idMap.get(item.imageId),
        };
      }
      return item;
    });
  }

  return cloned;
}
