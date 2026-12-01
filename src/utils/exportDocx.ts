import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  LineRuleType,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableBorders,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlignTable,
  WidthType,
  type FileChild,
  type IBorderOptions,
  type IRunOptions,
  type ITableBordersOptions,
} from 'docx';
import { saveAs } from 'file-saver';
import { SPECIALTY_LABELS } from '../data/medicalData';
import type {
  ExportOptions,
  IcdItem,
  ImagingItem,
  LabRow,
  LabTable,
  MedicalRecord,
} from '../types/record';
import {
  calculateBmiAsia,
  evaluateLabValue,
  formatClinicalSignsSummary,
  formatSubspecialtySections,
  prepareExportRecord,
  resolveNormalText,
} from './clinical';
import { getImageDataUrl } from './storage';

// Thông số khổ giấy A4 & lề chuẩn văn bản hành chính / y khoa Việt Nam (twips)
const A4_WIDTH_TWIPS = 11906;
const A4_HEIGHT_TWIPS = 16838;
const MARGIN_LEFT_TWIPS = 1701; // 3 cm
const MARGIN_OTHER_TWIPS = 1134; // 2 cm
const CONTENT_WIDTH_TWIPS =
  A4_WIDTH_TWIPS - MARGIN_LEFT_TWIPS - MARGIN_OTHER_TWIPS; // 9071 twips

const FONT_NAME = 'Times New Roman';
const FONT_SIZE_BODY = 26; // 13pt (half-points)
const FONT_SIZE_TITLE = 32; // 16pt
const FONT_SIZE_SMALL = 22; // 11pt
const LINE_SPACING_1_3 = 312; // 1.3 * 240

const MAX_IMAGE_WIDTH_PX = 500;
const MAX_IMAGE_HEIGHT_PX = 640;

const BORDER_BLACK: IBorderOptions = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: '000000',
};

const BORDER_GRID: IBorderOptions = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: '334155',
};

const BORDER_DASHED: IBorderOptions = {
  style: BorderStyle.DASHED,
  size: 6,
  color: '64748B',
};

const TABLE_BORDERS_BLACK: ITableBordersOptions = {
  top: BORDER_BLACK,
  bottom: BORDER_BLACK,
  left: BORDER_BLACK,
  right: BORDER_BLACK,
  insideHorizontal: BORDER_BLACK,
  insideVertical: BORDER_BLACK,
};

const TABLE_BORDERS_GRID: ITableBordersOptions = {
  top: BORDER_GRID,
  bottom: BORDER_GRID,
  left: BORDER_GRID,
  right: BORDER_GRID,
  insideHorizontal: BORDER_GRID,
  insideVertical: BORDER_GRID,
};

const CELL_PADDING = {
  top: 70,
  bottom: 70,
  left: 110,
  right: 110,
};

function makeRun(
  text: string,
  options: Omit<IRunOptions, 'text'> = {}
): TextRun {
  return new TextRun({
    text,
    font: FONT_NAME,
    size: FONT_SIZE_BODY,
    color: '000000',
    ...options,
  });
}

function makeParagraph(
  children: TextRun[] | string,
  options: {
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spacingBefore?: number;
    spacingAfter?: number;
    indentLeft?: number;
    keepNext?: boolean;
  } = {}
): Paragraph {
  const runs =
    typeof children === 'string' ? [makeRun(children)] : children;

  return new Paragraph({
    children: runs,
    alignment: options.alignment,
    keepNext: options.keepNext,
    indent: options.indentLeft ? { left: options.indentLeft } : undefined,
    spacing: {
      before: options.spacingBefore ?? 0,
      after: options.spacingAfter ?? 60,
      line: LINE_SPACING_1_3,
      lineRule: LineRuleType.AUTO,
    },
  });
}

function sectionHeading(index: number, title: string): Paragraph {
  return makeParagraph(
    [makeRun(`${index}. ${title.toUpperCase()}`, { bold: true })],
    {
      spacingBefore: 180,
      spacingAfter: 70,
      keepNext: true,
    }
  );
}

function subHeading(title: string): Paragraph {
  return makeParagraph([makeRun(title, { bold: true })], {
    spacingBefore: 100,
    spacingAfter: 40,
    keepNext: true,
  });
}

function safeValue(value: string | undefined, fallback = 'Chưa ghi nhận'): string {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : fallback;
}

/**
 * Tách nội dung nhiều dòng thành các Paragraph giữ đúng cấu trúc xuống dòng.
 */
function multilineParagraphs(
  text: string | undefined,
  options: {
    fallback?: string;
    indentLeft?: number;
    prefixLabel?: string;
  } = {}
): Paragraph[] {
  const trimmed = text?.trim() ?? '';
  const fallback = options.fallback ?? 'Chưa ghi nhận';

  if (!trimmed) {
    if (options.prefixLabel) {
      return [
        makeParagraph(
          [
            makeRun(`${options.prefixLabel}: `, { bold: true }),
            makeRun(fallback, { italics: true, color: '475569' }),
          ],
          { indentLeft: options.indentLeft }
        ),
      ];
    }
    return [
      makeParagraph([makeRun(fallback, { italics: true, color: '475569' })], {
        indentLeft: options.indentLeft,
      }),
    ];
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0);

  if (options.prefixLabel) {
    if (lines.length === 1) {
      return [
        makeParagraph(
          [
            makeRun(`${options.prefixLabel}: `, { bold: true }),
            makeRun(lines[0]),
          ],
          { indentLeft: options.indentLeft }
        ),
      ];
    }
    return [
      makeParagraph([makeRun(`${options.prefixLabel}:`, { bold: true })], {
        indentLeft: options.indentLeft,
        spacingAfter: 30,
        keepNext: true,
      }),
      ...lines.map((line) =>
        makeParagraph(line, {
          indentLeft: (options.indentLeft ?? 0) + 240,
          spacingAfter: 45,
        })
      ),
    ];
  }

  return lines.map((line) =>
    makeParagraph(line, {
      indentLeft: options.indentLeft,
      spacingAfter: 50,
    })
  );
}

