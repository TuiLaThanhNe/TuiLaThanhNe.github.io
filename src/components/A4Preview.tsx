import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { SPECIALTY_LABELS } from '../data/medicalData';
import type { ImagingItem, LabTable, MedicalRecord } from '../types/record';
import {
  calculateBmiAsia,
  evaluateLabValue,
  formatClinicalSignsSummary,
  formatSubspecialtySections,
  resolveNormalText,
} from '../utils/clinical';
import { getImageDataUrl } from '../utils/storage';

export interface A4PreviewProps {
  record: MedicalRecord;
  isPrintMode?: boolean;
  zoomScale?: number;
}

const A4_WIDTH_PX = 794; // 210mm @ 96dpi

function hasText(value: string | undefined | null): boolean {
  return Boolean(value && value.trim().length > 0);
}

function displayOrDash(value: string | undefined | null, fallback = '..........'): string {
  return hasText(value) ? value!.trim() : fallback;
}

function formatLabValueDisplay(value: string, flag: 'L' | 'H' | ''): string {
  const trimmed = value.trim();
  if (!trimmed) return '..........';
  if (flag === 'L' && !/\(L\)\s*$/i.test(trimmed)) {
    return `${trimmed} (L)`;
  }
  if (flag === 'H' && !/\(H\)\s*$/i.test(trimmed)) {
    return `${trimmed} (H)`;
  }
  return trimmed;
}

interface ImagingCardProps {
  item: ImagingItem;
  isPrintMode: boolean;
}