function bulletItem(
  label: string,
  value: string | undefined,
  fallback = 'Chưa ghi nhận'
): Paragraph[] {
  return multilineParagraphs(value, {
    fallback,
    indentLeft: 240,
    prefixLabel: `- ${label}`,
  });
}

function makeCell(
  paragraphs: Paragraph[],
  options: {
    widthTwips: number;
    columnSpan?: number;
    shadingFill?: string;
    verticalAlign?: (typeof VerticalAlignTable)[keyof typeof VerticalAlignTable];
  }
): TableCell {
  return new TableCell({
    children: paragraphs.length > 0 ? paragraphs : [makeParagraph('')],
    width: { size: options.widthTwips, type: WidthType.DXA },
    columnSpan: options.columnSpan,
    margins: CELL_PADDING,
    verticalAlign: options.verticalAlign ?? VerticalAlignTable.CENTER,
    shading: options.shadingFill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: options.shadingFill }
      : undefined,
  });
}

function buildHeaderTable(record: MedicalRecord): Table {
  const { header } = record;
  const schoolName = safeValue(
    header.school,
    'TRƯỜNG ĐẠI HỌC KHOA HỌC SỨC KHỎE'
  );
  const metaParts = [
    header.className?.trim() ? `Lớp: ${header.className.trim()}` : 'Lớp: ....',
    header.moduleName?.trim()
      ? `Module: ${header.moduleName.trim()}`
      : 'Module: ....',
    header.groupName?.trim() ? `Nhóm: ${header.groupName.trim()}` : 'Nhóm: ....',
  ].join(' — ');
  const studentLine = `SV: ${safeValue(header.studentName, '....................')}${
    header.studentId?.trim() ? ` — MSSV: ${header.studentId.trim()}` : ''
  }`;

  const leftColWidth = 6500;
  const rightColWidth = CONTENT_WIDTH_TWIPS - leftColWidth;

  return new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: [leftColWidth, rightColWidth],
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS_BLACK,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(
            [
              makeParagraph([makeRun(schoolName.toUpperCase(), { bold: true })], {
                spacingAfter: 30,
              }),
              makeParagraph(metaParts, { spacingAfter: 30 }),
              makeParagraph(studentLine, { spacingAfter: 20 }),
            ],
            { widthTwips: leftColWidth }
          ),
          makeCell(
            [
              makeParagraph(
                [
                  makeRun('Điểm: ', { bold: true }),
                  makeRun(header.score?.trim() || ''),
                ],
                { alignment: AlignmentType.CENTER, spacingAfter: 0 }
              ),
            ],
            {
              widthTwips: rightColWidth,
              verticalAlign: VerticalAlignTable.TOP,
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(
            [
              makeParagraph(
                [makeRun('Nhận xét của giảng viên:', { bold: true })],
                { spacingAfter: 260 }
              ),
            ],
            {
              widthTwips: CONTENT_WIDTH_TWIPS,
              columnSpan: 2,
              verticalAlign: VerticalAlignTable.TOP,
            }
          ),
        ],
      }),
    ],
  });
}

function buildAdminSection(record: MedicalRecord): FileChild[] {
  const { admin } = record;
  const colWidth = Math.floor(CONTENT_WIDTH_TWIPS / 2);
  const col2Width = CONTENT_WIDTH_TWIPS - colWidth;

  const birthAndAge = [
    admin.yearOfBirth?.trim() || '....',
    admin.age?.trim() ? `(${admin.age.trim()} tuổi)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const pairs: Array<[[string, string, boolean?], [string, string]]> = [
    [
      ['Họ và tên BN', safeValue(admin.fullName, '....................'), true],
      ['Giới tính', safeValue(admin.gender, '........')],
    ],
    [
      ['Năm sinh', birthAndAge],
      ['Dân tộc', safeValue(admin.ethnicity, '........')],
    ],
    [
      ['Nghề nghiệp', safeValue(admin.occupation, '....................')],
      ['Thuận tay', safeValue(admin.dominantHand, '........')],
    ],
    [
      ['Địa chỉ', safeValue(admin.address, '....................')],
      ['Khoa / Giường', safeValue(admin.departmentBed, '....................')],
    ],
    [
      ['Người liên hệ', safeValue(admin.contactPerson, '....................')],
      ['Mã hồ sơ', safeValue(admin.recordCode, '............')],
    ],
    [
      [
        'Ngày/giờ nhập viện',
        safeValue(admin.admissionDateTime, '....................'),
      ],
      [
        'Ngày/giờ làm bệnh án',
        safeValue(admin.examDateTime, '....................'),
      ],
    ],
  ];

  const rows = pairs.map(
    ([left, right]) =>
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(
            [
              makeParagraph(
                [
                  makeRun(`${left[0]}: `, { bold: true }),
                  makeRun(left[1], { bold: Boolean(left[2]) }),
                ],
                { spacingAfter: 25 }
              ),
            ],
            { widthTwips: colWidth, verticalAlign: VerticalAlignTable.TOP }
          ),
          makeCell(
            [
              makeParagraph(
                [
                  makeRun(`${right[0]}: `, { bold: true }),
                  makeRun(right[1]),
                ],
                { spacingAfter: 25 }
              ),
            ],
            { widthTwips: col2Width, verticalAlign: VerticalAlignTable.TOP }
          ),
        ],
      })
  );

  return [
    sectionHeading(1, 'Hành chính'),
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: [colWidth, col2Width],
      layout: TableLayoutType.FIXED,
      borders: TableBorders.NONE,
      rows,
    }),
  ];
}

function buildVitalsTable(record: MedicalRecord): Table {
  const { vitals } = record.exam;
  const bmiInfo = calculateBmiAsia(vitals.weight, vitals.height);

  const bpText =
    vitals.bpSystolic?.trim() || vitals.bpDiastolic?.trim()
      ? `${vitals.bpSystolic?.trim() || '...'} / ${
          vitals.bpDiastolic?.trim() || '...'
        } mmHg`
      : 'Chưa ghi nhận';

  const weightHeightText =
    vitals.weight?.trim() || vitals.height?.trim()
      ? `${vitals.weight?.trim() || '...'} kg / ${
          vitals.height?.trim() || '...'
        } cm`
      : 'Chưa ghi nhận';

  const bmiText = bmiInfo
    ? `${bmiInfo.bmiText} kg/m² (${bmiInfo.category})`
    : 'Chưa tính được';

  const wLabel = 1900;
  const wVal = Math.floor(CONTENT_WIDTH_TWIPS / 2) - wLabel;
  const wLabel2 = 1900;
  const wVal2 = CONTENT_WIDTH_TWIPS - wLabel - wVal - wLabel2;

  const vitalRows: Array<[string, string, string, string]> = [
    [
      'Tri giác',
      safeValue(vitals.consciousness),
      'Mạch',
      vitals.pulse?.trim() ? `${vitals.pulse.trim()} lần/phút` : 'Chưa ghi nhận',
    ],
    [
      'Huyết áp',
      bpText,
      'Nhiệt độ',
      vitals.temperature?.trim()
        ? `${vitals.temperature.trim()} °C`
        : 'Chưa ghi nhận',
    ],
    [
      'Nhịp thở',
      vitals.respRate?.trim()
        ? `${vitals.respRate.trim()} lần/phút`
        : 'Chưa ghi nhận',
      'SpO2',
      vitals.spo2?.trim() ? `${vitals.spo2.trim()} %` : 'Chưa ghi nhận',
    ],
    [
      'Cân nặng / Cao',
      weightHeightText,
      'BMI (IDI & WPRO)',
      bmiText,
    ],
  ];

  return new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: [wLabel, wVal, wLabel2, wVal2],
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS_GRID,
    rows: vitalRows.map(
      ([l1, v1, l2, v2]) =>
        new TableRow({
          cantSplit: true,
          children: [
            makeCell(
              [makeParagraph([makeRun(l1, { bold: true })], { spacingAfter: 20 })],
              { widthTwips: wLabel, shadingFill: 'F1F5F9' }
            ),
            makeCell([makeParagraph(v1, { spacingAfter: 20 })], {
              widthTwips: wVal,
            }),
            makeCell(
              [makeParagraph([makeRun(l2, { bold: true })], { spacingAfter: 20 })],
              { widthTwips: wLabel2, shadingFill: 'F1F5F9' }
            ),
            makeCell([makeParagraph(v2, { spacingAfter: 20 })], {
              widthTwips: wVal2,
            }),
          ],
        })
    ),
  });
}

function buildSpecialtyExamSection(record: MedicalRecord): FileChild[] {
  const { specialty, specialtyData } = record;
  if (specialty === 'noi') {
    return [];
  }

  if (specialty === 'ngoai') {
    const d = specialtyData.ngoai;
    return [
      subHeading('6.3. Khám & Ghi nhận Ngoại khoa'),
      ...bulletItem('Chẩn đoán trước mổ', d.preOpDiagnosis),
      ...bulletItem('Tường trình phẫu thuật / thủ thuật', d.surgeryReport),
      ...bulletItem('Hậu phẫu ngày thứ', d.postOpDay),
      ...bulletItem('Diễn tiến hậu phẫu', d.postOpProgress),
      ...bulletItem('Tình trạng vết mổ & ống dẫn lưu', d.woundAndDrain),
    ];
  }

  if (specialty === 'san') {
    const d = specialtyData.san;
    const paraCol = Math.floor(CONTENT_WIDTH_TWIPS / 4);
    const paraLast = CONTENT_WIDTH_TWIPS - paraCol * 3;
    const paraHeaders = [
      'Đủ tháng (T)',
      'Thiếu tháng (P)',
      'Sảy / Hút (A)',
      'Hiện sống (L)',
    ];
    const paraValues = [
      safeValue(d.para.term, '0'),
      safeValue(d.para.preterm, '0'),
      safeValue(d.para.abortion, '0'),
      safeValue(d.para.living, '0'),
    ];

    const paraTable = new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: [paraCol, paraCol, paraCol, paraLast],
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS_GRID,
      rows: [
        new TableRow({
          cantSplit: true,
          tableHeader: true,
          children: paraHeaders.map((label, idx) =>
            makeCell(
              [
                makeParagraph([makeRun(label, { bold: true })], {
                  alignment: AlignmentType.CENTER,
                  spacingAfter: 20,
                }),
              ],
              {
                widthTwips: idx === 3 ? paraLast : paraCol,
                shadingFill: 'EFF6FF',
              }
            )
          ),
        }),
        new TableRow({
          cantSplit: true,
          children: paraValues.map((val, idx) =>
            makeCell(
              [
                makeParagraph([makeRun(val, { bold: true })], {
                  alignment: AlignmentType.CENTER,
                  spacingAfter: 20,
                }),
              ],
              { widthTwips: idx === 3 ? paraLast : paraCol }
            )
          ),
        }),
      ],
    });

    return [
      subHeading('6.3. Khám & Ghi nhận Sản phụ khoa'),
      makeParagraph([makeRun('Bảng tiền căn sản khoa (PARA):', { bold: true })], {
        indentLeft: 240,
        spacingAfter: 40,
        keepNext: true,
      }),
      paraTable,
      ...bulletItem('Ngày kinh cuối (LMP)', d.lmp),
      ...bulletItem('Tuổi thai', d.gestationalAge),
      ...bulletItem('Ngày dự sinh (EDD)', d.edd),
      ...bulletItem('Tiền căn sản phụ khoa', d.obgynHistory),
      ...bulletItem('Khám thai / Bụng sản', d.fetalExam),
      ...bulletItem('Khám âm đạo / Khung chậu', d.pelvicExam),
    ];
  }

  if (specialty === 'nhi') {
    // Nhi khoa
    const d = specialtyData.nhi;
    return [
      subHeading('6.3. Khám & Ghi nhận Nhi khoa'),
      ...bulletItem('Tiền căn sản khoa / Chu sinh', d.perinatalHistory),
      ...bulletItem('Cân nặng lúc sinh', d.birthWeight),
      ...bulletItem('Dinh dưỡng', d.nutrition),
      ...bulletItem('Tiêm chủng', d.immunization),
      ...bulletItem('Phát triển tâm thần – vận động', d.psychomotor),
      ...bulletItem('Đánh giá tăng trưởng', d.growthAssessment),
    ];
  }

  return [];
}

function buildClinicalSignsSection(record: MedicalRecord): FileChild[] {
  const lines = formatClinicalSignsSummary(record.exam.clinicalSigns);
  if (lines.length === 0) {
    return [];
  }

  return [
    subHeading('Nghiệm pháp & Dấu hiệu lâm sàng'),
    ...lines.map((line) => {
      const sepIdx = line.indexOf(': ');
      if (sepIdx > 0) {
        const label = line.slice(0, sepIdx);
        const value = line.slice(sepIdx + 2);
        return makeParagraph(
          [makeRun(`- ${label}: `, { bold: true }), makeRun(value)],
          { indentLeft: 240, spacingAfter: 45 }
        );
      }
      return makeParagraph([makeRun(`- ${line}`)], {
        indentLeft: 240,
        spacingAfter: 45,
      });
    }),
  ];
}

function buildSubspecialtyExamSection(record: MedicalRecord): FileChild[] {
  const sections = formatSubspecialtySections(record);
  if (sections.length === 0) {
    return [];
  }

  const elements: FileChild[] = [subHeading('Khám chuyên khoa lẻ')];
  for (const section of sections) {
    elements.push(
      makeParagraph([makeRun(section.title, { bold: true })], {
        indentLeft: 240,
        spacingBefore: 70,
        spacingAfter: 35,
        keepNext: true,
      })
    );
    for (const item of section.items) {
      elements.push(
        ...multilineParagraphs(item.text, {
          indentLeft: 360,
          prefixLabel: `- ${item.label}`,
        })
      );
    }
  }

  return elements;
}

function buildIcdItemsElements(icdItems?: IcdItem[]): FileChild[] {
  if (!icdItems || icdItems.length === 0) {
    return [];
  }

  const validItems = icdItems.filter(
    (item) => item.code?.trim() || item.name?.trim()
  );
  if (validItems.length === 0) {
    return [];
  }

  const elements: FileChild[] = [
    makeParagraph(
      [makeRun('Danh mục mã ICD-10 (QĐ 4469/QĐ-BYT):', { bold: true })],
      { spacingBefore: 40, spacingAfter: 35, keepNext: true }
    ),
  ];

  for (const item of validItems) {
    const roleLabel = item.role === 'primary' ? 'Bệnh chính' : 'Bệnh kèm';
    const codeText = item.code?.trim() || '—';
    const nameText = item.name?.trim() || '';
    elements.push(
      makeParagraph(
        [
          makeRun(`- [${roleLabel}] `),
          makeRun(codeText, { bold: true }),
          ...(nameText ? [makeRun(` – ${nameText}`)] : []),
        ],
        { indentLeft: 240, spacingAfter: 40 }
      )
    );
  }

  return elements;
}

function buildLabResultCell(
  row: LabRow,
  widthTwips: number
): TableCell {
  const rawVal = row.value?.trim() ?? '';
  if (!rawVal) {
    return makeCell(
      [
        makeParagraph([makeRun('..........', { color: '64748B' })], {
          alignment: AlignmentType.CENTER,
          spacingAfter: 20,
        }),
      ],
      { widthTwips }
    );
  }

  const { alignment, flag } = evaluateLabValue(rawVal, row.reference ?? '');
  const alreadyFlagged = /\((L|H)\)\s*$/i.test(rawVal);

  let docxAlignment: (typeof AlignmentType)[keyof typeof AlignmentType] =
    AlignmentType.CENTER;
  let color = '000000';
  let bold = false;
  let display = rawVal;

  if (alignment === 'left' || flag === 'L') {
    docxAlignment = AlignmentType.LEFT;
    color = '1D4ED8';
    bold = true;
    if (!alreadyFlagged) {
      display = `${rawVal} (L)`;
    }
  } else if (alignment === 'right' || flag === 'H') {
    docxAlignment = AlignmentType.RIGHT;
    color = 'DC2626';
    bold = true;
    if (!alreadyFlagged) {
      display = `${rawVal} (H)`;
    }
  }

  return makeCell(
    [
      makeParagraph([makeRun(display, { color, bold })], {
        alignment: docxAlignment,
        spacingAfter: 20,
      }),
    ],
    { widthTwips }
  );
}

function buildLabTableElement(labTable: LabTable): FileChild[] {
  const elements: FileChild[] = [];
  elements.push(
    makeParagraph(
      [
        makeRun(labTable.title || 'Bảng xét nghiệm', { bold: true }),
        ...(labTable.subtitle?.trim()
          ? [makeRun(` (${labTable.subtitle.trim()})`, { italics: true })]
          : []),
      ],
      { spacingBefore: 80, spacingAfter: 40, keepNext: true }
    )
  );

  if (labTable.rows.length === 0) {
    elements.push(
      makeParagraph(
        [makeRun('Chưa có chỉ số xét nghiệm.', { italics: true, color: '475569' })],
        { indentLeft: 240 }
      )
    );
    return elements;
  }

  // 5 cột tổng = 9071 twips
  const colWidths = [2540, 1633, 1270, 1995, 1633];
  const headers = [
    'Chỉ số',
    'Kết quả',
    'Đơn vị',
    'Trị số tham chiếu',
    'Nhận định',
  ];

  const headerRow = new TableRow({
    cantSplit: true,
    tableHeader: true,
    children: headers.map((title, index) =>
      makeCell(
        [
          makeParagraph([makeRun(title, { bold: true })], {
            alignment:
              index === 0 || index === 4
                ? AlignmentType.LEFT
                : AlignmentType.CENTER,
            spacingAfter: 20,
          }),
        ],
        { widthTwips: colWidths[index], shadingFill: 'EFF6FF' }
      )
    ),
  });

  const dataRows = labTable.rows.map(
    (row) =>
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(
            [makeParagraph(row.name?.trim() || '..........', { spacingAfter: 20 })],
            { widthTwips: colWidths[0] }
          ),
          buildLabResultCell(row, colWidths[1]),
          makeCell(
            [
              makeParagraph(row.unit?.trim() || '—', {
                alignment: AlignmentType.CENTER,
                spacingAfter: 20,
              }),
            ],
            { widthTwips: colWidths[2] }
          ),
          makeCell(
            [
              makeParagraph(row.reference?.trim() || '—', {
                alignment: AlignmentType.CENTER,
                spacingAfter: 20,
              }),
            ],
            { widthTwips: colWidths[3] }
          ),
          makeCell(
            [makeParagraph(row.note?.trim() || '', { spacingAfter: 20 })],
            { widthTwips: colWidths[4] }
          ),
        ],
      })
  );

  elements.push(
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: colWidths,
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS_GRID,
      rows: [headerRow, ...dataRows],
    })
  );

  return elements;
}

interface LoadedDocxImage {
  data: Uint8Array;
  type: 'png' | 'jpg';
  width: number;
  height: number;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function loadHtmlImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể giải mã hình ảnh'));
    img.src = dataUrl;
  });
}

function scaleDimensions(
  naturalWidth: number,
  naturalHeight: number
): { width: number; height: number } {
  const safeW = naturalWidth > 0 ? naturalWidth : 400;
  const safeH = naturalHeight > 0 ? naturalHeight : 300;
  let width = safeW;
  let height = safeH;

  if (width > MAX_IMAGE_WIDTH_PX) {
    height = Math.round(height * (MAX_IMAGE_WIDTH_PX / width));
    width = MAX_IMAGE_WIDTH_PX;
  }
  if (height > MAX_IMAGE_HEIGHT_PX) {
    width = Math.round(width * (MAX_IMAGE_HEIGHT_PX / height));
    height = MAX_IMAGE_HEIGHT_PX;
  }
  return {
    width: Math.max(1, width),
    height: Math.max(1, height),
  };
}

async function loadImageForDocx(dataUrl: string): Promise<LoadedDocxImage | null> {
  try {
    const img = await loadHtmlImage(dataUrl);
    const { width, height } = scaleDimensions(
      img.naturalWidth,
      img.naturalHeight
    );

    const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUrl);
    if (match) {
      const mime = match[1].toLowerCase();
      const base64Body = match[2];
      if (mime === 'image/png') {
        return {
          data: base64ToUint8Array(base64Body),
          type: 'png',
          width,
          height,
        };
      }
      if (mime === 'image/jpeg' || mime === 'image/jpg') {
        return {
          data: base64ToUint8Array(base64Body),
          type: 'jpg',
          width,
          height,
        };
      }
    }

    // Chuyển đổi các định dạng khác (webp, svg...) sang PNG qua canvas để tương thích hoàn toàn với docx
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || width;
    canvas.height = img.naturalHeight || height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    ctx.drawImage(img, 0, 0);
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngBase64 = pngDataUrl.split(',')[1] ?? '';
    return {
      data: base64ToUint8Array(pngBase64),
      type: 'png',
      width,
      height,
    };
  } catch {
    return null;
  }
}

function buildPendingImagePlaceholder(caption?: string): Table {
  const placeholderBorder: ITableBordersOptions = {
    top: BORDER_DASHED,
    bottom: BORDER_DASHED,
    left: BORDER_DASHED,
    right: BORDER_DASHED,
  };

  const lines: Paragraph[] = [
    makeParagraph(
      [
        makeRun('[Chừa trống — Dán/bổ sung hình ảnh cận lâm sàng sau]', {
          italics: true,
          color: '64748B',
        }),
      ],
      {
        alignment: AlignmentType.CENTER,
        spacingBefore: 220,
        spacingAfter: caption?.trim() ? 60 : 220,
      }
    ),
  ];

  if (caption?.trim()) {
    lines.push(
      makeParagraph(
        [
          makeRun(`Chú thích dự kiến: ${caption.trim()}`, {
            italics: true,
            size: FONT_SIZE_SMALL,
            color: '64748B',
          }),
        ],
        {
          alignment: AlignmentType.CENTER,
          spacingAfter: 180,
        }
      )
    );
  }

  return new Table({
    width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: [CONTENT_WIDTH_TWIPS],
    layout: TableLayoutType.FIXED,
    borders: placeholderBorder,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(lines, {
            widthTwips: CONTENT_WIDTH_TWIPS,
            shadingFill: 'F8FAFC',
          }),
        ],
      }),
    ],
  });
}

async function buildImagingItemElements(
  item: ImagingItem,
  options: ExportOptions
): Promise<FileChild[]> {
  const elements: FileChild[] = [];
  const headerText = `- ${item.modality || 'CLS'}: ${safeValue(
    item.title,
    'Chưa đặt tên'
  )}${item.date?.trim() ? ` (${item.date.trim()})` : ''}`;

  elements.push(
    makeParagraph([makeRun(headerText, { bold: true })], {
      indentLeft: 240,
      spacingBefore: 60,
      spacingAfter: 30,
      keepNext: true,
    })
  );

  if (item.resultText?.trim()) {
    elements.push(
      ...multilineParagraphs(item.resultText, { indentLeft: 420 })
    );
  } else if (options.emptyLabBehavior === 'keep-blank') {
    elements.push(
      makeParagraph(
        [
          makeRun(
            'Kết quả: ............................................................',
            { color: '64748B' }
          ),
        ],
        { indentLeft: 420 }
      )
    );
  }

  if (options.includeImages && item.imageId) {
    const dataUrl = await getImageDataUrl(item.imageId);
    if (dataUrl) {
      const loaded = await loadImageForDocx(dataUrl);
      if (loaded) {
        elements.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: Boolean(item.caption?.trim()),
            spacing: { before: 80, after: item.caption?.trim() ? 40 : 100 },
            children: [
              new ImageRun({
                type: loaded.type,
                data: loaded.data,
                transformation: {
                  width: loaded.width,
                  height: loaded.height,
                },
              }),
            ],
          })
        );

        if (item.caption?.trim()) {
          elements.push(
            makeParagraph(
              [
                makeRun(item.caption.trim(), {
                  italics: true,
                  size: FONT_SIZE_SMALL,
                  color: '334155',
                }),
              ],
              { alignment: AlignmentType.CENTER, spacingAfter: 100 }
            )
          );
        }
        return elements;
      }
    }
  }

  if (
    options.emptyLabBehavior === 'keep-blank' &&
    !item.imageId &&
    item.pendingImage
  ) {
    elements.push(buildPendingImagePlaceholder(item.caption));
    elements.push(makeParagraph('', { spacingAfter: 40 }));
  }

  return elements;
}

async function buildLabResultsSection(
  record: MedicalRecord,
  options: ExportOptions
): Promise<FileChild[]> {
  const elements: FileChild[] = [sectionHeading(13, 'Kết quả cận lâm sàng')];
  const { tables, imagingItems, summaryNote } = record.labResults;

  // 13.1 Bảng xét nghiệm
  const visibleTables =
    options.emptyLabBehavior === 'skip-empty'
      ? tables.filter((t) => t.rows.length > 0)
      : tables;

  if (visibleTables.length > 0) {
    elements.push(subHeading('13.1. Xét nghiệm huyết học, sinh hóa, nước tiểu'));
    for (const table of visibleTables) {
      elements.push(...buildLabTableElement(table));
    }
  }

  // 13.2 Chẩn đoán hình ảnh & Thăm dò chức năng
  if (imagingItems.length > 0) {
    elements.push(subHeading('13.2. Chẩn đoán hình ảnh & Thăm dò chức năng'));
    for (const item of imagingItems) {
      elements.push(...(await buildImagingItemElements(item, options)));
    }
  }

  if (visibleTables.length === 0 && imagingItems.length === 0) {
    elements.push(
      makeParagraph([
        makeRun('Chưa ghi nhận kết quả cận lâm sàng.', {
          italics: true,
          color: '475569',
        }),
      ])
    );
  }

  if (summaryNote?.trim()) {
    elements.push(
      ...multilineParagraphs(summaryNote, {
        prefixLabel: 'Nhận xét chung cận lâm sàng',
      })
    );
  }

  return elements;
}

/**
 * Tạo tên file chuẩn cho xuất Word (.docx) hoặc Google Docs.
 */
export function buildExportFileName(
  record: MedicalRecord,
  extension?: 'docx'
): string {
  const specialtyText = SPECIALTY_LABELS[record.specialty] || 'Y khoa';
  const rawName = record.admin.fullName?.trim() || 'Chua_ro_ten';
  const cleanName = rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const cleanSpec = specialtyText
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const datePart = new Date().toISOString().slice(0, 10);
  const baseName = `Benh_an_${cleanSpec}_${cleanName || 'BN'}_${datePart}`;
  return extension ? `${baseName}.${extension}` : baseName;
}

/**
 * Đóng gói bệnh án thành Blob `.docx` chuẩn A4 ĐH KHSK.
 */
export async function buildRecordDocxBlob(
  record: MedicalRecord,
  options: ExportOptions
): Promise<Blob> {
  const prepared = prepareExportRecord(record, options);
  const specialtyTitle = (
    SPECIALTY_LABELS[prepared.specialty] || 'NỘI KHOA'
  ).toUpperCase();

  const children: FileChild[] = [
    buildHeaderTable(prepared),
    makeParagraph(
      [makeRun(`BỆNH ÁN ${specialtyTitle}`, { bold: true, size: FONT_SIZE_TITLE })],
      {
        alignment: AlignmentType.CENTER,
        spacingBefore: 200,
        spacingAfter: 120,
        keepNext: true,
      }
    ),

    // 1. Hành chính
    ...buildAdminSection(prepared),

    // 2. Lý do vào viện
    sectionHeading(2, 'Lý do vào viện'),
    ...multilineParagraphs(
      prepared.chiefComplaint.reason?.trim()
        ? `${prepared.chiefComplaint.reason.trim()}${
            prepared.chiefComplaint.illnessDay?.trim()
              ? ` (ngày thứ ${prepared.chiefComplaint.illnessDay.trim()} của bệnh)`
              : ''
          }`
        : ''
    ),

    // 3. Bệnh sử
    sectionHeading(3, 'Bệnh sử'),
    ...multilineParagraphs(prepared.history.onsetToAdmission, {
      prefixLabel: 'Diễn tiến trước nhập viện',
    }),
    ...multilineParagraphs(prepared.history.admissionStatus, {
      prefixLabel: 'Tình trạng lúc nhập viện',
    }),
    ...multilineParagraphs(prepared.history.hospitalProgression, {
      prefixLabel: 'Diễn tiến nằm viện',
    }),

    // 4. Tiền căn
    sectionHeading(4, 'Tiền căn'),
    subHeading('4.1. Bản thân'),
    ...bulletItem(
      'Nội khoa',
      resolveNormalText('pastHistory.medical', prepared.pastHistory.medical)
    ),
    ...bulletItem(
      'Ngoại khoa',
      resolveNormalText('pastHistory.surgical', prepared.pastHistory.surgical)
    ),
    ...bulletItem(
      'Dị ứng',
      resolveNormalText('pastHistory.allergy', prepared.pastHistory.allergy)
    ),
    ...bulletItem(
      'Thói quen sinh hoạt',
      resolveNormalText('pastHistory.habits', prepared.pastHistory.habits)
    ),
    ...multilineParagraphs(
      resolveNormalText('pastHistory.family', prepared.pastHistory.family),
      {
        prefixLabel: '4.2. Gia đình',
      }
    ),
    ...multilineParagraphs(
      resolveNormalText(
        'pastHistory.epidemiology',
        prepared.pastHistory.epidemiology
      ),
      {
        prefixLabel: '4.3. Dịch tễ & hoàn cảnh xã hội',
      }
    ),

    // 5. Lược qua các hệ cơ quan
    sectionHeading(
      5,
      `Lược qua các hệ cơ quan${
        prepared.reviewOfSystems.dateLabel?.trim()
          ? ` (${prepared.reviewOfSystems.dateLabel.trim()})`
          : ''
      }`
    ),
    ...bulletItem(
      'Toàn thân',
      resolveNormalText(
        'reviewOfSystems.general',
        prepared.reviewOfSystems.general
      )
    ),
    ...bulletItem(
      'Thần kinh',
      resolveNormalText('reviewOfSystems.neuro', prepared.reviewOfSystems.neuro)
    ),
    ...bulletItem(
      'Tim mạch',
      resolveNormalText(
        'reviewOfSystems.cardio',
        prepared.reviewOfSystems.cardio
      )
    ),
    ...bulletItem(
      'Hô hấp',
      resolveNormalText(
        'reviewOfSystems.respiratory',
        prepared.reviewOfSystems.respiratory
      )
    ),
    ...bulletItem(
      'Tiêu hóa',
      resolveNormalText('reviewOfSystems.gi', prepared.reviewOfSystems.gi)
    ),
    ...bulletItem(
      'Tiết niệu',
      resolveNormalText('reviewOfSystems.uro', prepared.reviewOfSystems.uro)
    ),
    ...bulletItem(
      'Cơ xương khớp',
      resolveNormalText(
        'reviewOfSystems.musculoskeletal',
        prepared.reviewOfSystems.musculoskeletal
      )
    ),

    // 6. Khám lâm sàng
    sectionHeading(
      6,
      `Khám lâm sàng${
        prepared.exam.examDateTime?.trim()
          ? ` (${prepared.exam.examDateTime.trim()})`
          : ''
      }`
    ),
    subHeading('6.1. Khám tổng quát & Dấu hiệu sinh tồn'),
    ...multilineParagraphs(
      resolveNormalText('exam.generalNote', prepared.exam.generalNote)
    ),
    buildVitalsTable(prepared),
    makeParagraph('', { spacingAfter: 40 }),
    subHeading('6.2. Khám các cơ quan'),
    ...bulletItem(
      'Đầu – mặt – cổ',
      resolveNormalText('exam.headNeck', prepared.exam.headNeck)
    ),
    ...bulletItem(
      'Ngực – Tim mạch',
      resolveNormalText('exam.chestHeart', prepared.exam.chestHeart)
    ),
    ...bulletItem(
      'Hô hấp – Phổi',
      resolveNormalText('exam.chestLung', prepared.exam.chestLung)
    ),
    ...bulletItem(
      'Bụng',
      resolveNormalText('exam.abdomen', prepared.exam.abdomen)
    ),
    ...bulletItem(
      'Thận – Tiết niệu',
      resolveNormalText('exam.kidneyUro', prepared.exam.kidneyUro)
    ),
    ...bulletItem(
      'Thần kinh – Cơ xương khớp',
      resolveNormalText('exam.neuroMsk', prepared.exam.neuroMsk)
    ),
    ...bulletItem(
      'Chuyên khoa khác',
      resolveNormalText('exam.otherSpecialties', prepared.exam.otherSpecialties)
    ),
    ...buildClinicalSignsSection(prepared),
    ...buildSubspecialtyExamSection(prepared),
    ...buildSpecialtyExamSection(prepared),

    // 7. Tóm tắt bệnh án
    sectionHeading(7, 'Tóm tắt bệnh án'),
    ...multilineParagraphs(prepared.summary),

    // 8. Đặt vấn đề
    sectionHeading(8, 'Đặt vấn đề'),
    ...multilineParagraphs(prepared.problemList),

    // 9. Chẩn đoán sơ bộ
    sectionHeading(9, 'Chẩn đoán sơ bộ'),
    ...multilineParagraphs(prepared.prelimDiagnosis),

    // 10. Chẩn đoán phân biệt
    sectionHeading(10, 'Chẩn đoán phân biệt'),
    ...multilineParagraphs(prepared.diffDiagnosis),

    // 11. Biện luận lâm sàng
    sectionHeading(11, 'Biện luận lâm sàng'),
    ...multilineParagraphs(prepared.clinicalReasoning),

    // 12. Đề nghị cận lâm sàng
    sectionHeading(12, 'Đề nghị cận lâm sàng'),
    ...bulletItem('Chẩn đoán hình ảnh', prepared.proposedLabs.imaging),
    ...bulletItem('Xét nghiệm máu & nước tiểu', prepared.proposedLabs.bloodUrine),
    ...bulletItem('Thăm dò chức năng', prepared.proposedLabs.functional),

    // 13. Kết quả cận lâm sàng
    ...(await buildLabResultsSection(prepared, options)),

    // 14. Chẩn đoán xác định
    sectionHeading(14, 'Chẩn đoán xác định'),
    ...multilineParagraphs(prepared.finalDiagnosis.primary, {
      prefixLabel: 'Bệnh chính',
    }),
    ...multilineParagraphs(prepared.finalDiagnosis.secondary, {
      prefixLabel: 'Bệnh kèm theo / Biến chứng',
    }),
    ...multilineParagraphs(prepared.finalDiagnosis.icdCode, {
      prefixLabel: 'Mã ICD-10 / ICD-11',
    }),
    ...buildIcdItemsElements(prepared.finalDiagnosis.icdItems),

    // 15. Điều trị
    sectionHeading(15, 'Điều trị'),
    ...multilineParagraphs(prepared.treatment.principles, {
      prefixLabel: '15.1. Nguyên tắc điều trị',
    }),
    ...multilineParagraphs(prepared.treatment.specificDrugs, {
      prefixLabel: '15.2. Điều trị cụ thể',
    }),
    ...multilineParagraphs(prepared.treatment.careNutrition, {
      prefixLabel: '15.3. Chăm sóc & Dinh dưỡng',
    }),
    ...multilineParagraphs(prepared.treatment.rehab, {
      prefixLabel: '15.4. Phục hồi chức năng',
    }),

    // 16. Tiên lượng
    sectionHeading(16, 'Tiên lượng'),
    ...multilineParagraphs(prepared.prognosis.near, {
      prefixLabel: 'Tiên lượng gần',
    }),
    ...multilineParagraphs(prepared.prognosis.far, {
      prefixLabel: 'Tiên lượng xa',
    }),

    // 17. Dự phòng & Giáo dục sức khỏe
    sectionHeading(17, 'Dự phòng & Giáo dục sức khỏe'),
    ...multilineParagraphs(prepared.prevention),
  ];

  const doc = new Document({
    title: prepared.title || `Bệnh án ${specialtyTitle}`,
    creator: prepared.header.studentName || 'Sinh viên Y khoa',
    description: 'Bệnh án y khoa chuẩn ĐH KHSK',
    styles: {
      default: {
        document: {
          run: {
            font: FONT_NAME,
            size: FONT_SIZE_BODY,
            color: '000000',
          },
          paragraph: {
            spacing: {
              line: LINE_SPACING_1_3,
              lineRule: LineRuleType.AUTO,
              after: 60,
            },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_WIDTH_TWIPS,
              height: A4_HEIGHT_TWIPS,
            },
            margin: {
              top: MARGIN_OTHER_TWIPS,
              right: MARGIN_OTHER_TWIPS,
              bottom: MARGIN_OTHER_TWIPS,
              left: MARGIN_LEFT_TWIPS,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'Trang ',
                    font: FONT_NAME,
                    size: 20,
                    color: '64748B',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT_NAME,
                    size: 20,
                    color: '64748B',
                  }),
                  new TextRun({
                    text: ' / ',
                    font: FONT_NAME,
                    size: 20,
                    color: '64748B',
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: FONT_NAME,
                    size: 20,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

/**
 * Tạo file `.docx` và tải xuống máy người dùng.
 */
export async function exportRecordToDocx(
  record: MedicalRecord,
  options: ExportOptions
): Promise<void> {
  const prepared = prepareExportRecord(record, options);
  const blob = await buildRecordDocxBlob(record, options);
  const fileName = buildExportFileName(prepared, 'docx');
  saveAs(blob, fileName);
}