const ImagingPreviewCard: React.FC<ImagingCardProps> = ({ item, isPrintMode }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    if (!item.imageId) {
      setImageUrl(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    getImageDataUrl(item.imageId)
      .then((url) => {
        if (active) {
          setImageUrl(url);
        }
      })
      .catch(() => {
        if (active) {
          setImageUrl(null);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [item.imageId]);

  const showPlaceholder =
    item.pendingImage ||
    (!isPrintMode && !loading && !imageUrl) ||
    (isPrintMode && !loading && !imageUrl && !hasText(item.resultText));

  return (
    <div className="avoid-break mb-3">
      <p className="font-bold">
        - {item.modality || 'Cận lâm sàng'}
        {hasText(item.title) ? `: ${item.title}` : ''}
        {hasText(item.date) ? ` (${item.date})` : ''}:
      </p>
      {hasText(item.resultText) ? (
        <div className="mt-0.5 whitespace-pre-line pl-4">{item.resultText}</div>
      ) : (
        <div className="mt-0.5 pl-4 text-gray-500 italic">..........</div>
      )}

      {imageUrl ? (
        <figure className="avoid-break mt-2 flex flex-col items-center">
          <img
            src={imageUrl}
            alt={item.caption || item.title || item.modality}
            className="max-h-[260px] max-w-full rounded border border-gray-300 object-contain"
          />
          {hasText(item.caption) && (
            <figcaption className="mt-1 text-center text-[11.5pt] italic text-gray-700">
              {item.caption}
            </figcaption>
          )}
        </figure>
      ) : loading ? (
        <div className="mt-2 rounded border border-dashed border-gray-400 px-3 py-4 text-center text-[11pt] italic text-gray-500">
          Đang tải hình ảnh cận lâm sàng...
        </div>
      ) : showPlaceholder ? (
        <div className="mt-2 flex items-center justify-center gap-2 rounded border border-dashed border-gray-400 bg-gray-50/70 px-3 py-4 text-center text-[11pt] italic text-gray-600">
          <ImageIcon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span>
            [Chừa trống — Bổ sung hình ảnh sau{hasText(item.caption) ? `: ${item.caption}` : ''}]
          </span>
        </div>
      ) : null}
    </div>
  );
};

interface LabTablePreviewProps {
  table: LabTable;
}

const LabTablePreview: React.FC<LabTablePreviewProps> = ({ table }) => {
  return (
    <div className="avoid-break mb-3.5">
      <p className="mb-1 font-bold">
        {table.title || 'Bảng xét nghiệm'}
        {hasText(table.subtitle) ? (
          <span className="font-normal italic"> ({table.subtitle})</span>
        ) : null}
      </p>
      <table className="w-full border-collapse border border-black text-[11.5pt]">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-black px-2 py-1 text-left font-bold">Chỉ số</th>
            <th className="w-[130px] border border-black px-2 py-1 text-center font-bold">
              Kết quả
            </th>
            <th className="w-[90px] border border-black px-2 py-1 text-center font-bold">
              Đơn vị
            </th>
            <th className="w-[140px] border border-black px-2 py-1 text-center font-bold">
              Trị số tham chiếu
            </th>
            <th className="border border-black px-2 py-1 text-left font-bold">Nhận định</th>
          </tr>
        </thead>
        <tbody>
          {table.rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="border border-black px-2 py-2 text-center italic text-gray-500">
                Chưa có dòng xét nghiệm
              </td>
            </tr>
          ) : (
            table.rows.map((row) => {
              const isBlank = !hasText(row.value);
              const { alignment, flag } = isBlank
                ? { alignment: 'center' as const, flag: '' as const }
                : evaluateLabValue(row.value, row.reference);

              const alignmentClass =
                alignment === 'left'
                  ? 'text-left font-bold text-[#1D4ED8]'
                  : alignment === 'right'
                    ? 'text-right font-bold text-[#DC2626]'
                    : 'text-center text-black';

              return (
                <tr key={row.id}>
                  <td className="border border-black px-2 py-1 align-top font-medium">
                    {displayOrDash(row.name)}
                  </td>
                  <td className={`border border-black px-2 py-1 align-top ${alignmentClass}`}>
                    {isBlank ? (
                      <span className="font-normal text-gray-400">..........</span>
                    ) : (
                      formatLabValueDisplay(row.value, flag)
                    )}
                  </td>
                  <td className="border border-black px-2 py-1 text-center align-top">
                    {displayOrDash(row.unit, '—')}
                  </td>
                  <td className="border border-black px-2 py-1 text-center align-top">
                    {displayOrDash(row.reference, '—')}
                  </td>
                  <td className="border border-black px-2 py-1 align-top">
                    {hasText(row.note) ? row.note : ''}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};

interface A4SheetContentProps {
  record: MedicalRecord;
  isPrintMode: boolean;
}

const A4SheetContent: React.FC<A4SheetContentProps> = ({ record, isPrintMode }) => {
  const {
    header,
    admin,
    chiefComplaint,
    history,
    pastHistory,
    reviewOfSystems,
    exam,
    specialty,
    specialtyData,
    summary,
    problemList,
    prelimDiagnosis,
    diffDiagnosis,
    clinicalReasoning,
    proposedLabs,
    labResults,
    finalDiagnosis,
    treatment,
    prognosis,
    prevention,
  } = record;

  const bmiResult = useMemo(
    () => calculateBmiAsia(exam.vitals.weight, exam.vitals.height),
    [exam.vitals.weight, exam.vitals.height],
  );

  const clinicalSignLines = useMemo(
    () => formatClinicalSignsSummary(exam.clinicalSigns),
    [exam.clinicalSigns],
  );

  const subspecialtySections = useMemo(
    () => formatSubspecialtySections(record),
    [record],
  );

  const ageAndBirth = useMemo(() => {
    if (hasText(admin.yearOfBirth) && hasText(admin.age)) {
      return `${admin.yearOfBirth.trim()} (${admin.age.trim()} tuổi)`;
    }
    if (hasText(admin.yearOfBirth)) return admin.yearOfBirth.trim();
    if (hasText(admin.age)) return `${admin.age.trim()} tuổi`;
    return '..........';
  }, [admin.yearOfBirth, admin.age]);

  const bpText =
    hasText(exam.vitals.bpSystolic) || hasText(exam.vitals.bpDiastolic)
      ? `${displayOrDash(exam.vitals.bpSystolic, '...')}/${displayOrDash(exam.vitals.bpDiastolic, '...')} mmHg`
      : '.......... mmHg';

  return (
    <article className="a4-sheet text-black">
      {/* Khung đầu trang chuẩn ĐH KHSK */}
      <table className="mb-4 w-full border-collapse border border-black text-[12pt]">
        <tbody>
          <tr>
            <td className="border border-black px-2.5 py-1.5 align-top">
              <div className="font-bold uppercase">
                {displayOrDash(header.school, 'TRƯỜNG ĐẠI HỌC KHOA HỌC SỨC KHỎE')}
              </div>
              <div>
                Lớp: {displayOrDash(header.className, '......')} – Module:{' '}
                {displayOrDash(header.moduleName, '......')} – Nhóm:{' '}
                {displayOrDash(header.groupName, '......')}
              </div>
              <div>
                SV: {displayOrDash(header.studentName, '....................')} – MSSV:{' '}
                {displayOrDash(header.studentId, '............')}
              </div>
            </td>
            <td className="w-[150px] border border-black px-2.5 py-1.5 text-center align-top font-bold">
              <div>Điểm:</div>
              <div className="mt-1 text-[14pt]">{hasText(header.score) ? header.score : ''}</div>
            </td>
          </tr>
          <tr>
            <td colSpan={2} className="h-[46px] border border-black px-2.5 py-1.5 align-top">
              <span className="font-bold">Nhận xét của giảng viên:</span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Tiêu đề bệnh án */}
      <div className="mb-4 text-center">
        <h1 className="text-[17pt] font-bold uppercase tracking-wide">BỆNH ÁN</h1>
        <p className="text-[12.5pt] font-bold uppercase">
          CHUYÊN KHOA {SPECIALTY_LABELS[specialty].toUpperCase()}
        </p>
      </div>

      {/* 1. HÀNH CHÍNH */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">1. HÀNH CHÍNH</h2>
        <table className="w-full border-collapse text-[12.5pt]">
          <tbody>
            <tr>
              <td className="w-[54%] py-0.5 pr-3 align-top">
                - Họ và tên BN: <span className="font-bold uppercase">{displayOrDash(admin.fullName)}</span>
              </td>
              <td className="w-[46%] py-0.5 align-top">
                - Giới tính: {displayOrDash(admin.gender)}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 pr-3 align-top">- Năm sinh / Tuổi: {ageAndBirth}</td>
              <td className="py-0.5 align-top">- Dân tộc: {displayOrDash(admin.ethnicity)}</td>
            </tr>
            <tr>
              <td className="py-0.5 pr-3 align-top">- Nghề nghiệp: {displayOrDash(admin.occupation)}</td>
              <td className="py-0.5 align-top">
                - Thuận tay: {displayOrDash(admin.dominantHand, 'Phải')}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 pr-3 align-top">- Địa chỉ: {displayOrDash(admin.address)}</td>
              <td className="py-0.5 align-top">
                - Người nhà liên hệ: {displayOrDash(admin.contactPerson, '—')}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 pr-3 align-top">
                - Ngày giờ nhập viện: {displayOrDash(admin.admissionDateTime)}
              </td>
              <td className="py-0.5 align-top">
                - Ngày giờ làm bệnh án: {displayOrDash(admin.examDateTime)}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 pr-3 align-top">
                - Khoa / Phòng / Giường: {displayOrDash(admin.departmentBed, '—')}
              </td>
              <td className="py-0.5 align-top">
                - Mã hồ sơ: {displayOrDash(admin.recordCode, '—')}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 2. LÝ DO VÀO VIỆN */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">2. LÝ DO VÀO VIỆN</h2>
        <div className="whitespace-pre-line pl-2">
          {displayOrDash(chiefComplaint.reason)}
          {hasText(chiefComplaint.illnessDay) ? ` (${chiefComplaint.illnessDay.trim()})` : ''}
        </div>
      </section>

      {/* 3. BỆNH SỬ */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">3. BỆNH SỬ</h2>
        <div className="space-y-1.5 pl-2">
          <div>
            <span className="font-bold">Diễn tiến trước nhập viện:</span>
            <div className="whitespace-pre-line">{displayOrDash(history.onsetToAdmission)}</div>
          </div>
          <div>
            <span className="font-bold">Tình trạng lúc nhập viện:</span>
            <div className="whitespace-pre-line">{displayOrDash(history.admissionStatus)}</div>
          </div>
          <div>
            <span className="font-bold">Diễn tiến nằm viện:</span>
            <div className="whitespace-pre-line">{displayOrDash(history.hospitalProgression)}</div>
          </div>
        </div>
      </section>

      {/* 4. TIỀN CĂN */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">4. TIỀN CĂN</h2>
        <div className="space-y-1 pl-2">
          <div className="font-bold">4.1. Bản thân:</div>
          <div className="space-y-0.5 pl-3">
            <div>
              <span className="font-bold">- Nội khoa:</span>{' '}
              <span className="whitespace-pre-line">
                {resolveNormalText('pastHistory.medical', pastHistory.medical)}
              </span>
            </div>
            <div>
              <span className="font-bold">- Ngoại khoa:</span>{' '}
              <span className="whitespace-pre-line">
                {resolveNormalText('pastHistory.surgical', pastHistory.surgical)}
              </span>
            </div>
            <div>
              <span className="font-bold">- Dị ứng:</span>{' '}
              <span className="whitespace-pre-line">
                {resolveNormalText('pastHistory.allergy', pastHistory.allergy)}
              </span>
            </div>
            <div>
              <span className="font-bold">- Thói quen sinh hoạt:</span>{' '}
              <span className="whitespace-pre-line">
                {resolveNormalText('pastHistory.habits', pastHistory.habits)}
              </span>
            </div>
          </div>
          <div>
            <span className="font-bold">4.2. Gia đình:</span>{' '}
            <span className="whitespace-pre-line">
              {resolveNormalText('pastHistory.family', pastHistory.family)}
            </span>
          </div>
          <div>
            <span className="font-bold">4.3. Dịch tễ và hoàn cảnh xã hội:</span>{' '}
            <span className="whitespace-pre-line">
              {resolveNormalText('pastHistory.epidemiology', pastHistory.epidemiology)}
            </span>
          </div>
        </div>
      </section>

      {/* 5. LƯỢC QUA CÁC HỆ CƠ QUAN */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">
          5. LƯỢC QUA CÁC HỆ CƠ QUAN
          {hasText(reviewOfSystems.dateLabel) ? (
            <span className="font-normal normal-case"> ({reviewOfSystems.dateLabel.trim()})</span>
          ) : null}
        </h2>
        <div className="space-y-0.5 pl-2">
          <div>- Toàn thân: {resolveNormalText('reviewOfSystems.general', reviewOfSystems.general)}</div>
          <div>- Thần kinh: {resolveNormalText('reviewOfSystems.neuro', reviewOfSystems.neuro)}</div>
          <div>- Tim mạch: {resolveNormalText('reviewOfSystems.cardio', reviewOfSystems.cardio)}</div>
          <div>
            - Hô hấp:{' '}
            {resolveNormalText('reviewOfSystems.respiratory', reviewOfSystems.respiratory)}
          </div>
          <div>- Tiêu hóa: {resolveNormalText('reviewOfSystems.gi', reviewOfSystems.gi)}</div>
          <div>- Tiết niệu: {resolveNormalText('reviewOfSystems.uro', reviewOfSystems.uro)}</div>
          <div>
            - Cơ xương khớp:{' '}
            {resolveNormalText('reviewOfSystems.musculoskeletal', reviewOfSystems.musculoskeletal)}
          </div>
        </div>
      </section>

      {/* 6. KHÁM LÂM SÀNG */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">
          6. KHÁM LÂM SÀNG
          {hasText(exam.examDateTime) ? (
            <span className="font-normal normal-case"> ({exam.examDateTime.trim()})</span>
          ) : null}
        </h2>

        <div className="space-y-2 pl-2">
          <div>
            <div className="font-bold">6.1. Khám tổng quát &amp; Sinh hiệu:</div>
            <div className="mt-0.5 whitespace-pre-line pl-2">
              {resolveNormalText('exam.generalNote', exam.generalNote)}
            </div>

            {/* Bảng Dấu hiệu sinh tồn & BMI (IDI & WPRO) */}
            <table className="avoid-break mt-1.5 w-full border-collapse border border-black text-[11.5pt]">
              <tbody>
                <tr>
                  <td colSpan={4} className="border border-black px-2 py-1">
                    <span className="font-bold">Tri giác:</span>{' '}
                    {displayOrDash(exam.vitals.consciousness)}
                  </td>
                </tr>
                <tr>
                  <td className="w-1/4 border border-black px-2 py-1">
                    <span className="font-bold">Mạch:</span>{' '}
                    {hasText(exam.vitals.pulse) ? `${exam.vitals.pulse.trim()} l/ph` : '...... l/ph'}
                  </td>
                  <td className="w-1/4 border border-black px-2 py-1">
                    <span className="font-bold">Huyết áp:</span> {bpText}
                  </td>
                  <td className="w-1/4 border border-black px-2 py-1">
                    <span className="font-bold">Nhiệt độ:</span>{' '}
                    {hasText(exam.vitals.temperature)
                      ? `${exam.vitals.temperature.trim()} °C`
                      : '...... °C'}
                  </td>
                  <td className="w-1/4 border border-black px-2 py-1">
                    <span className="font-bold">Nhịp thở:</span>{' '}
                    {hasText(exam.vitals.respRate)
                      ? `${exam.vitals.respRate.trim()} l/ph`
                      : '...... l/ph'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">
                    <span className="font-bold">SpO2:</span>{' '}
                    {hasText(exam.vitals.spo2) ? `${exam.vitals.spo2.trim()} %` : '...... %'}
                  </td>
                  <td className="border border-black px-2 py-1">
                    <span className="font-bold">Cân nặng:</span>{' '}
                    {hasText(exam.vitals.weight) ? `${exam.vitals.weight.trim()} kg` : '...... kg'}
                  </td>
                  <td className="border border-black px-2 py-1">
                    <span className="font-bold">Chiều cao:</span>{' '}
                    {hasText(exam.vitals.height) ? `${exam.vitals.height.trim()} cm` : '...... cm'}
                  </td>
                  <td className="border border-black px-2 py-1">
                    <span className="font-bold">BMI (IDI &amp; WPRO):</span>{' '}
                    {bmiResult ? `${bmiResult.bmiText} kg/m² (${bmiResult.category})` : '..........'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <span className="font-bold">6.2. Đầu – Mặt – Cổ:</span>
            <div className="whitespace-pre-line pl-2">
              {resolveNormalText('exam.headNeck', exam.headNeck)}
            </div>
          </div>

          <div>
            <span className="font-bold">6.3. Ngực – Tim mạch – Hô hấp:</span>
            <div className="pl-2">
              <div>
                <span className="font-semibold italic">- Tim mạch:</span>{' '}
                <span className="whitespace-pre-line">
                  {resolveNormalText('exam.chestHeart', exam.chestHeart)}
                </span>
              </div>
              <div>
                <span className="font-semibold italic">- Hô hấp:</span>{' '}
                <span className="whitespace-pre-line">
                  {resolveNormalText('exam.chestLung', exam.chestLung)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <span className="font-bold">6.4. Bụng:</span>
            <div className="whitespace-pre-line pl-2">
              {resolveNormalText('exam.abdomen', exam.abdomen)}
            </div>
          </div>

          <div>
            <span className="font-bold">6.5. Thận – Tiết niệu:</span>
            <div className="whitespace-pre-line pl-2">
              {resolveNormalText('exam.kidneyUro', exam.kidneyUro)}
            </div>
          </div>

          <div>
            <span className="font-bold">6.6. Thần kinh – Cơ xương khớp:</span>
            <div className="whitespace-pre-line pl-2">
              {resolveNormalText('exam.neuroMsk', exam.neuroMsk)}
            </div>
          </div>

          <div>
            <span className="font-bold">6.7. Các cơ quan / chuyên khoa khác:</span>
            <div className="whitespace-pre-line pl-2">
              {resolveNormalText('exam.otherSpecialties', exam.otherSpecialties)}
            </div>
          </div>

          {clinicalSignLines.length > 0 && (
            <div className="avoid-break">
              <span className="font-bold">Nghiệm pháp &amp; Dấu hiệu lâm sàng đã ghi nhận:</span>
              <ul className="mt-0.5 list-disc space-y-0.5 pl-6">
                {clinicalSignLines.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Mục chuyên khoa đặc thù tự động chèn đúng chỗ */}
          {specialty === 'ngoai' && (
            <div className="avoid-break mt-2 border-t border-gray-300 pt-1.5">
              <div className="font-bold">6.8. Khám &amp; theo dõi Ngoại khoa:</div>
              <div className="space-y-0.5 pl-2">
                <div>
                  <span className="font-semibold">- Chẩn đoán trước mổ:</span>{' '}
                  {displayOrDash(specialtyData.ngoai.preOpDiagnosis)}
                </div>
                <div>
                  <span className="font-semibold">- Tường trình phẫu thuật:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.ngoai.surgeryReport)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">- Hậu phẫu ngày thứ:</span>{' '}
                  {displayOrDash(specialtyData.ngoai.postOpDay)}
                </div>
                <div>
                  <span className="font-semibold">- Diễn tiến hậu phẫu:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.ngoai.postOpProgress)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">- Tình trạng vết mổ &amp; ống dẫn lưu:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.ngoai.woundAndDrain)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {specialty === 'san' && (
            <div className="avoid-break mt-2 border-t border-gray-300 pt-1.5">
              <div className="font-bold">6.8. Khám Sản phụ khoa:</div>
              <div className="mt-1 pl-2">
                <div className="mb-1 font-semibold">- Chỉ số PARA:</div>
                <table className="avoid-break mb-1.5 w-[320px] border-collapse border border-black text-center text-[11.5pt]">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-black px-2 py-0.5">Đủ tháng</th>
                      <th className="border border-black px-2 py-0.5">Thiếu tháng</th>
                      <th className="border border-black px-2 py-0.5">Sẩy / Hút</th>
                      <th className="border border-black px-2 py-0.5">Sống</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-black px-2 py-0.5 font-bold">
                        {displayOrDash(specialtyData.san.para.term, '0')}
                      </td>
                      <td className="border border-black px-2 py-0.5 font-bold">
                        {displayOrDash(specialtyData.san.para.preterm, '0')}
                      </td>
                      <td className="border border-black px-2 py-0.5 font-bold">
                        {displayOrDash(specialtyData.san.para.abortion, '0')}
                      </td>
                      <td className="border border-black px-2 py-0.5 font-bold">
                        {displayOrDash(specialtyData.san.para.living, '0')}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div className="space-y-0.5">
                  <div>
                    <span className="font-semibold">- Kinh cuối (LMP):</span>{' '}
                    {displayOrDash(specialtyData.san.lmp)} |{' '}
                    <span className="font-semibold">Tuổi thai:</span>{' '}
                    {displayOrDash(specialtyData.san.gestationalAge)} |{' '}
                    <span className="font-semibold">Ngày dự sinh (EDD):</span>{' '}
                    {displayOrDash(specialtyData.san.edd)}
                  </div>
                  <div>
                    <span className="font-semibold">- Tiền sử sản phụ khoa:</span>{' '}
                    <span className="whitespace-pre-line">
                      {displayOrDash(specialtyData.san.obgynHistory)}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold">- Khám thai:</span>{' '}
                    <span className="whitespace-pre-line">
                      {displayOrDash(specialtyData.san.fetalExam)}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold">- Khám âm đạo / cổ tử cung:</span>{' '}
                    <span className="whitespace-pre-line">
                      {displayOrDash(specialtyData.san.pelvicExam)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {specialty === 'nhi' && (
            <div className="avoid-break mt-2 border-t border-gray-300 pt-1.5">
              <div className="font-bold">6.8. Khám &amp; đánh giá Nhi khoa:</div>
              <div className="space-y-0.5 pl-2">
                <div>
                  <span className="font-semibold">- Tiền sử sản khoa – chu sinh:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.nhi.perinatalHistory)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">- Cân nặng lúc sinh:</span>{' '}
                  {displayOrDash(specialtyData.nhi.birthWeight)}
                </div>
                <div>
                  <span className="font-semibold">- Dinh dưỡng / bú mẹ:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.nhi.nutrition)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">- Tiêm chủng:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.nhi.immunization)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">- Phát triển tâm thần – vận động:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.nhi.psychomotor)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">- Đánh giá tăng trưởng:</span>{' '}
                  <span className="whitespace-pre-line">
                    {displayOrDash(specialtyData.nhi.growthAssessment)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {subspecialtySections.length > 0 && (
            <div className="mt-2 space-y-2 border-t border-gray-300 pt-1.5">
              <div className="font-bold">Khám chuyên khoa lẻ bổ sung:</div>
              {subspecialtySections.map((sec) => (
                <div key={sec.id} className="avoid-break pl-2">
                  <div className="font-bold italic">- {sec.title}:</div>
                  <div className="space-y-0.5 pl-3">
                    {sec.items.map((item, idx) => (
                      <div key={idx}>
                        <span className="font-semibold">{item.label}:</span>{' '}
                        <span className="whitespace-pre-line">{item.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. TÓM TẮT BỆNH ÁN */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">7. TÓM TẮT BỆNH ÁN</h2>
        <div className="whitespace-pre-line pl-2">{displayOrDash(summary)}</div>
      </section>

      {/* 8. ĐẶT VẤN ĐỀ */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">8. ĐẶT VẤN ĐỀ</h2>
        <div className="whitespace-pre-line pl-2">{displayOrDash(problemList)}</div>
      </section>

      {/* 9. CHẨN ĐOÁN SƠ BỘ */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">9. CHẨN ĐOÁN SƠ BỘ</h2>
        <div className="whitespace-pre-line pl-2">{displayOrDash(prelimDiagnosis)}</div>
      </section>

      {/* 10. CHẨN ĐOÁN PHÂN BIỆT */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">10. CHẨN ĐOÁN PHÂN BIỆT</h2>
        <div className="whitespace-pre-line pl-2">{displayOrDash(diffDiagnosis)}</div>
      </section>

      {/* 11. BIỆN LUẬN LÂM SÀNG */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">11. BIỆN LUẬN LÂM SÀNG</h2>
        <div className="whitespace-pre-line pl-2">{displayOrDash(clinicalReasoning)}</div>
      </section>

      {/* 12. ĐỀ NGHỊ CẬN LÂM SÀNG */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">12. ĐỀ NGHỊ CẬN LÂM SÀNG</h2>
        <div className="space-y-1 pl-2">
          <div>
            <span className="font-bold">12.1. Xét nghiệm máu &amp; nước tiểu:</span>
            <div className="whitespace-pre-line pl-2">{displayOrDash(proposedLabs.bloodUrine)}</div>
          </div>
          <div>
            <span className="font-bold">12.2. Chẩn đoán hình ảnh:</span>
            <div className="whitespace-pre-line pl-2">{displayOrDash(proposedLabs.imaging)}</div>
          </div>
          <div>
            <span className="font-bold">12.3. Thăm dò chức năng &amp; CLS khác:</span>
            <div className="whitespace-pre-line pl-2">{displayOrDash(proposedLabs.functional)}</div>
          </div>
        </div>
      </section>

      {/* 13. KẾT QUẢ CẬN LÂM SÀNG */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">13. KẾT QUẢ CẬN LÂM SÀNG</h2>
        <div className="pl-2">
          {labResults.tables.length > 0 && (
            <div className="mb-2">
              <h3 className="mb-1 font-bold">13.1. Kết quả xét nghiệm:</h3>
              {labResults.tables.map((table) => (
                <LabTablePreview key={table.id} table={table} />
              ))}
            </div>
          )}

          {labResults.imagingItems.length > 0 && (
            <div className="mb-2">
              <h3 className="mb-1 font-bold">13.2. Chẩn đoán hình ảnh &amp; Thăm dò chức năng:</h3>
              {labResults.imagingItems.map((item) => (
                <ImagingPreviewCard key={item.id} item={item} isPrintMode={isPrintMode} />
              ))}
            </div>
          )}

          {labResults.tables.length === 0 && labResults.imagingItems.length === 0 && (
            <div className="italic text-gray-500">Chưa có kết quả cận lâm sàng.</div>
          )}

          {hasText(labResults.summaryNote) && (
            <div className="mt-1">
              <span className="font-bold">Nhận xét chung cận lâm sàng:</span>
              <div className="whitespace-pre-line pl-2">{labResults.summaryNote}</div>
            </div>
          )}
        </div>
      </section>

      {/* 14. CHẨN ĐOÁN XÁC ĐỊNH */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">14. CHẨN ĐOÁN XÁC ĐỊNH</h2>
        <div className="space-y-1 pl-2">
          <div>
            <span className="font-bold">- Bệnh chính:</span>{' '}
            <span className="whitespace-pre-line">{displayOrDash(finalDiagnosis.primary)}</span>
          </div>
          {hasText(finalDiagnosis.secondary) && (
            <div>
              <span className="font-bold">- Bệnh kèm / Biến chứng:</span>{' '}
              <span className="whitespace-pre-line">{finalDiagnosis.secondary}</span>
            </div>
          )}
          {(hasText(finalDiagnosis.icdCode) ||
            (finalDiagnosis.icdItems && finalDiagnosis.icdItems.length > 0)) && (
            <div>
              <span className="font-bold">- Mã ICD-10 (QĐ 4469/QĐ-BYT):</span>{' '}
              {hasText(finalDiagnosis.icdCode) && (
                <span className="whitespace-pre-line font-semibold">{finalDiagnosis.icdCode}</span>
              )}
              {finalDiagnosis.icdItems && finalDiagnosis.icdItems.length > 0 && (
                <ul className="mt-0.5 list-disc space-y-0.5 pl-6 text-[12pt]">
                  {finalDiagnosis.icdItems.map((item, idx) => (
                    <li key={`${item.code}-${idx}`}>
                      <span className="font-bold">{item.code}</span>
                      {hasText(item.name) ? ` — ${item.name}` : ''}{' '}
                      <span className="italic text-gray-700">
                        ({item.role === 'primary' ? 'Bệnh chính' : 'Bệnh kèm'})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 15. ĐIỀU TRỊ */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">15. ĐIỀU TRỊ</h2>
        <div className="space-y-1 pl-2">
          <div>
            <span className="font-bold">15.1. Nguyên tắc điều trị:</span>
            <div className="whitespace-pre-line pl-2">{displayOrDash(treatment.principles)}</div>
          </div>
          <div>
            <span className="font-bold">15.2. Điều trị cụ thể (thuốc / thủ thuật):</span>
            <div className="whitespace-pre-line pl-2">{displayOrDash(treatment.specificDrugs)}</div>
          </div>
          <div>
            <span className="font-bold">15.3. Chăm sóc &amp; Dinh dưỡng:</span>
            <div className="whitespace-pre-line pl-2">{displayOrDash(treatment.careNutrition)}</div>
          </div>
          <div>
            <span className="font-bold">15.4. Phục hồi chức năng:</span>
            <div className="whitespace-pre-line pl-2">{displayOrDash(treatment.rehab)}</div>
          </div>
        </div>
      </section>

      {/* 16. TIÊN LƯỢNG */}
      <section className="mb-3">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">16. TIÊN LƯỢNG</h2>
        <div className="space-y-1 pl-2">
          <div>
            <span className="font-bold">- Tiên lượng gần:</span>{' '}
            <span className="whitespace-pre-line">{displayOrDash(prognosis.near)}</span>
          </div>
          <div>
            <span className="font-bold">- Tiên lượng xa:</span>{' '}
            <span className="whitespace-pre-line">{displayOrDash(prognosis.far)}</span>
          </div>
        </div>
      </section>

      {/* 17. DỰ PHÒNG */}
      <section className="mb-2">
        <h2 className="mb-1 text-[13pt] font-bold uppercase">
          17. DỰ PHÒNG &amp; GIÁO DỤC SỨC KHỎE
        </h2>
        <div className="whitespace-pre-line pl-2">{displayOrDash(prevention)}</div>
      </section>
    </article>
  );
};

export const A4Preview: React.FC<A4PreviewProps> = ({
  record,
  isPrintMode = false,
  zoomScale = 1,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sheetMeasureRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(A4_WIDTH_PX);
  const [sheetHeight, setSheetHeight] = useState<number>(1123);

  useEffect(() => {
    if (isPrintMode) return;
    const containerEl = containerRef.current;
    const sheetEl = sheetMeasureRef.current;
    if (!containerEl && !sheetEl) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === containerEl) {
          setContainerWidth(entry.contentRect.width);
        } else if (entry.target === sheetEl) {
          setSheetHeight(entry.contentRect.height);
        }
      }
    });

    if (containerEl) {
      setContainerWidth(containerEl.clientWidth);
      observer.observe(containerEl);
    }
    if (sheetEl) {
      setSheetHeight(sheetEl.offsetHeight);
      observer.observe(sheetEl);
    }

    return () => observer.disconnect();
  }, [isPrintMode]);

  if (isPrintMode) {
    return <A4SheetContent record={record} isPrintMode={true} />;
  }

  const availableWidth = Math.max(240, containerWidth - 24);
  const fitScale = Math.min(1, availableWidth / A4_WIDTH_PX);
  const effectiveScale = Math.max(0.25, Math.min(2, fitScale * zoomScale));
  const scaledWidth = Math.round(A4_WIDTH_PX * effectiveScale);
  const scaledHeight = Math.round(sheetHeight * effectiveScale);

  return (
    <div
      ref={containerRef}
      className="h-full w-full overflow-auto rounded-2xl bg-[#E2E8F0] p-3 transition-colors dark:bg-[#0F172A]"
    >
      <div
        className="mx-auto"
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
        }}
      >
        <div
          ref={sheetMeasureRef}
          style={{
            width: `${A4_WIDTH_PX}px`,
            transform: `scale(${effectiveScale})`,
            transformOrigin: 'top left',
          }}
        >
          <A4SheetContent record={record} isPrintMode={false} />
        </div>
      </div>
    </div>
  );
};

export default A4Preview;
