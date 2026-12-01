import type {
  AppSettings,
  ClinicalSignsState,
  LabRow,
  MedicalRecord,
  Specialty,
  SubspecialtyId,
} from '../types/record';

export const SPECIALTY_LABELS: Record<Specialty, string> = {
  noi: 'Nội khoa',
  ngoai: 'Ngoại khoa',
  san: 'Sản phụ khoa',
  nhi: 'Nhi khoa',
};

export interface LabPreset {
  id: string;
  label: string;
  title: string;
  subtitle?: string;
  rows: Omit<LabRow, 'id'>[];
}

export const LAB_PRESETS: LabPreset[] = [
  {
    id: 'ctm',
    label: 'Công thức máu (CTM)',
    title: 'Tổng phân tích tế bào máu ngoại vi (CTM)',
    subtitle: 'Mẫu máu tĩnh mạch (EDTA)',
    rows: [
      { name: 'WBC', value: '', unit: 'K/µL', reference: '4,0 – 10,0', note: '' },
      { name: 'Neu', value: '', unit: 'K/µL', reference: '2,5 – 7,0', note: '' },
      { name: 'Lym', value: '', unit: 'K/µL', reference: '1,0 – 4,8', note: '' },
      { name: 'Mono', value: '', unit: 'K/µL', reference: '0,0 – 0,9', note: '' },
      { name: 'Eos', value: '', unit: 'K/µL', reference: '0,0 – 0,7', note: '' },
      { name: 'Baso', value: '', unit: 'K/µL', reference: '0,0 – 0,2', note: '' },
      { name: 'RBC', value: '', unit: 'M/µL', reference: '4,0 – 5,4', note: '' },
      { name: 'Hgb', value: '', unit: 'g/dL', reference: '12,2 – 15,4', note: '' },
      { name: 'Hct', value: '', unit: '%', reference: '38 – 54', note: '' },
      { name: 'MCV', value: '', unit: 'fL', reference: '80 – 98', note: '' },
      { name: 'MCH', value: '', unit: 'pg', reference: '27 – 33,6', note: '' },
      { name: 'MCHC', value: '', unit: 'g/dL', reference: '32,3 – 35,7', note: '' },
      { name: 'RDW-CV', value: '', unit: '%', reference: '11,6 – 14,8', note: '' },
      { name: 'PLT', value: '', unit: 'K/µL', reference: '150 – 400', note: '' },
      { name: 'MPV', value: '', unit: 'fL', reference: '5,0 – 9,0', note: '' },
    ],
  },
  {
    id: 'biochem',
    label: 'Sinh hóa & eGFR',
    title: 'Sinh hóa máu & Chức năng gan – thận',
    subtitle: 'Huyết tương / Huyết thanh',
    rows: [
      { name: 'Glucose', value: '', unit: 'mmol/L', reference: '3,9 – 5,59', note: '' },
      { name: 'AST (GOT)', value: '', unit: 'U/L', reference: '< 37', note: '' },
      { name: 'ALT (GPT)', value: '', unit: 'U/L', reference: '< 41', note: '' },
      { name: 'HbA1c', value: '', unit: '%', reference: '< 6,5', note: '' },
      { name: 'Ure', value: '', unit: 'mmol/L', reference: '2,8 – 7,2', note: '' },
      { name: 'Creatinin', value: '', unit: 'µmol/L', reference: '62 – 106', note: '' },
      { name: 'eGFR (CKD-EPI)', value: '', unit: 'mL/phút/1,73m²', reference: '>= 60', note: '' },
      { name: 'Albumin', value: '', unit: 'g/L', reference: '35 – 52', note: '' },
      { name: 'Bilirubin toàn phần', value: '', unit: 'µmol/L', reference: '3,4 – 17,1', note: '' },
      { name: 'Bilirubin trực tiếp', value: '', unit: 'µmol/L', reference: '< 5,1', note: '' },
    ],
  },
  {
    id: 'electrolytes',
    label: 'Ion đồ',
    title: 'Điện giải đồ (Ion đồ)',
    subtitle: 'Huyết thanh',
    rows: [
      { name: 'Na+', value: '', unit: 'mmol/L', reference: '135 – 145', note: '' },
      { name: 'K+', value: '', unit: 'mmol/L', reference: '3,5 – 5,0', note: '' },
      { name: 'Cl-', value: '', unit: 'mmol/L', reference: '98 – 107', note: '' },
      { name: 'Ca++ (Ion hóa)', value: '', unit: 'mmol/L', reference: '1,12 – 1,32', note: '' },
    ],
  },
  {
    id: 'lipid',
    label: 'Bilan Lipid',
    title: 'Bilan Lipid máu lúc đói',
    subtitle: 'Huyết thanh',
    rows: [
      { name: 'Cholesterol toàn phần', value: '', unit: 'mmol/L', reference: '< 5,2', note: '' },
      { name: 'LDL-C', value: '', unit: 'mmol/L', reference: '< 2,6', note: '' },
      { name: 'HDL-C', value: '', unit: 'mmol/L', reference: '> 1,0', note: '' },
      { name: 'Triglyceride', value: '', unit: 'mmol/L', reference: '< 1,7', note: '' },
    ],
  },
  {
    id: 'coag',
    label: 'Đông máu cơ bản',
    title: 'Đông máu toàn bộ cơ bản',
    subtitle: 'Huyết tương Citrate',
    rows: [
      { name: 'PT (giây)', value: '', unit: 'giây', reference: '10,0 – 13,5', note: '' },
      { name: 'PT (%)', value: '', unit: '%', reference: '70 – 140', note: '' },
      { name: 'INR', value: '', unit: '—', reference: '0,8 – 1,2', note: '' },
      { name: 'aPTT', value: '', unit: 'giây', reference: '24,0 – 36,0', note: '' },
      { name: 'Fibrinogen', value: '', unit: 'g/L', reference: '2,0 – 4,0', note: '' },
    ],
  },
  {
    id: 'urinalysis',
    label: 'Tổng phân tích nước tiểu',
    title: 'Tổng phân tích nước tiểu (TPTNT)',
    subtitle: 'Nước tiểu giữa dòng',
    rows: [
      { name: 'Tỷ trọng (SG)', value: '', unit: '—', reference: '1,005 – 1,030', note: '' },
      { name: 'pH', value: '', unit: '—', reference: '5,0 – 8,0', note: '' },
      { name: 'Bạch cầu (LEU)', value: '', unit: 'Leu/µL', reference: 'Âm tính', note: '' },
      { name: 'Nitrit (NIT)', value: '', unit: '—', reference: 'Âm tính', note: '' },
      { name: 'Protein (PRO)', value: '', unit: 'g/L', reference: 'Âm tính', note: '' },
      { name: 'Glucose (GLU)', value: '', unit: 'mmol/L', reference: 'Âm tính', note: '' },
      { name: 'Thể ceton (KET)', value: '', unit: 'mmol/L', reference: 'Âm tính', note: '' },
      { name: 'Hồng cầu (ERY)', value: '', unit: 'Ery/µL', reference: 'Âm tính', note: '' },
    ],
  },
  {
    id: 'abg',
    label: 'Khí máu động mạch',
    title: 'Khí máu động mạch (KMĐM)',
    subtitle: 'Máu động mạch quay / đùi',
    rows: [
      { name: 'pH', value: '', unit: '—', reference: '7,35 – 7,45', note: '' },
      { name: 'pCO2', value: '', unit: 'mmHg', reference: '35 – 45', note: '' },
      { name: 'pO2', value: '', unit: 'mmHg', reference: '80 – 100', note: '' },
      { name: 'HCO3-', value: '', unit: 'mmol/L', reference: '22 – 26', note: '' },
      { name: 'BE (Kiềm dư)', value: '', unit: 'mmol/L', reference: '-2,0 – +2,0', note: '' },
      { name: 'Lactate', value: '', unit: 'mmol/L', reference: '0,5 – 2,2', note: '' },
    ],
  },
  {
    id: 'blank',
    label: 'Bảng xét nghiệm trống',
    title: 'Kết quả xét nghiệm bổ sung',
    subtitle: 'Sinh viên tự điền chỉ số',
    rows: [
      { name: '', value: '', unit: '', reference: '', note: '' },
      { name: '', value: '', unit: '', reference: '', note: '' },
      { name: '', value: '', unit: '', reference: '', note: '' },
    ],
  },
];

export const NORMAL_DEFAULTS: Record<string, string> = {
  'pastHistory.medical': 'Chưa ghi nhận tiền căn bệnh lý nội khoa mạn tính.',
  'pastHistory.surgical': 'Chưa ghi nhận tiền căn phẫu thuật hay chấn thương trước đây.',
  'pastHistory.allergy': 'Chưa ghi nhận tiền căn dị ứng thuốc, thức ăn hay hóa chất.',
  'pastHistory.habits': 'Không hút thuốc lá, không uống rượu bia, sinh hoạt điều độ.',
  'pastHistory.family': 'Gia đình chưa ghi nhận người mắc bệnh lý tương tự hoặc bệnh mạn tính di truyền.',
  'pastHistory.epidemiology': 'Chưa ghi nhận yếu tố dịch tễ tiếp xúc nguồn lây bất thường.',
  'reviewOfSystems.general': 'Không sốt, không ớn lạnh, không vã mồ hôi đêm, không sụt cân bất thường.',
  'reviewOfSystems.neuro': 'Tỉnh táo, không đau đầu, không chóng mặt, không nhìn mờ/nhìn đôi, không yếu liệt chi.',
  'reviewOfSystems.cardio': 'Không đau ngực, không hồi hộp đánh trống ngực, không khó thở khi nằm hay kịch phát về đêm.',
  'reviewOfSystems.respiratory': 'Không ho, không khạc đàm, không ho ra máu, không khó thở.',
  'reviewOfSystems.gi': 'Ăn uống được, không đau bụng, không buồn nôn hay nôn ói, tiêu phân vàng đóng khuôn.',
  'reviewOfSystems.uro': 'Tiểu vàng trong tự chủ, không tiểu gắt buốt, không tiểu máu, không bí tiểu.',
  'reviewOfSystems.musculoskeletal': 'Không đau nhức xương khớp, không sưng nóng đỏ khớp, vận động các khớp bình thường.',
  'exam.generalNote': 'Bệnh nhân tỉnh, tiếp xúc tốt, da niêm hồng, không phù, không xuất huyết dưới da, hạch ngoại vi không sờ chạm.',
  'exam.headNeck': 'Đầu mặt cân đối, tuyến giáp không to, khí quản thẳng, không tĩnh mạch cổ nổi tư thế 45 độ, mạch cảnh hai bên nảy đều không âm thổi.',
  'exam.chestHeart': 'Lồng ngực cân đối, di động đều theo nhịp thở; mỏm tim KLS V đường trung đòn trái, không rung miêu, Harzer (-); nhịp tim đều, T1, T2 rõ, không âm thổi bệnh lý.',
  'exam.chestLung': 'Thở êm, rung thanh đều hai bên, phổi gõ trong, rì rào phế nang êm dịu hai phế trường, không ran.',
  'exam.abdomen': 'Bụng mềm, cân đối, di động theo nhịp thở, không sẹo mổ cũ, nhu động ruột bình thường, gõ trong, không điểm đau khu trú, gan lách không sờ chạm.',
  'exam.kidneyUro': 'Hố thắt lưng cân đối, chạm thận (-), bập bềnh thận (-), điểm đau niệu quản trên và giữa hai bên (-), cầu bàng quang (-).',
  'exam.neuroMsk': 'Cổ mềm, dấu màng não (-), 12 đôi dây sọ bình thường, sức cơ tứ chi 5/5 đều hai bên, phản xạ gân cơ 2+ đều, không dấu thần kinh định vị.',
  'exam.otherSpecialties': 'Chi ấm, mạch ngoại biên bắt rõ đều hai bên, các chuyên khoa khác hiện chưa ghi nhận bất thường.',
};

export interface ComorbidityTemplate {
  id: string;
  label: string;
  template: string;
}

export const COMMON_COMORBIDITIES: ComorbidityTemplate[] = [
  {
    id: 'dm2',
    label: 'Đái tháo đường típ 2',
    template:
      '- Đái tháo đường típ 2: chẩn đoán tại [...], năm [...], đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát đường huyết (HbA1c gần nhất [...]), biến chứng [...].',
  },
  {
    id: 'hta',
    label: 'Tăng huyết áp',
    template:
      '- Tăng huyết áp: chẩn đoán tại [...], năm [...], huyết áp nền [...]/[...] mmHg, đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát [...], biến chứng [...].',
  },
  {
    id: 'dyslipidemia',
    label: 'Rối loạn lipid máu',
    template:
      '- Rối loạn lipid máu: chẩn đoán tại [...], năm [...], đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát (LDL-C [...]), biến chứng [...].',
  },
  {
    id: 'cad',
    label: 'Bệnh mạch vành',
    template:
      '- Bệnh mạch vành (đau thắt ngực / nhồi máu cơ tim cũ / đặt stent): chẩn đoán tại [...], năm [...], đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát [...], biến chứng [...].',
  },
  {
    id: 'hf',
    label: 'Suy tim',
    template:
      '- Suy tim (EF [...]%, NYHA [...]): chẩn đoán tại [...], năm [...], đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát [...], biến chứng [...].',
  },
  {
    id: 'afib',
    label: 'Rung nhĩ',
    template:
      '- Rung nhĩ: chẩn đoán tại [...], năm [...], đang điều trị thuốc kiểm soát nhịp/tần số và kháng đông [...], tuân thủ [...], đáp ứng/kiểm soát [...], biến chứng [...].',
  },
  {
    id: 'asthma_copd',
    label: 'Hen phế quản / COPD',
    template:
      '- Hen phế quản / Bệnh phổi tắc nghẽn mạn tính (COPD): chẩn đoán tại [...], năm [...], đang điều trị thuốc hít/xịt [...], tuân thủ [...], đáp ứng/kiểm soát (số đợt cấp/năm [...]), biến chứng [...].',
  },
  {
    id: 'ckd',
    label: 'Bệnh thận mạn',
    template:
      '- Bệnh thận mạn (giai đoạn [...], eGFR [...]): chẩn đoán tại [...], năm [...], đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát [...], biến chứng [...].',
  },
  {
    id: 'pud',
    label: 'Viêm loét dạ dày – tá tràng',
    template:
      '- Viêm loét dạ dày – tá tràng / GERD: chẩn đoán tại [...], năm [...], đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát [...], biến chứng (tiền sử xuất huyết tiêu hóa [...]).',
  },
  {
    id: 'stroke_tia',
    label: 'Đột quỵ / TIA cũ',
    template:
      '- Đột quỵ / Cơn thoáng thiếu máu não (TIA) cũ: chẩn đoán tại [...], năm [...], đang điều trị thuốc dự phòng thứ phát [...], tuân thủ [...], đáp ứng/kiểm soát [...], di chứng/biến chứng [...].',
  },
  {
    id: 'chronic_liver',
    label: 'Viêm gan B/C – Bệnh gan mạn',
    template:
      '- Viêm gan siêu vi B/C / Bệnh gan mạn: chẩn đoán tại [...], năm [...], đang điều trị thuốc [...], tuân thủ [...], đáp ứng/kiểm soát [...], biến chứng (xơ gan/cổ trướng [...]).',
  },
  {
    id: 'smoking_alcohol',
    label: 'Hút thuốc lá & Rượu bia',
    template:
      '- Thói quen nguy cơ: hút thuốc lá [...] gói-năm (tình trạng hiện tại: [...]); sử dụng rượu bia [...] đơn vị cồn/tuần trong [...] năm, ảnh hưởng/biến chứng [...].',
  },
];

export interface SubspecialtyField {
  key: string;
  label: string;
  normalDefault: string;
  placeholder: string;
  snippets: string[];
}

export interface SubspecialtyDefinition {
  id: SubspecialtyId;
  name: string;
  shortName: string;
  description: string;
  fields: SubspecialtyField[];
}

export const SUBSPECIALTIES_CATALOG: SubspecialtyDefinition[] = [
  {
    id: 'neuro',
    name: 'Khám Thần kinh chuyên sâu',
    shortName: 'Thần kinh',
    description: 'Tri giác, 12 đôi dây sọ, vận động, phản xạ, cảm giác, tiểu não và thang điểm lượng giá.',
    fields: [
      {
        key: 'cognition',
        label: '1. Tri giác & Chức năng cao cấp vỏ não',
        normalDefault:
          'GCS 15 điểm (E4 V5 M6), định hướng bản thân – không gian – thời gian chính xác; không mất ngôn ngữ, không quên nửa không gian, không mất thực dụng.',
        placeholder: 'GCS, định hướng lực, ngôn ngữ, trí nhớ, hội chứng thùy não...',
        snippets: [
          'GCS 15 điểm (E4 V5 M6), tiếp xúc tốt.',
          'Không mất ngôn ngữ (Broca/Wernicke bình thường), không nói đớ.',
          'Không quên nửa không gian (no hemineglect).',
        ],
      },
      {
        key: 'cranialNerves',
        label: '2. 12 đôi dây thần kinh sọ',
        normalDefault:
          '12 đôi dây sọ bình thường: đồng tử 2,5 mm tròn đều, PXAS (+), vận nhãn tự do; mặt cân xứng, màn hầu nâng đều, nuốt không sặc, lưỡi thẳng trục.',
        placeholder: 'Thị trường, đồng tử, vận nhãn, dây VII trung ương/ngoại biên, IX–X–XII...',
        snippets: [
          'Đồng tử 2,5 mm tròn đều hai bên, PXAS (+) trực tiếp và đồng cảm.',
          'Không liệt mặt (VII bình thường), lưỡi thẳng trục (XII bình thường).',
          'Màn hầu nâng cân xứng, phản xạ nôn (+), nuốt không sặc.',
        ],
      },
      {
        key: 'meningeal',
        label: '3. Dấu màng não & Kích thích rễ',
        normalDefault: 'Cổ mềm, dấu Kernig (-), Brudzinski (-), Lasègue (-) hai bên.',
        placeholder: 'Cổ gượng, Kernig, Brudzinski, Lasègue, Valleix...',
        snippets: [
          'Cổ mềm, Kernig (-), Brudzinski (-).',
          'Lasègue (-) hai bên, không dấu kích thích rễ.',
          'Cổ gượng (+), Kernig (+) hai bên.',
        ],
      },
      {
        key: 'motor',
        label: '4. Vận động, dinh dưỡng & trương lực cơ',
        normalDefault:
          'Không teo cơ, không rung giật bó cơ; sức cơ tứ chi 5/5 đều hai bên, trương lực cơ bình thường.',
        placeholder: 'Sức cơ từng nhóm chi (0/5–5/5), nghiệm pháp Barré/Mingazzini, trương lực...',
        snippets: [
          'Sức cơ tứ chi 5/5 đều hai bên, không teo cơ.',
          'Nghiệm pháp Barré chi trên (-) / Mingazzini chi dưới (-).',
          'Tăng trương lực cơ kiểu tháp / ngoại tháp.',
        ],
      },
      {
        key: 'reflexes',
        label: '5. Phản xạ gân cơ & Phản xạ bệnh lý',
        normalDefault:
          'Phản xạ gân cơ (nhị đầu, tam đầu, trâm quay, gân gối, gân gót) 2+ đều hai bên; Babinski (-) và Hoffmann (-) hai bên.',
        placeholder: 'Phản xạ gân cơ (0–4+), phản xạ da bụng, Babinski, Hoffmann, rung giật bàn chân...',
        snippets: [
          'Phản xạ gân cơ tứ chi 2+ đều hai bên.',
          'Phản xạ gân gót giảm 1+ hai bên.',
          'Babinski (-) hai bên, Hoffmann (-) hai bên.',
        ],
      },
      {
        key: 'sensory',
        label: '6. Cảm giác nông – sâu & Nghiệm pháp ngoại biên',
        normalDefault:
          'Cảm giác nông (đau, xúc giác) và cảm giác sâu (vị thế khớp, rung âm thoa) bảo tồn đều hai bên; không mức cảm giác thân mình.',
        placeholder: 'Loạn cảm giác kiểu đi vớ/găng, mất vị thế ngón, Tinel, Phalen...',
        snippets: [
          'Cảm giác nông và sâu đều hai bên.',
          'Giảm cảm giác kiểu đi vớ ở hai bàn chân.',
          'Tinel (+) và Phalen (+) vùng cổ tay.',
        ],
      },
      {
        key: 'cerebellar',
        label: '7. Tiểu não, phối hợp động tác & dáng đi',
        normalDefault:
          'Nghiệm pháp ngón tay chỉ mũi và gót chân đầu gối chính xác hai bên; Romberg (-), dáng đi vững.',
        placeholder: 'Ngón tay chỉ mũi, gót chân đầu gối, lật sấp ngửa bàn tay, Romberg, dáng đi...',
        snippets: [
          'Ngón tay chỉ mũi và gót chân đầu gối chính xác hai bên.',
          'Romberg (-), dáng đi cân đối bình thường.',
          'Rối tầm – quá tầm nhẹ bên tổn thương.',
        ],
      },
      {
        key: 'scores',
        label: '8. Thang điểm thần kinh (NIHSS / mRS / GUSS)',
        normalDefault: 'NIHSS = 0 điểm; mRS = 0 điểm; test nuốt GUSS = 20/20 điểm (nuốt an toàn).',
        placeholder: 'Điểm NIHSS, mRS, Barthel, GUSS, MMSE/MoCA...',
        snippets: [
          'NIHSS = ... điểm, mRS = ... điểm.',
          'Test nuốt GUSS = 20/20 điểm (nuốt an toàn).',
        ],
      },
    ],
  },
  {
    id: 'ent',
    name: 'Tai – Mũi – Họng',
    shortName: 'Tai Mũi Họng',
    description: 'Khám Tai – Màng nhĩ, Mũi – Xoang, Họng – Amidan, Thanh quản và Vùng cổ.',
    fields: [
      {
        key: 'ear',
        label: '1. Tai & Thính lực',
        normalDefault:
          'Vành tai hai bên bình thường, ấn nắp bình tai và vùng chũm không đau; ống tai ngoài sạch, màng nhĩ hai bên bóng sáng, còn tam giác sáng, không thủng, không ứ dịch; thính lực ước lượng bình thường.',
        placeholder: 'Ống tai, màng nhĩ (sáng/đục/phồng/thủng), chảy dịch tai, nghiệm pháp Weber/Rinne...',
        snippets: [
          'Màng nhĩ hai bên sáng bóng, còn nón sáng.',
          'Ống tai ngoài sạch, không ứ mủ hay dịch tiết.',
        ],
      },
      {
        key: 'noseSinus',
        label: '2. Mũi – Xoang',
        normalDefault:
          'Tháp mũi cân đối, vách ngăn mũi thẳng, niêm mạc mũi hồng vừa, cuốn mũi không quá phát, khe mũi sạch không polyp; ấn các điểm xoang (trán, sàng, hàm) không đau.',
        placeholder: 'Vách ngăn, niêm mạc mũi, dịch khe giữa, polyp, điểm đau xoang...',
        snippets: [
          'Hốc mũi thông thoáng, vách ngăn thẳng, không polyp.',
          'Ấn các điểm xoang hàm, xoang trán không đau.',
        ],
      },
      {
        key: 'throat',
        label: '3. Họng – Amidan',
        normalDefault:
          'Niêm mạc họng hồng sạch, thành sau họng không nhầy mủ; hai amidan không sưng to, không giả mạc, không hốc mủ.',
        placeholder: 'Thành sau họng, độ quá phát amidan (độ I–IV), giả mạc, xuất tiết...',
        snippets: [
          'Họng sạch, niêm mạc hồng, không sung huyết.',
          'Hai amidan độ I, không sưng đỏ, không chấm mủ.',
        ],
      },
      {
        key: 'larynx',
        label: '4. Thanh quản & Giọng nói',
        normalDefault: 'Giọng nói trong rõ, không khàn tiếng, không khó thở thanh quản, không thở rít.',
        placeholder: 'Khàn tiếng, thở rít thanh quản, sụn thanh quản di động...',
        snippets: [
          'Giọng nói trong rõ, không khàn tiếng.',
          'Không tiếng rít thanh quản (stridor).',
        ],
      },
      {
        key: 'neckNodes',
        label: '5. Vùng cổ & Hạch cổ',
        normalDefault: 'Vùng cổ cân đối, hạch cổ hai bên không sờ chạm, tuyến mang tai và dưới hàm không sưng đau.',
        placeholder: 'Hạch góc hàm, hạch cảnh, tuyến nước bọt...',
        snippets: [
          'Hạch cổ ngoại vi không sờ chạm.',
          'Tuyến nước bọt mang tai và dưới hàm bình thường.',
        ],
      },
    ],
  },
  {
    id: 'eye',
    name: 'Mắt (Nhãn khoa)',
    shortName: 'Mắt',
    description: 'Thị lực, thị trường, phần trước nhãn cầu, đồng tử, vận nhãn và soi đáy mắt.',
    fields: [
      {
        key: 'visualAcuity',
        label: '1. Thị lực & Thị trường',
        normalDefault: 'Thị lực ước lượng hai mắt rõ đều (đọc chữ báo/đếm ngón tay tốt), thị trường ước lượng bình thường, không bán manh.',
        placeholder: 'Thị lực từng mắt (MP/MT), thị trường đối chiếu, song thị...',
        snippets: [
          'Thị lực ước lượng hai mắt bình thường, không nhìn mờ.',
          'Thị trường ước lượng đủ, không khuyết thị trường hay bán manh.',
        ],
      },
      {
        key: 'adnexaAnterior',
        label: '2. Mi mắt – Kết mạc – Giác mạc',
        normalDefault: 'Mi mắt đóng mở kín, không sụp mi; kết mạc hồng không sung huyết; giác mạc trong bóng, tiền phòng sạch sâu.',
        placeholder: 'Sụp mi, phù mi, cương tụ rìa/kết mạc, loét giác mạc, xuất huyết tiền phòng...',
        snippets: [
          'Kết mạc hồng, không vàng, không xuất huyết dưới kết mạc.',
          'Giác mạc trong suốt, không sụp mi.',
        ],
      },
      {
        key: 'pupil',
        label: '3. Đồng tử & Phản xạ ánh sáng',
        normalDefault: 'Đồng tử hai bên tròn đều đường kính 2,5–3 mm, phản xạ ánh sáng trực tiếp và đồng cảm (+) nhạy, RAPD (-).',
        placeholder: 'Kích thước đồng tử MP/MT, PXAS trực tiếp/đồng cảm, Marcus Gunn (RAPD)...',
        snippets: [
          'Đồng tử hai bên đều 2,5 mm, PXAS (+) nhạy.',
          'RAPD âm tính hai bên.',
        ],
      },
      {
        key: 'motilityPressure',
        label: '4. Vận nhãn & Nhãn áp ước lượng',
        normalDefault: 'Vận nhãn 6 hướng tự do đều hai mắt, không lác, không rung giật nhãn cầu; nhãn áp sờ tay ước lượng mềm đều hai bên.',
        placeholder: 'Giới hạn vận nhãn (dây III/IV/VI), song thị, rung giật nhãn cầu, nhãn áp...',
        snippets: [
          'Vận nhãn các hướng tự do, không rung giật nhãn cầu.',
          'Nhãn áp ước lượng bằng tay đều bình thường hai bên.',
        ],
      },
      {
        key: 'fundus',
        label: '5. Soi đáy mắt (Võng mạc & Gai thị)',
        normalDefault: 'Ánh đồng tử hồng đều, gai thị bờ rõ hồng hào, tỷ lệ C/D bình thường, võng mạc không xuất huyết hay xuất tiết.',
        placeholder: 'Phù gai thị, xuất huyết võng mạc, xuất tiết cứng/bông (ĐTĐ, THA)...',
        snippets: [
          'Gai thị bờ rõ, không phù gai, không xuất huyết võng mạc.',
          'Chưa soi đáy mắt (đề nghị khám chuyên khoa Mắt).',
        ],
      },
    ],
  },
  {
    id: 'dental',
    name: 'Răng – Hàm – Mặt',
    shortName: 'Răng Hàm Mặt',
    description: 'Khớp thái dương hàm, răng – nha chu, niêm mạc miệng, tuyến nước bọt và khối xương hàm mặt.',
    fields: [
      {
        key: 'tmj',
        label: '1. Khớp thái dương hàm & Độ há miệng',
        normalDefault: 'Mặt cân đối, độ há miệng bình thường (> 3 khoát ngón tay), khớp thái dương hàm hai bên vận động trơn tru không lạo xạo hay đau.',
        placeholder: 'Khít hàm, lệch hàm khi há, tiếng lục cục khớp TDH...',
        snippets: [
          'Há miệng bình thường, không khít hàm.',
          'Khớp thái dương hàm hai bên không đau, không tiếng kêu.',
        ],
      },
      {
        key: 'teethGums',
        label: '2. Răng – Nha chu – Khớp cắn',
        normalDefault: 'Khớp cắn cân đối, nướu răng hồng săn chắc không chảy máu hay sưng nề, không ổ sâu răng gây đau cấp hay lung lay răng.',
        placeholder: 'Vệ sinh răng miệng, viêm nướu, áp-xe quanh răng, mất răng, răng giả...',
        snippets: [
          'Nướu hồng chắc, không chảy máu chân răng.',
          'Chưa ghi nhận ổ nhiễm trùng răng miệng cấp tính.',
        ],
      },
      {
        key: 'oralMucosa',
        label: '3. Niêm mạc miệng – Lưỡi – Sàn miệng',
        normalDefault: 'Niêm mạc má, môi, vòm miệng và sàn miệng hồng ẩm, không vết loét, không mảng trắng hay khối bất thường; lưỡi sạch còn gai, di động tốt.',
        placeholder: 'Loét áp-tơ, nấm miệng, khối vùng sàn miệng, hạn chế vận động lưỡi...',
        snippets: [
          'Niêm mạc miệng hồng ẩm, không loét, không giả mạc trắng.',
          'Lưỡi sạch, không lệch, không teo gai.',
        ],
      },
      {
        key: 'salivaryGlands',
        label: '4. Tuyến nước bọt',
        normalDefault: 'Tuyến nước bọt mang tai và dưới hàm hai bên không sưng, không đau, lỗ đổ ống Stenon/Wharton thông thoáng tiết dịch trong.',
        placeholder: 'Sưng tuyến mang tai, sỏi ống tuyến, dịch mủ lỗ đổ ống tuyến...',
        snippets: [
          'Tuyến nước bọt không sưng đau, dịch tiết trong.',
        ],
      },
      {
        key: 'facialSkeleton',
        label: '5. Khối xương hàm mặt & Cảm giác mặt',
        normalDefault: 'Khối xương hàm trên – hàm dưới liên tục không biến dạng hay mất liên tục; cảm giác vùng mặt (dây V) đều hai bên.',
        placeholder: 'Biến dạng gò má/hàm dưới, dấu bậc thang xương, tê bì vùng môi cằm...',
        snippets: [
          'Xương hàm mặt liên tục, không điểm đau chói.',
          'Cảm giác vùng dây V (V1, V2, V3) đều hai bên.',
        ],
      },
    ],
  },
  {
    id: 'derm',
    name: 'Da liễu',
    shortName: 'Da liễu',
    description: 'Thương tổn cơ bản trên da, phân bố, niêm mạc, phần phụ da và các dấu hiệu da liễu đặc hiệu.',
    fields: [
      {
        key: 'skinOverview',
        label: '1. Tổng quan da – Niêm mạc – Phần phụ',
        normalDefault: 'Da niêm hồng đều, độ đàn hồi bình thường, không vàng da, không xanh xao, lông tóc móng bình thường không dễ gãy rụng.',
        placeholder: 'Màu sắc da, độ ẩm, độ đàn hồi, móng tay/chân, tóc...',
        snippets: [
          'Da niêm hồng, không vàng da, không xuất huyết dưới da.',
          'Tóc và móng bình thường, không nấm móng.',
        ],
      },
      {
        key: 'lesionMorphology',
        label: '2. Thương tổn cơ bản & Phân bố',
        normalDefault: 'Không ghi nhận sang thương da cấp tính (không dát, sẩn, mụn nước, bóng nước, mảng hồng ban, vảy hay vết loét).',
        placeholder: 'Mô tả vị trí, kích thước, hình dạng, bờ, màu sắc, tính đối xứng...',
        snippets: [
          'Không phát ban, không mụn nước hay bóng nước.',
          'Da vùng chân khô nhẹ, không vết loét hay nứt kẽ.',
        ],
      },
      {
        key: 'dermSigns',
        label: '3. Nghiệm pháp & Dấu hiệu da liễu đặc hiệu',
        normalDefault: 'Không dấu hiệu cào gãi hay bội nhiễm, ấn kính mất màu bình thường (không xuất huyết), Nikolsky (-).',
        placeholder: 'Ấn kính (vitropression), Nikolsky, dấu cào Brocq, Koebner...',
        snippets: [
          'Không dấu bội nhiễm da tại chỗ.',
          'Nghiệm pháp ấn kính âm tính / dương tính...',
        ],
      },
      {
        key: 'lymphAndSensation',
        label: '4. Hạch ngoại vi & Cảm giác da vùng tổn thương',
        normalDefault: 'Hạch ngoại vi (cổ, nách, bẹn) không sờ chạm; cảm giác nông trên da bảo tồn đều.',
        placeholder: 'Hạch phản ứng vùng dẫn lưu, mất cảm giác tại mảng da...',
        snippets: [
          'Hạch ngoại vi không to, không đau.',
          'Cảm giác da vùng chi đều bình thường.',
        ],
      },
      {
        key: 'mucosaGenital',
        label: '5. Niêm mạc hốc tự nhiên liên quan',
        normalDefault: 'Niêm mạc miệng, kết mạc mắt và vùng sinh dục ngoài không ghi nhận loét hay sang thương phối hợp.',
        placeholder: 'Loét miệng, viêm kết mạc, sang thương vùng sinh dục/hậu môn...',
        snippets: [
          'Niêm mạc các hốc tự nhiên sạch, không sang thương.',
        ],
      },
    ],
  },
  {
    id: 'ortho',
    name: 'Chấn thương Chỉnh hình & Cơ xương khớp',
    shortName: 'CTCH – CXK',
    description: 'Nhìn, sờ, đo chiều dài/vòng chi, biên độ vận động khớp, nghiệm pháp đặc hiệu và mạch – thần kinh chi.',
    fields: [
      {
        key: 'inspection',
        label: '1. Nhìn: Trục chi, biến dạng & phần mềm',
        normalDefault: 'Trục chi thẳng cân xứng hai bên, không biến dạng gập góc hay lệch trục, không sưng nề, bầm tím hay vết thương hở.',
        placeholder: 'Sưng nề, biến dạng trục chi, tụ máu, vết thương phần mềm, teo cơ...',
        snippets: [
          'Tứ chi cân đối, không biến dạng trục chi.',
          'Không sưng nóng đỏ, không tụ máu hay vết thương.',
        ],
      },
      {
        key: 'palpationNeuroVasc',
        label: '2. Sờ: Điểm đau khu trú & Mạch – Thần kinh ngoại biên',
        normalDefault: 'Không điểm đau chói xương khớp, nhiệt độ da đều; mạch ngoại biên (quay, trụ, mu chân, chày sau) bắt đều rõ, CRT < 2 giây, cảm giác và vận động ngọn chi nguyên vẹn.',
        placeholder: 'Điểm đau chói, lạo xạo xương, mạch ngoại biên, CRT, dấu chèn ép khoang...',
        snippets: [
          'Mạch quay, mạch mu chân và chày sau hai bên bắt rõ đều, CRT < 2 giây.',
          'Không dấu hiệu chèn ép khoang, cảm giác ngọn chi tốt.',
        ],
      },
      {
        key: 'measurements',
        label: '3. Đo chiều dài chi & Vòng chi',
        normalDefault: 'Chiều dài tuyệt đối và tương đối hai chi cân xứng đều nhau, chu vi vòng đùi/cẳng chân không chênh lệch (không teo cơ hay sưng phù khu trú).',
        placeholder: 'Chiều dài tương đối/tuyệt đối chi trên-dưới, chu vi vòng chi...',
        snippets: [
          'Chiều dài hai chi cân xứng, không ngắn chi.',
          'Không chênh lệch chu vi vòng đùi/cẳng chân hai bên.',
        ],
      },
      {
        key: 'rom',
        label: '4. Biên độ vận động khớp (ROM)',
        normalDefault: 'Biên độ vận động chủ động và thụ động các khớp lớn (vai, khuỷu, cổ tay, háng, gối, cổ chân) và cột sống đạt giới hạn bình thường, không đau khi vận động.',
        placeholder: 'ROM gập/duỗi/dạng/khép/xoay từng khớp (tính theo độ)...',
        snippets: [
          'Biên độ vận động chủ động và thụ động các khớp bình thường.',
          'Không hạn chế tầm vận động khớp.',
        ],
      },
      {
        key: 'specialTests',
        label: '5. Nghiệm pháp khớp & Cột sống đặc hiệu',
        normalDefault: 'Các nghiệm pháp cột sống (Schober, Lasègue) và khớp (bập bềnh xương bánh chè, ngăn kéo, Lachman, Neer/Hawkins) âm tính.',
        placeholder: 'Lasègue, Patrick/FABER, McMurray, ngăn kéo trước/sau, Phalen/Tinel...',
        snippets: [
          'Lasègue (-) hai bên, nghiệm pháp bập bềnh xương bánh chè (-).',
          'Không mất vững dây chằng khớp gối.',
        ],
      },
      {
        key: 'gaitFunction',
        label: '6. Dáng đi & Khả năng chịu lực',
        normalDefault: 'Bệnh nhân đi lại vững, chịu lực đều hai chân, không khập khiễng.',
        placeholder: 'Dáng đi khập khiễng, cần dụng cụ trợ giúp, mất vững khi đứng...',
        snippets: [
          'Tự đứng và bước đi vững, chịu lực đều hai bên.',
          'Đi lại cần người đỡ nhẹ / khung tập đi.',
        ],
      },
    ],
  },
  {
    id: 'psych',
    name: 'Tâm thần (Trạng thái tâm thần MSE)',
    shortName: 'Tâm thần',
    description: 'Đánh giá trạng thái tâm thần: biểu hiện bên ngoài, ý thức, tri giác, tư duy, cảm xúc, hành vi và nhận thức bệnh.',
    fields: [
      {
        key: 'appearanceAttitude',
        label: '1. Vẻ bề ngoài, Thái độ & Tiếp xúc',
        normalDefault: 'Trang phục gọn gàng phù hợp hoàn cảnh, thái độ hợp tác, tiếp xúc ánh mắt tốt, giao tiếp tự nhiên.',
        placeholder: 'Chăm sóc bản thân, thái độ (hợp tác/né tránh/kích động), giao tiếp...',
        snippets: [
          'Trang phục sạch sẽ, hợp tác thăm khám, tiếp xúc tốt.',
        ],
      },
      {
        key: 'consciousnessOrientation',
        label: '2. Ý thức, Định hướng & Chú ý',
        normalDefault: 'Ý thức tỉnh táo rõ ràng, định hướng chính xác về bản thân, không gian và thời gian; tập trung chú ý tốt.',
        placeholder: 'Tỉnh/u ám/sảng, định hướng không gian-thời gian-bản thân, độ tập trung...',
        snippets: [
          'Ý thức tỉnh táo, định hướng bản thân – không gian – thời gian chính xác.',
        ],
      },
      {
        key: 'perceptionThought',
        label: '3. Tri giác & Tư duy (Hình thức – Nội dung)',
        normalDefault: 'Không ảo thanh, không ảo thị hay rối loạn tri giác; dòng tư duy liên kết logic mạch lạc, không hoang tưởng.',
        placeholder: 'Ảo giác, nhịp điệu ngôn ngữ, tư duy phi tán/chậm, hoang tưởng, ám ảnh...',
        snippets: [
          'Không ghi nhận ảo giác hay hoang tưởng.',
          'Tư duy mạch lạc, trả lời đúng trọng tâm câu hỏi.',
        ],
      },
      {
        key: 'moodAffect',
        label: '4. Khí sắc & Cảm xúc',
        normalDefault: 'Khí sắc bình ổn, cảm xúc phù hợp với nội dung câu chuyện và hoàn cảnh, không lo âu quá mức hay trầm cảm.',
        placeholder: 'Khí sắc (trầm/bình ổn/hưng phấn), tính phù hợp cảm xúc, lo âu...',
        snippets: [
          'Khí sắc ổn định, cảm xúc phù hợp hoàn cảnh.',
          'Lo lắng nhẹ về tình trạng bệnh, hợp tác điều trị.',
        ],
      },
      {
        key: 'behaviorSleep',
        label: '5. Hành vi – Tâm thần vận động & Giấc ngủ',
        normalDefault: 'Hành vi phù hợp, không kích động hay chậm chạp tâm thần vận động; ăn ngủ tương đối ổn định.',
        placeholder: 'Kích động, bất động, rối loạn giấc ngủ, ăn uống, hành vi lặp lại...',
        snippets: [
          'Hành vi bình thường, không kích động.',
          'Ngủ được [...] giờ/đêm, ăn uống bình thường.',
        ],
      },
      {
        key: 'cognitionInsightRisk',
        label: '6. Trí nhớ, Phán đoán, Ý thức bệnh tật & Nguy cơ an toàn',
        normalDefault: 'Trí nhớ gần và xa bảo tồn, khả năng phán đoán tốt, có ý thức bệnh tật và hợp tác điều trị; không có ý tưởng tự sát hay gây hại.',
        placeholder: 'Trí nhớ gần/xa, insight (nhận thức bệnh), sàng lọc ý tưởng tự sát/bạo lực...',
        snippets: [
          'Trí nhớ gần – xa tốt, có ý thức bệnh tật (insight tốt).',
          'Không ghi nhận ý tưởng tự sát hay tự gây hại.',
        ],
      },
    ],
  },
  {
    id: 'infectious',
    name: 'Truyền nhiễm',
    shortName: 'Truyền nhiễm',
    description: 'Hội chứng nhiễm trùng, đường biểu diễn sốt, sang thương da niêm, hạch – gan lách và dịch tễ.',
    fields: [
      {
        key: 'feverInfection',
        label: '1. Hội chứng nhiễm trùng & Biểu đồ nhiệt',
        normalDefault: 'Hiện không sốt (nhiệt độ 37,0°C), không rét run, môi không khô, lưỡi không dơ, không vẻ mặt nhiễm trùng.',
        placeholder: 'Tính chất sốt (liên tục/dao động/cách nhật), rét run, môi khô lưỡi dơ, li bì...',
        snippets: [
          'Không sốt, môi hồng, lưỡi sạch, không vẻ mặt nhiễm trùng nhiễm độc.',
          'Hội chứng nhiễm trùng (+): sốt [...], môi khô, lưỡi dơ.',
        ],
      },
      {
        key: 'rashBleedingJaundice',
        label: '2. Da niêm – Phát ban – Xuất huyết – Vàng da',
        normalDefault: 'Da niêm hồng, không phát ban dạng dát sẩn/mụn nước/tử ban, không chấm xuất huyết dưới da, nghiệm pháp dây thắt (-), không vàng da vàng mắt.',
        placeholder: 'Ban xuất huyết/tử ban, sang thương bóng nước, vết loét eschar, vàng da niêm...',
        snippets: [
          'Không phát ban, không xuất huyết dưới da niêm, không vàng da.',
          'Nghiệm pháp dây thắt (Lacet) âm tính.',
        ],
      },
      {
        key: 'reticuloendothelial',
        label: '3. Hệ võng nội mô (Hạch ngoại vi – Gan – Lách)',
        normalDefault: 'Hạch ngoại vi (cổ, nách, bẹn) không sờ chạm; gan và lách không to, không đau.',
        placeholder: 'Hạch to vị trí/tính chất, gan to dưới bờ sườn, lách to độ I–IV...',
        snippets: [
          'Hạch ngoại vi không sờ chạm, gan lách không to.',
        ],
      },
      {
        key: 'portalAndTarget',
        label: '4. Đường vào & Cơ quan đích nhiễm trùng',
        normalDefault: 'Chưa ghi nhận ổ nhiễm trùng ngõ vào rõ (hô hấp, tiết niệu, tiêu hóa, da – mô mềm, catheter hay dấu màng não).',
        placeholder: 'Hô hấp, tiêu hóa, tiết niệu, vết thương da, khớp, thần kinh trung ương...',
        snippets: [
          'Không dấu màng não, phổi trong, bụng mềm, tiểu không gắt buốt.',
          'Ngõ vào nghi ngờ từ [...].',
        ],
      },
      {
        key: 'epiVaccination',
        label: '5. Yếu tố dịch tễ & Tình trạng tiêm chủng',
        normalDefault: 'Chưa ghi nhận tiếp xúc ca bệnh truyền nhiễm, vùng dịch tễ lưu hành hay côn trùng đốt gần đây; tiêm chủng cơ bản đầy đủ.',
        placeholder: 'Vùng dịch tễ, tiếp xúc F0, nguồn nước/thực phẩm, tiêm ngừa uốn ván/viêm gan...',
        snippets: [
          'Chưa ghi nhận yếu tố tiếp xúc dịch tễ bất thường.',
        ],
      },
    ],
  },
  {
    id: 'oncology',
    name: 'Ung bướu',
    shortName: 'Ung bướu',
    description: 'Thang điểm toàn trạng ECOG/KPS, đánh giá u nguyên phát, hạch vùng, di căn và hội chứng cận ung.',
    fields: [
      {
        key: 'performanceStatus',
        label: '1. Toàn trạng, Dinh dưỡng & Thang điểm ECOG / KPS',
        normalDefault: 'Toàn trạng khá, không sụt cân bất thường (< 5% trong 6 tháng), ECOG = 0–1 điểm (KPS 90–100%).',
        placeholder: 'Sụt cân %/thời gian, suy kiệt, ECOG (0–4), Karnofsky (0–100%)...',
        snippets: [
          'ECOG 0–1 điểm, sinh hoạt hàng ngày tự chủ.',
          'Sụt cân [...] kg trong [...] tháng gần đây.',
        ],
      },
      {
        key: 'primaryTumor',
        label: '2. Khám khối u nguyên phát (T)',
        normalDefault: 'Không sờ chạm khối u hay khối choán chỗ bất thường qua thăm khám lâm sàng bề mặt.',
        placeholder: 'Vị trí, kích thước (cm), mật độ, bề mặt, ranh giới, di động/xâm lấn da-cơ...',
        snippets: [
          'Không sờ chạm khối u bất thường vùng thăm khám.',
          'Khối u vị trí [...], kích thước [...] cm, mật độ chắc, giới hạn [...], di động [...].',
        ],
      },
      {
        key: 'regionalNodes',
        label: '3. Khám hạch vùng & Hạch ngoại vi (N)',
        normalDefault: 'Hạch vùng và các nhóm hạch ngoại vi (cổ, thượng đòn hai bên, nách, bẹn) không sờ chạm.',
        placeholder: 'Hạch thượng đòn (Virchow), hạch cổ, nách, bẹn: số lượng, kích thước, dính...',
        snippets: [
          'Hạch cổ, hạch thượng đòn, nách và bẹn hai bên không sờ chạm.',
          'Hạch vùng [...] kích thước [...] cm, mật độ cứng, di động kém.',
        ],
      },
      {
        key: 'metastasisCompression',
        label: '4. Dấu hiệu chèn ép & Tầm soát di căn xa (M)',
        normalDefault: 'Chưa ghi nhận dấu hiệu chèn ép (khó thở, khó nuốt, phù áo khoác, tắc ruột) hay triệu chứng gợi ý di căn phổi, gan, xương, não.',
        placeholder: 'Đau xương khu trú, khó thở/tràn dịch màng phổi, gan to lổn nhổn, dấu TK khu trú...',
        snippets: [
          'Chưa ghi nhận triệu chứng gợi ý di căn phổi, gan, xương, não.',
          'Không hội chứng chèn ép tĩnh mạch chủ trên hay chèn ép tủy.',
        ],
      },
      {
        key: 'paraneoplasticTreatment',
        label: '5. Hội chứng cận ung & Độc tính điều trị trước đó',
        normalDefault: 'Chưa ghi nhận hội chứng cận ung thư hay biến chứng xạ trị/hóa trị (viêm niêm mạc, tê bì ngoại biên, sốt giảm bạch cầu hạt).',
        placeholder: 'Tăng calci máu, SIADH, huyết khối, viêm da tia xạ, bệnh thần kinh do hóa chất...',
        snippets: [
          'Chưa ghi nhận hội chứng cận ung thư hay tác dụng phụ điều trị cấp.',
        ],
      },
    ],
  },
  {
    id: 'endo_foot',
    name: 'Nội tiết – Bàn chân Đái tháo đường',
    shortName: 'Nội tiết – Bàn chân ĐTĐ',
    description: 'Đánh giá toàn diện bàn chân ĐTĐ: da móng, mạch máu (ABI), cảm giác bảo vệ (Monofilament/âm thoa), phân độ Wagner.',
    fields: [
      {
        key: 'skinDeformity',
        label: '1. Da – Móng – Biến dạng bàn chân (Charcot)',
        normalDefault: 'Da bàn chân hồng ấm, không nứt nẻ, không chai chân dày hay nhiễm nấm kẽ ngón; móng cắt gọn không quặp; không biến dạng ngón búa hay bàn chân Charcot.',
        placeholder: 'Da khô nứt, chai bàn chân, kẽ ngón ẩm/nấm, móng quặp, ngón chân búa, Charcot...',
        snippets: [
          'Da hai bàn chân khô nhẹ, kẽ ngón sạch, không biến dạng khớp Charcot.',
          'Chưa ghi nhận chai chân dày hay nhiễm nấm kẽ ngón.',
        ],
      },
      {
        key: 'vascularStatus',
        label: '2. Tuần hoàn ngoại biên & Mạch máu chi dưới',
        normalDefault: 'Hai bàn chân ấm, không tím tái khi hạ thấp hay tái nhợt khi nâng cao; mạch mu chân và mạch chày sau hai bên bắt đều rõ, CRT < 2 giây.',
        placeholder: 'Mạch mu chân/chày sau/khoeo/bẹn (T/P), CRT, chỉ số ABI nếu có, đau cách hồi...',
        snippets: [
          'Chi ấm, mạch mu chân và mạch chày sau hai bên bắt đều rõ, CRT < 2 giây.',
          'Mạch mu chân yếu bên [...], cần đo siêu âm Doppler và ABI.',
        ],
      },
      {
        key: 'neuropathyScreen',
        label: '3. Cảm giác bảo vệ (Monofilament 10g & Âm thoa 128Hz)',
        normalDefault: 'Cảm giác áp lực sợi đơn Monofilament 10g bình thường đủ điểm khám hai bàn chân; cảm giác rung âm thoa 128Hz và cảm giác vị thế khớp ngón cái bảo tồn.',
        placeholder: 'Điểm Monofilament 10g (/10 điểm), rung âm thoa 128Hz, vị thế khớp ngón cái...',
        snippets: [
          'Giảm cảm giác kiểu đi vớ và mất phân biệt vị thế khớp ngón chân hai bên.',
          'Monofilament 10g bảo tồn đều hai bàn chân.',
        ],
      },
      {
        key: 'reflexFootMuscle',
        label: '4. Phản xạ gân gót & Cơ lực bàn chân',
        normalDefault: 'Phản xạ gân gót 2+ đều hai bên, sức cơ gập duỗi cổ chân và các ngón chân 5/5, không teo cơ nội tại bàn chân.',
        placeholder: 'Phản xạ gân gót (0–2+), teo cơ mô bàn chân, sụp vòm gan chân...',
        snippets: [
          'Phản xạ gân gót 1+ (giảm nhẹ) đều hai bên.',
          'Phản xạ gân gót 2+ đều hai bên, không teo cơ bàn chân.',
        ],
      },
      {
        key: 'ulcerGrading',
        label: '5. Phân độ vết loét (Wagner / Texas) & Nhiễm trùng',
        normalDefault: 'Không có vết trầy xước, bóng nước hay loét bàn chân hai bên (phân độ Wagner 0 / IWGDF không loét); không dấu hiệu nhiễm trùng mô mềm hay viêm xương.',
        placeholder: 'Vị trí vết loét, kích thước, độ sâu (tới gân/xương), tiết dịch/mùi hôi, Wagner 0–5...',
        snippets: [
          'Không vết trầy xước hay loét bàn chân hai bên (phân độ Wagner 0).',
          'Vết loét tại [...], kích thước [...] cm, phân độ Wagner [...].',
        ],
      },
      {
        key: 'footwearRisk',
        label: '6. Giày dép bảo vệ & Phân tầng nguy cơ IWGDF',
        normalDefault: 'Giày dép đang mang vừa vặn, mũi rộng, đế êm không gây cọ xát; phân tầng nguy cơ loét bàn chân ĐTĐ IWGDF mức [...] (tái khám định kỳ phù hợp).',
        placeholder: 'Dép kẹp/quai hậu, đi chân trần, phân tầng IWGDF (0–3), hướng dẫn chăm sóc...',
        snippets: [
          'Khuyên mang dép quai hậu vừa khít, kiểm tra bàn chân mỗi ngày bằng gương.',
          'Phân tầng nguy cơ IWGDF nhóm 1 (có bệnh thần kinh ngoại biên, chưa loét).',
        ],
      },
    ],
  },
];

export interface ProposedLabCatalogItem {
  key: string;
  label: string;
  group: 'bloodUrine' | 'imaging' | 'functional';
  proposalText: string;
  targetType: 'table' | 'imaging';
  presetId?: string;
  modality?: string;
  defaultTitle?: string;
}

export const PROPOSED_LAB_CATALOG: ProposedLabCatalogItem[] = [
  {
    key: 'ctm',
    label: 'Công thức máu (CTM)',
    group: 'bloodUrine',
    proposalText: 'Tổng phân tích tế bào máu ngoại vi (CTM).',
    targetType: 'table',
    presetId: 'ctm',
  },
  {
    key: 'biochem',
    label: 'Sinh hóa máu & eGFR',
    group: 'bloodUrine',
    proposalText: 'Sinh hóa máu: Glucose, HbA1c, AST, ALT, Ure, Creatinin, eGFR (CKD-EPI).',
    targetType: 'table',
    presetId: 'biochem',
  },
  {
    key: 'electrolytes',
    label: 'Điện giải đồ (Ion đồ)',
    group: 'bloodUrine',
    proposalText: 'Điện giải đồ (Na+, K+, Cl-, Ca++).',
    targetType: 'table',
    presetId: 'electrolytes',
  },
  {
    key: 'lipid',
    label: 'Bilan Lipid máu',
    group: 'bloodUrine',
    proposalText: 'Bilan Lipid máu lúc đói (Cholesterol TP, LDL-C, HDL-C, Triglyceride).',
    targetType: 'table',
    presetId: 'lipid',
  },
  {
    key: 'coag',
    label: 'Đông máu cơ bản',
    group: 'bloodUrine',
    proposalText: 'Đông máu toàn bộ cơ bản (PT, INR, aPTT, Fibrinogen).',
    targetType: 'table',
    presetId: 'coag',
  },
  {
    key: 'urinalysis',
    label: 'Tổng phân tích nước tiểu',
    group: 'bloodUrine',
    proposalText: 'Tổng phân tích nước tiểu (TPTNT).',
    targetType: 'table',
    presetId: 'urinalysis',
  },
  {
    key: 'abg',
    label: 'Khí máu động mạch (KMĐM)',
    group: 'bloodUrine',
    proposalText: 'Khí máu động mạch (pH, pCO2, pO2, HCO3-, BE, Lactate).',
    targetType: 'table',
    presetId: 'abg',
  },
  {
    key: 'cxr',
    label: 'X-quang ngực thẳng',
    group: 'imaging',
    proposalText: 'X-quang ngực thẳng.',
    targetType: 'imaging',
    modality: 'X-quang',
    defaultTitle: 'X-quang ngực thẳng',
  },
  {
    key: 'ct_brain',
    label: 'CT Scan sọ não không cản quang',
    group: 'imaging',
    proposalText: 'CT Scan sọ não không cản quang.',
    targetType: 'imaging',
    modality: 'CT Scan',
    defaultTitle: 'CT Scan sọ não không cản quang',
  },
  {
    key: 'mri_brain',
    label: 'MRI sọ não / mạch máu não',
    group: 'imaging',
    proposalText: 'MRI sọ não – mạch máu não (TOF-MRA).',
    targetType: 'imaging',
    modality: 'MRI',
    defaultTitle: 'MRI sọ não',
  },
  {
    key: 'us_abdomen',
    label: 'Siêu âm bụng tổng quát',
    group: 'imaging',
    proposalText: 'Siêu âm bụng tổng quát.',
    targetType: 'imaging',
    modality: 'Siêu âm',
    defaultTitle: 'Siêu âm bụng tổng quát',
  },
  {
    key: 'ecg',
    label: 'Điện tâm đồ (ECG) 12 chuyển đạo',
    group: 'functional',
    proposalText: 'Điện tâm đồ (ECG) 12 chuyển đạo.',
    targetType: 'imaging',
    modality: 'ECG',
    defaultTitle: 'Điện tâm đồ (ECG) 12 chuyển đạo',
  },
  {
    key: 'echo',
    label: 'Siêu âm Doppler tim qua thành ngực',
    group: 'functional',
    proposalText: 'Siêu âm Doppler tim màu qua thành ngực.',
    targetType: 'imaging',
    modality: 'Siêu âm',
    defaultTitle: 'Siêu âm Doppler tim màu qua thành ngực',
  },
  {
    key: 'doppler_carotid',
    label: 'Siêu âm Doppler ĐM cảnh – đốt sống',
    group: 'functional',
    proposalText: 'Siêu âm Doppler động mạch cảnh – đốt sống hai bên ngoài sọ.',
    targetType: 'imaging',
    modality: 'Siêu âm',
    defaultTitle: 'Siêu âm Doppler động mạch cảnh – đốt sống hai bên',
  },
];

export const QUICK_SNIPPETS: Record<string, string[]> = {
  generalNote: [
    'Bệnh nhân tỉnh, tiếp xúc tốt, da niêm hồng.',
    'Chi ấm, mạch quay và mạch mu chân bắt đều rõ, CRT < 2 giây.',
    'Không phù, không xuất huyết dưới da, hạch ngoại vi không sờ chạm.',
    'Không vàng da, không ngón tay dùi trống, không dấu sao mạch.',
    'Tổng trạng trung bình, sinh hiệu ổn định.',
  ],
  headNeck: [
    'Khám bình thường: đầu mặt cân đối, họng sạch, lưỡi sạch còn gai.',
    'Tuyến giáp không to, khí quản thẳng, không lệch.',
    'Không tĩnh mạch cổ nổi ở tư thế Fowler 45 độ.',
    'Hạch cổ ngoại vi không sờ chạm.',
    'Mạch cảnh hai bên nảy đều rõ, không nghe âm thổi động mạch cảnh.',
  ],
  chestHeart: [
    'Lồng ngực cân đối, di động đều theo nhịp thở, không ổ đập bất thường.',
    'Mỏm tim ở khoang liên sườn IV–V đường trung đòn trái, diện đập 1×1 cm.',
    'Dấu nảy trước ngực (-), Harzer (-), không rung miêu.',
    'Nhịp tim đều, T1, T2 đều rõ, không âm thổi bệnh lý.',
    'Không nghe tiếng cọ màng ngoài tim, mạch quay trùng nhịp tim.',
  ],
  chestLung: [
    'Phổi gõ trong, rì rào phế nang êm dịu hai bên, không ran.',
    'Thở êm, không co kéo cơ hô hấp phụ, rung thanh đều hai phế trường.',
    'Rung thanh giảm, gõ đục vùng đáy phổi, rì rào phế nang giảm.',
    'Nghe ran nổ / ran ẩm rải rác hai bên đáy phổi.',
    'Không ran rít, không ran ngáy, không tiếng cọ màng phổi.',
  ],
  abdomen: [
    'Bụng mềm, không điểm đau khu trú, gan lách không sờ chạm.',
    'Bụng cân đối, di động theo nhịp thở, không sẹo mổ cũ, không tuần hoàn bàng hệ.',
    'Nhu động ruột 4–6 lần/phút, âm sắc bình thường, gõ trong khắp bụng.',
    'Nghiệm pháp Murphy (-), McBurney (-), phản ứng dội (-), đề kháng thành bụng (-).',
    'Không âm thổi động mạch thận và động mạch chủ bụng, không gõ đục vùng thấp.',
  ],
  kidneyUro: [
    'Khám bình thường: hố thắt lưng hai bên không sưng tấy, không biến dạng.',
    'Chạm thận (-), bập bềnh thận (-) hai bên.',
    'Các điểm đau niệu quản trên và giữa hai bên âm tính.',
    'Cầu bàng quang (-), tiểu tự chủ, nước tiểu vàng trong.',
    'Rung thận (-) hai bên.',
  ],
  neuroMsk: [
    'Cổ mềm, dấu màng não âm tính (Kernig [-], Brudzinski [-]), không dấu thần kinh định vị.',
    'GCS 15 điểm (E4 V5 M6), định hướng bản thân – không gian – thời gian chính xác.',
    '12 đôi dây thần kinh sọ hiện chưa ghi nhận bất thường.',
    'Sức cơ tứ chi 5/5 đều hai bên, trương lực cơ bình thường, phản xạ gân cơ 2+ đều.',
    'Dấu Babinski (-) hai bên, dấu Hoffmann (-) hai bên, nghiệm pháp ngón tay chỉ mũi chính xác.',
    'Không sưng nóng đỏ đau các khớp, tầm vận động khớp bình thường.',
  ],
  otherSpecialties: [
    'Chưa ghi nhận bất thường các chuyên khoa khác.',
    'Tứ chi ấm, mạch mu chân và mạch chày sau bắt rõ đều hai bên.',
    'Bàn chân không biến dạng, không vết trầy xước hay loét (Wagner 0).',
    'Tai – Mũi – Họng và Răng – Hàm – Mặt chưa ghi nhận tổn thương cấp tính.',
  ],
  reviewOfSystems: [
    'Không sốt, không ớn lạnh, không sụt cân gần đây.',
    'Tỉnh táo, không đau đầu, không chóng mặt, không nhìn mờ, không yếu liệt chi.',
    'Không đau ngực, không hồi hộp đánh trống ngực, không khó thở khi nằm.',
    'Không ho, không khạc đàm, không khó thở.',
    'Ăn uống bình thường, không buồn nôn hay nôn ói, tiêu phân vàng đóng khuôn.',
    'Tiểu vàng trong tự chủ, không tiểu gắt buốt, không bí tiểu.',
    'Không đau nhức xương khớp, không sưng khớp.',
  ],
  pastHistory: [
    'Chưa ghi nhận tiền căn bệnh lý nội khoa mạn tính.',
    'Chưa ghi nhận tiền căn phẫu thuật hay chấn thương trước đây.',
    'Chưa ghi nhận tiền căn dị ứng thuốc, thức ăn hay hóa chất.',
    'Không hút thuốc lá, không uống rượu bia.',
    'Gia đình chưa ghi nhận người mắc bệnh lý tương tự hoặc bệnh mạn tính di truyền.',
    'Dịch tễ: chưa ghi nhận yếu tố tiếp xúc dịch bệnh bất thường.',
  ],
  ngoai: [
    'Vết mổ khô sạch, không rỉ dịch thấm băng, mép vết mổ khép kín.',
    'Ống dẫn lưu ra dịch hồng nhạt lượng giảm dần, không tắc nghẽn.',
    'Bệnh nhân trung tiện được, bụng mềm, giảm đau vết mổ.',
    'Hậu phẫu diễn tiến ổn định, không sốt, tiểu tự chủ sau rút thông tiểu.',
    'Vận động nhẹ tại giường tốt, không dấu hiệu huyết khối tĩnh mạch sâu.',
  ],
  san: [
    'Tổng trạng ổn định, không ra huyết âm đạo bất thường, không rỉ ối.',
    'Tim thai đều rõ, dao động nội tại tốt, cử động thai bình thường.',
    'Cơn co tử cung thưa nhẹ, trương lực cơ bản tử cung mềm.',
    'Cổ tử cung đóng kín / xóa mở thuận lợi theo chuyển dạ.',
    'Hậu sản: tử cung co hồi tốt dưới rốn, sản dịch lượng vừa, màu đỏ sậm, không mùi hôi.',
  ],
  nhi: [
    'Trẻ tỉnh, linh hoạt, khóc to, bú tốt, không quấy khóc bất thường.',
    'Sinh thường đủ tháng, khóc ngay sau sinh, không ngạt chu sinh.',
    'Tiêm chủng đầy đủ các mũi cơ bản theo chương trình Tiêm chủng mở rộng.',
    'Phát triển tâm thần vận động phù hợp theo lứa tuổi.',
    'Cân nặng và chiều cao nằm trong kênh bình thường (-2SD đến +2SD theo WHO).',
  ],
  treatment: [
    'Theo dõi sát sinh hiệu, tri giác và diễn tiến triệu chứng lâm sàng mỗi ngày.',
    'Dinh dưỡng bệnh lý phù hợp, cân bằng nước – điện giải, đảm bảo vệ sinh ăn uống.',
    'Vận động sớm, phục hồi chức năng và phòng ngừa biến chứng nằm lâu.',
    'Tư vấn tuân thủ dùng thuốc đều đặn, không tự ý ngưng thuốc khi chưa có ý kiến bác sĩ.',
    'Theo dõi tác dụng phụ của thuốc và xét nghiệm kiểm tra định kỳ.',
  ],
  prevention: [
    'Tuân thủ phác đồ điều trị và lịch tái khám đúng hẹn.',
    'Chế độ ăn giảm muối (< 5g/ngày), hạn chế chất béo bão hòa, tăng cường rau xanh.',
    'Tập thể dục đều đặn vừa sức, duy trì cân nặng lý tưởng theo chuẩn châu Á.',
    'Không hút thuốc lá, hạn chế rượu bia, kiểm soát tốt huyết áp và đường huyết tại nhà.',
    'Hướng dẫn bệnh nhân và người nhà nhận biết các dấu hiệu cảnh báo cần nhập viện ngay.',
  ],
};

export const MEDICAL_SUGGESTIONS: string[] = [
  'Bệnh nhân tỉnh, tiếp xúc tốt, da niêm hồng.',
  'Sinh hiệu ổn định, chi ấm, CRT < 2 giây.',
  'Không phù, không xuất huyết dưới da, hạch ngoại vi không sờ chạm.',
  'Đầu mặt cân đối, tuyến giáp không to, khí quản thẳng.',
  'Không tĩnh mạch cổ nổi tư thế 45 độ.',
  'Mạch cảnh hai bên nảy đều rõ, không nghe âm thổi.',
  'Lồng ngực cân đối, di động đều theo nhịp thở.',
  'Mỏm tim ở khoang liên sườn V đường trung đòn trái, diện đập 1×1 cm.',
  'Nhịp tim đều, T1, T2 rõ, không âm thổi bệnh lý.',
  'Harzer (-), dấu nảy trước ngực (-), không rung miêu.',
  'Phổi gõ trong, rì rào phế nang êm dịu hai bên, không ran.',
  'Rung thanh đều hai bên, không ran nổ, không ran ẩm, không ran rít.',
  'Bụng mềm, cân đối, di động theo nhịp thở, không sẹo mổ cũ.',
  'Nhu động ruột 4–6 lần/phút, gõ trong khắp bụng.',
  'Không điểm đau khu trú, gan lách không sờ chạm.',
  'Nghiệm pháp Murphy (-), McBurney (-), phản ứng dội (-).',
  'Chạm thận (-), bập bềnh thận (-), cầu bàng quang (-).',
  'Điểm đau niệu quản trên và giữa hai bên âm tính.',
  'Cổ mềm, dấu màng não âm tính (Kernig [-], Brudzinski [-]).',
  'Không dấu thần kinh định vị, GCS 15 điểm (E4 V5 M6).',
  '12 đôi dây thần kinh sọ bình thường, không liệt mặt, không nói đớ.',
  'Sức cơ tứ chi 5/5 đều hai bên, trương lực cơ bình thường.',
  'Phản xạ gân cơ 2+ đều hai bên, Babinski (-) hai bên.',
  'Nghiệm pháp ngón tay chỉ mũi và gót chân đầu gối chính xác.',
  'Không ghi nhận tiền căn dị ứng thuốc hay thức ăn.',
  'Không hút thuốc lá, không uống rượu bia.',
  'Gia đình chưa ghi nhận bệnh lý tương tự.',
  'Tăng huyết áp đang điều trị đều, kiểm soát ổn định.',
  'Đái tháo đường típ 2 kiểm soát đường huyết chưa đạt mục tiêu.',
  'Rối loạn lipid máu hỗn hợp.',
  'Nhồi máu não cấp bán cầu phải thể lỗ khuyết.',
  'Bệnh đa dây thần kinh ngoại biên do đái tháo đường.',
  'Hội chứng ống cổ tay hai bên (Tinel [+], Phalen [+]).',
  'Viêm phổi cộng đồng mức độ nhẹ – trung bình.',
  'Nhiễm trùng đường tiểu dưới chưa biến chứng.',
  'Suy tim mạn phân suất tống máu bảo tồn.',
  'Bệnh nhân trung tiện được, bụng mềm, không chướng.',
  'Vết mổ khô sạch, không tụ dịch, không sưng nóng đỏ.',
  'Ống dẫn lưu thông suốt, dịch hồng nhạt lượng ít.',
  'Tim thai đều rõ, 140 lần/phút, không có nhịp giảm.',
  'Tử cung co hồi tốt, mật độ chắc, sản dịch bình thường.',
  'Trẻ tỉnh, bú tốt, không sốt, không co giật.',
  'Phát triển tâm thần vận động bình thường theo tuổi.',
  'Tiêm chủng đầy đủ theo lịch Tiêm chủng mở rộng.',
  'Thể trạng bình thường theo tiêu chuẩn IDI & WPRO cho người châu Á.',
  'Thể trạng tiền béo phì / thừa cân theo chuẩn IDI & WPRO.',
  'Tổng phân tích tế bào máu ngoại vi (CTM).',
  'Sinh hóa máu: Glucose, HbA1c, AST, ALT, Ure, Creatinin, eGFR.',
  'Điện giải đồ (Na+, K+, Cl-) và bilan lipid máu lúc đói.',
  'Đông máu cơ bản (PT, INR, aPTT) và tổng phân tích nước tiểu.',
  'CT Scan sọ não không cản quang loại trừ xuất huyết nội sọ.',
  'X-quang ngực thẳng, ECG 12 chuyển đạo, Siêu âm tim qua thành ngực.',
  'Siêu âm Doppler động mạch cảnh – đốt sống hai bên ngoài sọ.',
  'Khởi trị kháng kết tập tiểu cầu kép (DAPT) trong 21 ngày.',
  'Statin cường độ cao đạt mục tiêu LDL-C < 1,4–1,8 mmol/L.',
  'Kiểm soát huyết áp mục tiêu < 130/80 mmHg, tránh tụt huyết áp tư thế.',
  'Tầm soát nuốt an toàn (GUSS 20/20) và dinh dưỡng bệnh lý đái tháo đường.',
  'Tập vật lý trị liệu – phục hồi chức năng vận động sớm.',
  'Giáo dục sức khỏe, tuân thủ dùng thuốc và tái khám đúng hẹn.',
  'Nhận biết sớm dấu hiệu cảnh báo đột quỵ tái phát theo quy tắc F.A.S.T.',
];

export const DEFAULT_APP_SETTINGS: AppSettings = {
  googleClientId: '',
  defaultStudent: {
    school: '',
    className: '',
    moduleName: '',
    groupName: '',
    studentName: '',
    studentId: '',
    score: '',
  },
  darkMode: false,
};

export function createEmptyClinicalSigns(): ClinicalSignsState {
  return {
    babinskiLeft: '',
    babinskiRight: '',
    murphy: '',
    mcburney: '',
    blumberg: '',
    abdominalGuarding: '',
    kidneyTouch: '',
    tinel: '',
    phalen: '',
    meningealSigns: '',
    lasegue: '',
    hoffmann: '',
    harzer: '',
    thrill: '',
    pittingEdema: '',
  };
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyRecord(
  specialty: Specialty,
  defaultStudent?: MedicalRecord['header'],
): MedicalRecord {
  const now = new Date().toISOString();
  const baseHeader = defaultStudent ?? DEFAULT_APP_SETTINGS.defaultStudent;

  return {
    id: generateId('rec'),
    specialty,
    createdAt: now,
    updatedAt: now,
    title: `Bệnh án ${SPECIALTY_LABELS[specialty]} mới`,
    header: {
      school: baseHeader.school || '',
      className: baseHeader.className || '',
      moduleName: baseHeader.moduleName || '',
      groupName: baseHeader.groupName || '',
      studentName: baseHeader.studentName || '',
      studentId: baseHeader.studentId || '',
      score: '',
    },
    admin: {
      fullName: '',
      yearOfBirth: '',
      age: '',
      gender: '',
      ethnicity: '',
      occupation: '',
      address: '',
      contactPerson: '',
      admissionDateTime: '',
      examDateTime: '',
      departmentBed: '',
      recordCode: '',
      dominantHand: '',
    },
    chiefComplaint: {
      reason: '',
      illnessDay: '',
    },
    history: {
      onsetToAdmission: '',
      admissionStatus: '',
      hospitalProgression: '',
    },
    pastHistory: {
      medical: '',
      surgical: '',
      allergy: '',
      habits: '',
      family: '',
      epidemiology: '',
    },
    reviewOfSystems: {
      dateLabel: '',
      general: '',
      neuro: '',
      cardio: '',
      respiratory: '',
      gi: '',
      uro: '',
      musculoskeletal: '',
    },
    exam: {
      examDateTime: '',
      generalNote: '',
      vitals: {
        consciousness: '',
        pulse: '',
        bpSystolic: '',
        bpDiastolic: '',
        temperature: '',
        respRate: '',
        spo2: '',
        weight: '',
        height: '',
      },
      headNeck: '',
      chestHeart: '',
      chestLung: '',
      abdomen: '',
      kidneyUro: '',
      neuroMsk: '',
      otherSpecialties: '',
      clinicalSigns: createEmptyClinicalSigns(),
      selectedSubspecialties: [],
      subspecialtyNotes: {},
    },
    specialtyData: {
      ngoai: {
        preOpDiagnosis: '',
        surgeryReport: '',
        postOpDay: '',
        postOpProgress: '',
        woundAndDrain: '',
      },
      san: {
        para: {
          term: '',
          preterm: '',
          abortion: '',
          living: '',
        },
        lmp: '',
        gestationalAge: '',
        edd: '',
        obgynHistory: '',
        fetalExam: '',
        pelvicExam: '',
      },
      nhi: {
        perinatalHistory: '',
        birthWeight: '',
        nutrition: '',
        immunization: '',
        psychomotor: '',
        growthAssessment: '',
      },
    },
    summary: '',
    problemList: '',
    prelimDiagnosis: '',
    diffDiagnosis: '',
    clinicalReasoning: '',
    proposedLabs: {
      imaging: '',
      bloodUrine: '',
      functional: '',
      selectedKeys: [],
    },
    labResults: {
      tables: [],
      imagingItems: [],
      summaryNote: '',
    },
    finalDiagnosis: {
      primary: '',
      secondary: '',
      icdCode: '',
      icdItems: [],
    },
    treatment: {
      principles: '',
      specificDrugs: '',
      careNutrition: '',
      rehab: '',
    },
    prognosis: {
      near: '',
      far: '',
    },
    prevention: '',
  };
}

export function createSampleNtkRecord(): MedicalRecord {
  const now = new Date().toISOString();

  return {
    id: generateId('rec_ntk'),
    specialty: 'noi',
    createdAt: now,
    updatedAt: now,
    title: 'Ca mẫu minh họa Nội Thần kinh — Nhồi máu não lỗ khuyết (NGUYỄN VĂN A)',
    header: {
      school: 'TRƯỜNG ĐẠI HỌC KHOA HỌC SỨC KHỎE',
      className: 'Y20xx',
      moduleName: 'Thần kinh',
      groupName: 'NHÓM 1',
      studentName: 'Nguyễn Văn A',
      studentId: '227720101xxx',
      score: '',
    },
    admin: {
      fullName: 'NGUYỄN VĂN A',
      yearOfBirth: '1966',
      age: '60',
      gender: 'Nam',
      ethnicity: 'Kinh',
      occupation: 'Hưu trí, buôn bán nhỏ tại nhà',
      address: 'Phường X, Quận Y, TP. Hồ Chí Minh',
      contactPerson: 'Bà Nguyễn Thị B (vợ, chăm sóc trực tiếp)',
      admissionDateTime: '09h45 ngày 02/10/2026',
      examDateTime: '09h00 ngày 04/10/2026 (ngày thứ 3 nằm viện / ngày thứ 4 của bệnh)',
      departmentBed: 'Khoa Nội Thần kinh – Phòng A01, Bệnh viện Đa khoa Minh họa',
      recordCode: 'MH-2026-NTK-001',
      dominantHand: 'Phải',
    },
    chiefComplaint: {
      reason: 'Yếu chân trái tăng dần',
      illnessDay: 'Ngày thứ 4 của bệnh (nhập viện giờ thứ 27 / ngày thứ 2)',
    },
    history: {
      onsetToAdmission: [
        'Bệnh nhân và người nhà trực tiếp khai bệnh.',
        '- Ngày 1 (01/10/2026): Khoảng 06h30–07h00, sau khi đi bộ tập thể dục về, bệnh nhân đột ngột thấy giảm cảm giác vùng đùi – cẳng chân trái kèm yếu nhẹ chân trái, bước đi hơi nặng; tay trái, mặt, miệng và lời nói hoàn toàn bình thường. Sáng cùng ngày đi khám tại cơ sở y tế tuyến đầu, được chụp CT scan sọ não không cản quang (ghi nhận ổ giảm đậm độ kích thước nhỏ ~7×9 mm vùng phần sau trụ sau bao trong – cạnh ngoài đồi thị bán cầu phải, không xuất huyết, đường giữa không lệch), truyền NaCl 0,9% và cho theo dõi ngoại trú. Chiều tối cùng ngày chân trái vẫn yếu và tê không thuyên giảm.',
        '- Ngày 2 (02/10/2026): Sáng ngủ dậy bệnh nhân đau kiểu nặng đầu vùng thái dương (rõ hơn bên phải, từng cơn ~30 phút) kèm chân trái yếu tăng rõ, đứng không vững phải có người dìu nên được đưa đến cấp cứu tại Bệnh viện Đa khoa Minh họa lúc 09h45 (giờ thứ 27 kể từ khi khởi phát).',
        '- Trong suốt quá trình bệnh: Bệnh nhân luôn tỉnh táo, không té ngã hay chấn thương vùng lưng, không đau lưng lan chân, không sốt, không co giật, không buồn nôn hay nôn ói, không nhìn mờ/nhìn đôi, không chóng mặt, không méo miệng, không nói đớ, không yếu tay trái, ăn uống không sặc, tiêu tiểu tự chủ.',
      ].join('\n'),
      admissionStatus: [
        'Tại Khoa Cấp cứu – Bệnh viện Đa khoa Minh họa (09h45 ngày 02/10/2026):',
        '- Bệnh nhân tỉnh, tiếp xúc tốt, GCS 15 điểm (E4 V5 M6).',
        '- Sinh hiệu và nhân trắc: Mạch 84 lần/phút; Huyết áp 150/90 mmHg; Nhiệt độ 37,0°C; Nhịp thở 18 lần/phút; SpO2 98% (khí trời); Cân nặng 68 kg; Chiều cao 169 cm → BMI = 23,8 kg/m² (tiền béo phì / thừa cân theo tiêu chuẩn IDI & WPRO cho người châu Á).',
        '- Khám thần kinh lúc nhập viện ghi nhận chân trái yếu rõ (sức cơ 2+/5 – 3-/5, nâng chân 30° rơi chạm giường trước 5 giây: 2 điểm NIHSS) kèm giảm cảm giác vùng đùi – cẳng chân trái (1 điểm NIHSS); hai tay và chân phải 5/5; 12 đôi dây sọ bình thường, không liệt mặt, không loạn vận ngôn. Tổng điểm NIHSS nhập viện = 3 điểm, mRS = 3 điểm, test nuốt GUSS = 20/20 điểm.',
        '- Chẩn đoán lúc nhập viện: Nhồi máu não lỗ khuyết bán cầu phải, ngoài cửa sổ tái tưới máu (> 24 giờ), NIHSS 3 điểm, phân loại TOAST bệnh mạch máu nhỏ; xử trí nội khoa và chuyển Khoa Nội Thần kinh.',
      ].join('\n'),
      hospitalProgression: [
        'Diễn tiến nằm viện (02/10/2026 – 09h00 ngày 04/10/2026):',
        '- Ngày 02/10/2026: Được khởi trị kháng kết tập tiểu cầu kép (Aspirin 81 mg + Clopidogrel 75 mg) và Statin buổi tối. Đến tối cùng ngày giảm nặng đầu dần, chân trái ngừng yếu thêm.',
        '- Ngày 03/10/2026: Hết đau đầu hoàn toàn, chân trái nhấc lên khá hơn, được bổ sung thuốc kiểm soát đái tháo đường và huyết áp (Metformin XR 750 mg, Gliclazide MR 30 mg, Amlodipine 5 mg).',
        '- Sáng ngày 04/10/2026 (khám lúc 09h00, sau cử thuốc sáng): Bệnh nhân tỉnh táo, hết đau đầu, đùi – cẳng chân trái đỡ tê rõ, sức cơ chân trái hồi phục 4/5, tự đứng dậy và bước đi có người đỡ nhẹ; ăn uống bình thường không sặc, tiêu tiểu tự chủ.',
      ].join('\n'),
    },
    pastHistory: {
      medical: [
        '- Đái tháo đường típ 2 phát hiện khoảng 15 năm nay, điều trị Metformin nhưng ít kiểm tra đường huyết định kỳ.',
        '- Tê râm ran hai bàn chân đối xứng kiểu mang vớ khoảng 1 năm nay.',
        '- Tê ba ngón cái, trỏ, giữa cả hai bàn tay khoảng 3 tháng nay (tê nhiều về đêm gần sáng hoặc lúc cầm nắm, vẩy tay đỡ).',
        '- Tăng huyết áp điều trị bằng Captopril 1 viên/ngày, chưa từng có cơn tăng huyết áp cấp cứu.',
        '- Rối loạn lipid máu đã phát hiện nhưng uống thuốc không đều.',
        '- Chưa ghi nhận tiền sử loét dạ dày – tá tràng, xuất huyết tiêu hóa, bệnh mạch vành, rung nhĩ hay đột quỵ trước đây.',
      ].join('\n'),
      surgical: 'Chưa từng phẫu thuật, chưa ghi nhận chấn thương đầu hay cột sống.',
      allergy: 'Chưa ghi nhận dị ứng thuốc hay thức ăn.',
      habits: 'Không hút thuốc lá; ít uống rượu bia; duy trì thói quen đi bộ tập thể dục mỗi sáng.',
      family: 'Gia đình chưa ghi nhận người mắc đột quỵ, tăng huyết áp hay đái tháo đường.',
      epidemiology:
        'Cư trú tại khu vực đô thị, chưa ghi nhận dịch tễ bất thường. Sống cùng gia đình, có người chăm sóc hỗ trợ tập phục hồi chức năng.',
    },
    reviewOfSystems: {
      dateLabel: '09h00 ngày 04/10/2026',
      general: 'Không sốt, không ớn lạnh, không sụt cân gần đây.',
      neuro:
        'Tỉnh táo tiếp xúc tốt, hết đau đầu, sức cơ chân trái cải thiện tốt hơn, đỡ tê đùi – cẳng chân trái; còn tê nhẹ hai bàn chân và ngón I–III hai tay như cũ; không chóng mặt, không nhìn mờ/nhìn đôi, ăn uống không sặc.',
      cardio: 'Không đau ngực, không hồi hộp đánh trống ngực, không khó thở khi nằm.',
      respiratory: 'Không ho, không khạc đàm, không khó thở.',
      gi: 'Ăn uống ngon miệng, không đau thượng vị, không buồn nôn hay nôn, tiêu phân vàng đóng khuôn.',
      uro: 'Tiểu vàng trong tự chủ, không tiểu gắt buốt, không bí tiểu.',
      musculoskeletal: 'Không sưng nóng đỏ các khớp, không đau lưng lan chân.',
    },
    exam: {
      examDateTime: '09h00 ngày 04/10/2026',
      generalNote:
        'Bệnh nhân tỉnh, tiếp xúc tốt; da niêm hồng nhạt nhẹ, không vàng da, không phù, không xuất huyết dưới da, không ngón tay dùi trống, hạch ngoại vi không sờ chạm. Sinh hiệu đo lúc 09h00 sau khi đã uống thuốc cử sáng (HA lúc nhập viện 150/90 mmHg).',
      vitals: {
        consciousness: 'Tỉnh, tiếp xúc tốt (GCS 15 điểm: E4 V5 M6)',
        pulse: '80',
        bpSystolic: '110',
        bpDiastolic: '70',
        temperature: '37,0',
        respRate: '16',
        spo2: '98',
        weight: '68',
        height: '169',
      },
      headNeck:
        'Cân đối, không tĩnh mạch cổ nổi tư thế 45 độ, tuyến giáp không to, khí quản thẳng, họng sạch. Mạch cảnh hai bên nảy đều rõ, không nghe âm thổi động mạch cảnh hai bên.',
      chestHeart:
        'Lồng ngực cân đối, di động đều theo nhịp thở. Mỏm tim ở khoang liên sườn V đường trung đòn trái, diện đập 1 × 1 cm, không ổ đập bất thường, Harzer (-), không rung miêu. Nhịp tim đều 80 lần/phút, T1, T2 rõ, không âm thổi bệnh lý.',
      chestLung:
        'Thở êm, rung thanh đều hai bên, gõ trong khắp hai phế trường, rì rào phế nang êm dịu hai bên, phổi không ran.',
      abdomen:
        'Bụng mềm, cân đối, di động theo nhịp thở, không sẹo mổ cũ, không tuần hoàn bàng hệ, nhu động ruột 4 lần/phút, gõ trong, không điểm đau khu trú, gan lách không sờ chạm.',
      kidneyUro:
        'Chạm thận (-), bập bềnh thận (-), điểm đau niệu quản trên và giữa hai bên âm tính, cầu bàng quang (-).',
      neuroMsk: [
        '1. Tri giác và chức năng cao cấp vỏ não: GCS = 15 điểm (E4 V5 M6). Định hướng bản thân, không gian, thời gian chính xác. Không mất ngôn ngữ, không nói đớ, không quên nửa không gian bên trái.',
        '2. 12 đôi dây thần kinh sọ: Đồng tử 2,5 mm tròn đều hai bên, PXAS (+), vận nhãn các hướng tự do; mặt cân đối, không liệt mặt; màn hầu nâng cân xứng, nuốt không sặc; lưỡi thẳng trục.',
        '3. Dấu màng não – kích thích rễ: Cổ mềm, Kernig (-), Brudzinski (-), Lasègue (-) hai bên.',
        '4. Hệ vận động: Hai tay và chân phải sức cơ 5/5. Chân trái sức cơ cải thiện đạt 4/5 (giữ chân 30° đủ 5 giây: 1 điểm NIHSS).',
        '5. Phản xạ: Phản xạ gân cơ chi trên và gân gối 2+ đều hai bên; phản xạ gân gót 1+ đều hai bên; Babinski (-) (gập lòng) và Hoffmann (-) hai bên.',
        '6. Cảm giác và nghiệm pháp ngoại biên: Đùi – cẳng chân trái đỡ tê rõ (0 điểm NIHSS). Hai bàn chân giảm cảm giác kiểu đi vớ và mất phân biệt vị thế khớp ngón chân hai bên. Dấu Tinel (+) và Phalen (+) hai bên cổ tay.',
        '7. Tiểu não – Phối hợp: Ngón tay chỉ mũi chính xác hai bên; gót chân đầu gối bên phải đúng, bên trái hơi chậm theo sức cơ 4/5.',
        '8. Thang điểm lượng giá: NIHSS = 1 điểm (giảm từ 3 điểm lúc nhập viện); mRS = 2 điểm (giảm từ 3 điểm); GUSS = 20/20 điểm.',
      ].join('\n'),
      otherSpecialties:
        'Tứ chi – Bàn chân – Mạch máu: Chi ấm, mạch quay, mạch mu chân và mạch chày sau hai bên bắt đều rõ, CRT < 2 giây. Bắp chân hai bên mềm, không sưng đau. Da hai bàn chân khô nhẹ, không biến dạng khớp Charcot, không vết trầy xước hay loét bàn chân (phân độ Wagner 0).',
      clinicalSigns: {
        babinskiLeft: 'flexor',
        babinskiRight: 'flexor',
        murphy: 'neg',
        mcburney: 'neg',
        blumberg: 'neg',
        abdominalGuarding: 'neg',
        kidneyTouch: 'neg',
        tinel: 'pos_both',
        phalen: 'pos_both',
        meningealSigns: 'neg',
        lasegue: 'neg',
        hoffmann: 'neg',
        harzer: 'neg',
        thrill: 'neg',
        pittingEdema: 'neg',
      },
      selectedSubspecialties: ['neuro', 'endo_foot'],
      subspecialtyNotes: {
        neuro: {
          cognition: 'GCS 15 điểm (E4 V5 M6), định hướng chính xác, không mất ngôn ngữ, không quên nửa không gian.',
          cranialNerves: '12 đôi dây sọ bình thường, đồng tử 2,5 mm đều, PXAS (+), không liệt mặt, nuốt không sặc.',
          meningeal: 'Cổ mềm, Kernig (-), Brudzinski (-), Lasègue (-) hai bên.',
          motor: 'Hai tay và chân phải 5/5; chân trái cải thiện đạt 4/5.',
          reflexes: 'Gân cơ chi trên và gối 2+ đều; gân gót 1+ hai bên; Babinski gập lòng (-) và Hoffmann (-) hai bên.',
          sensory: 'Giảm cảm giác kiểu đi vớ hai bàn chân, Tinel (+) và Phalen (+) hai cổ tay.',
          cerebellar: 'Ngón tay chỉ mũi chính xác hai bên; gót chân đầu gối trái chậm nhẹ theo sức cơ 4/5.',
          scores: 'NIHSS = 1 điểm (từ 3 điểm); mRS = 2 điểm; GUSS = 20/20 điểm.',
        },
        endo_foot: {
          skinDeformity: 'Da hai bàn chân khô nhẹ, không biến dạng khớp Charcot.',
          vascularStatus: 'Chi ấm, mạch mu chân và chày sau hai bên bắt đều rõ, CRT < 2 giây.',
          neuropathyScreen: 'Giảm cảm giác kiểu đi vớ và mất phân biệt vị thế khớp ngón chân hai bên.',
          reflexFootMuscle: 'Phản xạ gân gót 1+ đều hai bên.',
          ulcerGrading: 'Không trầy xước hay loét bàn chân hai bên (Wagner 0).',
          footwearRisk: 'Phân tầng IWGDF nhóm 1, tư vấn mang dép quai hậu vừa khít và kiểm tra chân hằng ngày.',
        },
      },
    },
    specialtyData: {
      ngoai: {
        preOpDiagnosis: '',
        surgeryReport: '',
        postOpDay: '',
        postOpProgress: '',
        woundAndDrain: '',
      },
      san: {
        para: { term: '', preterm: '', abortion: '', living: '' },
        lmp: '',
        gestationalAge: '',
        edd: '',
        obgynHistory: '',
        fetalExam: '',
        pelvicExam: '',
      },
      nhi: {
        perinatalHistory: '',
        birthWeight: '',
        nutrition: '',
        immunization: '',
        psychomotor: '',
        growthAssessment: '',
      },
    },
    summary: [
      'Bệnh nhân nam, 60 tuổi, thuận tay phải, nhập viện giờ thứ 27 vì yếu chân trái tăng dần. Qua hỏi bệnh và thăm khám ngày thứ 3 nằm viện (09h00 ngày 04/10/2026), ghi nhận:',
      '- Triệu chứng cơ năng: Khởi phát đột ngột sáng 01/10/2026 với giảm cảm giác vùng đùi – cẳng chân trái và yếu nhẹ chân trái; ngày 02/10/2026 nặng đầu thái dương kèm yếu chân trái tăng rõ phải nhập viện. Sau điều trị 2 ngày, bệnh nhân hết đau đầu, đỡ tê đùi – cẳng chân trái và tự đứng đi có dìu nhẹ. Triệu chứng mạn tính: tê hai bàn chân kiểu đi vớ 1 năm nay và tê ngón I–III hai bàn tay 3 tháng nay.',
      '- Triệu chứng âm tính có giá trị: Luôn tỉnh táo; không té ngã, không đau lưng lan chân, không sốt, không co giật, không buồn nôn/nôn, không nhìn mờ/nhìn đôi, không chóng mặt, không méo miệng, không nói đớ, không yếu tay trái, không nuốt sặc, tiêu tiểu tự chủ.',
      '- Triệu chứng thực thể: GCS 15 điểm; da niêm hồng nhạt nhẹ; sinh hiệu lúc khám M 80 l/p, HA 110/70 mmHg (nhập viện 150/90 mmHg), T 37,0°C, SpO2 98%, BMI 23,8 kg/m²; 12 đôi dây sọ bình thường; tay hai bên và chân phải 5/5; chân trái sức cơ 4/5 (nhập viện 2+/5 – 3-/5); gân gót 1+ hai bên; Babinski gập lòng (-) và Hoffmann (-) hai bên; dấu màng não (-), Lasègue (-) hai bên; giảm cảm giác kiểu đi vớ và mất vị thế ngón chân hai bàn chân; Tinel (+) và Phalen (+) cổ tay hai bên. NIHSS 3 → 1 điểm, mRS 3 → 2 điểm, GUSS 20/20 điểm.',
      '- Tiền căn: Đái tháo đường típ 2 (15 năm, dùng Metformin ít theo dõi), tăng huyết áp (Captopril), rối loạn lipid máu (uống thuốc không đều); không hút thuốc lá, không loét dạ dày/xuất huyết tiêu hóa, không dị ứng.',
    ].join('\n'),
    problemList: [
      '1. Hội chứng khiếm khuyết vận động – cảm giác khu trú chân trái khởi phát đột ngột, tiến triển tăng dần trong 24–48 giờ đầu, hồi phục dần sau điều trị (ngày thứ 4 của bệnh, NIHSS 3 → 1 điểm, mRS 3 → 2 điểm).',
      '2. Cơn nặng đầu vùng thái dương hai bên từng cơn ~30 phút kèm tăng huyết áp phản ứng (150/90 mmHg) ở ngày thứ 2 của bệnh, đã thoái lui hoàn toàn.',
      '3. Hội chứng đa dây thần kinh ngoại biên đối xứng ngọn chi dưới trên nền đái tháo đường típ 2 lâu năm.',
      '4. Hội chứng ống cổ tay hai bên (tê mặt gan ngón I–III hai tay, Tinel [+] và Phalen [+] hai bên).',
      '5. Hội chứng thiếu máu nhẹ (da niêm hồng nhạt nhẹ).',
      '6. Bệnh nền tim mạch – chuyển hóa đa yếu tố: Đái tháo đường típ 2 (15 năm), Tăng huyết áp, Rối loạn lipid máu điều trị không đều, tiền béo phì theo châu Á (BMI 23,8 kg/m²).',
    ].join('\n'),
    prelimDiagnosis: [
      '- Chẩn đoán định khu: Tổn thương khu trú phần sau trụ sau bao trong – cạnh ngoài đồi thị bán cầu phải (vận động – cảm giác chân trái), kết hợp tổn thương đa dây thần kinh ngoại biên hai bàn chân và dây thần kinh giữa tại ống cổ tay hai bên.',
      '- Chẩn đoán sơ bộ: Đột quỵ thiếu máu não (nhồi máu não) cấp bán cầu phải thể lỗ khuyết, nhập viện giờ thứ 27 ngoài cửa sổ tái tưới máu (ngày thứ 3 nằm viện / ngày thứ 4 của bệnh), mức độ nhẹ (NIHSS 3 → 1 điểm, mRS 3 → 2 điểm), chưa ghi nhận biến chứng, nghĩ nhiều nguyên nhân bệnh mạch máu nhỏ (TOAST) — trên nền Đái tháo đường típ 2 (15 năm) biến chứng đa dây thần kinh ngoại biên hai bàn chân, Hội chứng ống cổ tay hai bên, Tăng huyết áp, Rối loạn lipid máu và Thiếu máu nhẹ chưa rõ nguyên nhân.',
    ].join('\n'),
    diffDiagnosis: [
      '- Xuất huyết não thể lượng nhỏ vùng nhân nền – bao trong hoặc đồi thị bán cầu phải.',
      '- Nhồi máu não vùng vỏ – dưới vỏ bán cầu phải (nhánh nông động mạch não giữa hoặc nhánh động mạch não trước).',
      '- Cơn thoáng thiếu máu não (TIA) tái phát.',
      '- Bệnh lý rễ thần kinh thắt lưng – cùng (L4–S1) hoặc tổn thương tủy sống bán cấp, và các tình trạng giả đột quỵ (hạ đường huyết, liệt Todd sau co giật, u não/tụ máu dưới màng cứng).',
    ].join('\n'),
    clinicalReasoning: [
      '1. Nghĩ nhiều đến nhồi máu não cấp bán cầu phải thể lỗ khuyết (phần sau trụ sau bao trong – cạnh ngoài đồi thị phải) do bệnh mạch máu nhỏ:',
      '- Bệnh nhân 60 tuổi mang đầy đủ tam chứng nguy cơ mạch máu nhỏ (ĐTĐ típ 2 15 năm kiểm soát kém, THA, RLLM); khởi phát đột ngột triệu chứng thần kinh khu trú chân trái và diễn tiến nặng dần theo bậc thang trong 24–48 giờ đầu (chân trái từ yếu nhẹ sang 2+/5–3-/5 ngày 02/10, sau đó hồi phục lên 4/5 ngày 04/10), đặc trưng cho nhồi máu lỗ khuyết tiến triển do tắc nhánh xuyên sâu.',
      '- Định khu giải phẫu: Tại trụ sau bao trong, bó sợi vận động xếp từ trước ra sau theo thứ tự Tay – Thân – Chân và phần sau tiếp giáp mặt ngoài đồi thị (VPL). Ổ lỗ khuyết nhỏ (~7×9 mm) khu trú đúng phần sau trụ sau bao trong lan sát đồi thị phải gây khiếm khuyết chọn lọc chân trái mà chừa tay, mặt và không có dấu vỏ não.',
      '- Phản xạ gân gót 1+ và Babinski (-) hai bên dù tổn thương bó tháp là do giai đoạn sớm chuyển tiếp kết hợp bệnh đa dây thần kinh ĐTĐ làm suy giảm cung phản xạ ngoại biên ở ngọn chi dưới.',
      '- Cơn nặng đầu thái dương ngày 02/10 không dữ dội kiểu sét đánh, không nôn ói, dấu màng não (-), đi kèm HA tăng phản ứng 150/90 mmHg và đã tự hết: phù hợp đau đầu mạch máu – phản ứng huyết động trong pha tiến triển nhồi máu não.',
      '2. Biện luận chẩn đoán phân biệt:',
      '- Xuất huyết não lượng nhỏ: cùng khởi phát đột ngột trên nền THA và có đau đầu, nhưng bệnh nhân tỉnh táo GCS 15, không nôn, dấu màng não (-); cần CT sọ não để loại trừ chắc chắn.',
      '- Nhồi máu não diện rộng vỏ – dưới vỏ: ít nghĩ vì không liệt mặt/tay, không dấu vỏ não bán cầu phải.',
      '- TIA: không phù hợp vì triệu chứng kéo dài > 24 giờ không hồi phục hoàn toàn và có ổ nhồi máu trên CT.',
      '- Bệnh lý rễ L4–S1 / tổn thương tủy sống: không đau lưng lan rễ, Lasègue (-) hai bên, không rối loạn cơ tròn, không mức cảm giác thân mình.',
      '- Giả đột quỵ (hạ đường huyết, liệt Todd, u não/tụ máu DMC): không phù hợp diễn tiến lâm sàng và hình ảnh học.',
      '3. Bệnh lý đi kèm: Đa dây thần kinh ngoại biên do ĐTĐ 15 năm; Hội chứng ống cổ tay hai bên (Tinel [+], Phalen [+]); Thiếu máu nhẹ (nghi thiếu máu bệnh mạn tính, bệnh thận ĐTĐ, xuất huyết rỉ rả hoặc thiếu vitamin B12 do Metformin kéo dài).',
    ].join('\n'),
    proposedLabs: {
      imaging: [
        '- CT Scan sọ não không cản quang (đối chiếu phim; chỉ chụp lại CT hoặc MRI sọ não nếu diễn tiến xấu thêm).',
        '- X-quang ngực thẳng.',
      ].join('\n'),
      bloodUrine: [
        '- Tổng phân tích tế bào máu ngoại vi (CTM).',
        '- Sinh hóa máu: Glucose tĩnh mạch, HbA1c, AST, ALT, Ure, Creatinin, ước tính eGFR, điện giải đồ (Na+, K+, Cl-), bilan lipid máu lúc đói (Cholesterol TP, LDL-C, HDL-C, Triglyceride).',
        '- Đông máu cơ bản (PT, INR, aPTT), Tổng phân tích nước tiểu (TPTNT).',
        '- Bổ sung chuyên biệt: uACR (albumin/creatinin niệu), Ferritin, sắt huyết thanh, hồng cầu lưới, Vitamin B12 và tìm máu ẩn trong phân (FOBT) để làm rõ nguyên nhân thiếu máu nhẹ khi dùng DAPT.',
      ].join('\n'),
      functional: [
        '- Điện tâm đồ (ECG) 12 chuyển đạo (tầm soát rung nhĩ, thiếu máu cơ tim).',
        '- Siêu âm Doppler động mạch cảnh – đốt sống hai bên ngoài sọ.',
        '- Siêu âm Doppler tim màu qua thành ngực.',
        '- Đo điện cơ đồ – dẫn truyền thần kinh (NCS/EMG) ngoại trú sau khi đột quỵ ổn định.',
      ].join('\n'),
      selectedKeys: [
        'ctm',
        'biochem',
        'electrolytes',
        'lipid',
        'coag',
        'urinalysis',
        'ct_brain',
        'cxr',
        'doppler_carotid',
        'echo',
        'ecg',
      ],
    },
    labResults: {
      tables: [
        {
          id: 'tbl_ntk_ctm',
          proposalKey: 'ctm',
          title: 'Tổng phân tích tế bào máu ngoại vi (CTM)',
          subtitle: '10h11 ngày 02/10/2026 — Khoa Xét nghiệm',
          rows: [
            { id: 'r_wbc', name: 'WBC', value: '6,65', unit: 'K/µL', reference: '4,0 – 10,0', note: 'Bình thường' },
            { id: 'r_neu', name: 'Neu', value: '3,69', unit: 'K/µL', reference: '2,5 – 7,0', note: '55,4% — Bình thường' },
            { id: 'r_lym', name: 'Lym', value: '2,12', unit: 'K/µL', reference: '1,0 – 4,8', note: '31,9% — Bình thường' },
            { id: 'r_mono', name: 'Mono', value: '0,65', unit: 'K/µL', reference: '0,0 – 0,9', note: '9,8% — Bình thường' },
            { id: 'r_eos', name: 'Eos', value: '0,14', unit: 'K/µL', reference: '0,0 – 0,7', note: '2,1% — Bình thường' },
            { id: 'r_baso', name: 'Baso', value: '0,03', unit: 'K/µL', reference: '0,0 – 0,2', note: '0,5% — Bình thường' },
            { id: 'r_ig', name: 'IG', value: '0,02', unit: 'K/µL', reference: '0,0 – 0,1', note: '0,3% — Bình thường' },
            { id: 'r_rbc', name: 'RBC', value: '3,76', unit: 'M/µL', reference: '4,0 – 5,4', note: 'Giảm' },
            { id: 'r_hgb', name: 'Hgb', value: '11,0', unit: 'g/dL', reference: '12,2 – 15,4', note: 'Giảm nhẹ' },
            { id: 'r_hct', name: 'Hct', value: '32,2', unit: '%', reference: '38 – 54', note: 'Giảm' },
            { id: 'r_mcv', name: 'MCV', value: '85,6', unit: 'fL', reference: '80 – 98', note: 'Đẳng bào' },
            { id: 'r_mch', name: 'MCH', value: '29,3', unit: 'pg', reference: '27 – 33,6', note: 'Đẳng sắc' },
            { id: 'r_mchc', name: 'MCHC', value: '34,2', unit: 'g/dL', reference: '32,3 – 35,7', note: 'Đẳng sắc' },
            { id: 'r_rdw', name: 'RDW-CV', value: '12,3', unit: '%', reference: '11,6 – 14,8', note: 'Bình thường' },
            { id: 'r_plt', name: 'PLT', value: '226', unit: 'K/µL', reference: '150 – 400', note: 'Bình thường' },
            { id: 'r_mpv', name: 'MPV', value: '9,5', unit: 'fL', reference: '5,0 – 9,0', note: 'Tăng nhẹ' },
          ],
        },
        {
          id: 'tbl_ntk_sh',
          proposalKey: 'biochem',
          title: 'Sinh hóa máu & Chức năng gan – thận',
          subtitle: '14h19 ngày 02/10/2026 — Khoa Xét nghiệm',
          rows: [
            { id: 'r_glu', name: 'Glucose tĩnh mạch', value: '7,79', unit: 'mmol/L', reference: '3,9 – 5,59', note: 'Tăng (ĐTĐ: ≥ 7,0)' },
            { id: 'r_hba1c', name: 'HbA1c', value: '8,1', unit: '%', reference: '< 7,0', note: 'Kiểm soát ĐTĐ chưa đạt mục tiêu' },
            { id: 'r_ast', name: 'AST (GOT)', value: '17,7', unit: 'U/L', reference: '< 37', note: 'Bình thường' },
            { id: 'r_alt', name: 'ALT (GPT)', value: '12,2', unit: 'U/L', reference: '< 41', note: 'Bình thường' },
            { id: 'r_ure', name: 'Ure', value: '6,1', unit: 'mmol/L', reference: '2,8 – 7,2', note: 'Bình thường' },
            { id: 'r_cre', name: 'Creatinin', value: '96', unit: 'µmol/L', reference: '62 – 106', note: 'Bình thường' },
            { id: 'r_egfr', name: 'eGFR (CKD-EPI)', value: '74', unit: 'mL/phút/1,73m²', reference: '>= 60', note: 'Giảm nhẹ theo tuổi (> 60)' },
          ],
        },
        {
          id: 'tbl_ntk_ion',
          proposalKey: 'electrolytes',
          title: 'Điện giải đồ (Ion đồ)',
          subtitle: '02/10/2026 — Khoa Xét nghiệm',
          rows: [
            { id: 'r_na', name: 'Na+', value: '138', unit: 'mmol/L', reference: '135 – 145', note: 'Bình thường' },
            { id: 'r_k', name: 'K+', value: '4,1', unit: 'mmol/L', reference: '3,5 – 5,0', note: 'Bình thường' },
            { id: 'r_cl', name: 'Cl-', value: '101', unit: 'mmol/L', reference: '98 – 107', note: 'Bình thường' },
          ],
        },
        {
          id: 'tbl_ntk_lipid',
          proposalKey: 'lipid',
          title: 'Bilan Lipid máu',
          subtitle: '02/10/2026 — Khoa Xét nghiệm',
          rows: [
            { id: 'r_chol', name: 'Cholesterol toàn phần', value: '5,6', unit: 'mmol/L', reference: '< 5,2', note: 'Tăng' },
            { id: 'r_ldl', name: 'LDL-C', value: '3,6', unit: 'mmol/L', reference: '< 1,8', note: 'Tăng cao so với mục tiêu đột quỵ (< 1,4–1,8)' },
            { id: 'r_hdl', name: 'HDL-C', value: '1,02', unit: 'mmol/L', reference: '> 1,0', note: 'Giới hạn thấp ở nam' },
            { id: 'r_tg', name: 'Triglyceride', value: '2,1', unit: 'mmol/L', reference: '< 1,7', note: 'Tăng' },
          ],
        },
        {
          id: 'tbl_ntk_coag',
          proposalKey: 'coag',
          title: 'Đông máu cơ bản',
          subtitle: '02/10/2026 — Khoa Xét nghiệm',
          rows: [
            { id: 'r_pt_s', name: 'PT (giây)', value: '11,8', unit: 'giây', reference: '10,0 – 13,5', note: 'Bình thường' },
            { id: 'r_pt_pct', name: 'PT (%)', value: '98', unit: '%', reference: '70 – 140', note: 'Bình thường' },
            { id: 'r_inr', name: 'INR', value: '1,01', unit: '—', reference: '0,8 – 1,2', note: 'Bình thường' },
            { id: 'r_aptt', name: 'aPTT', value: '28,6', unit: 'giây', reference: '24,0 – 36,0', note: 'Bình thường' },
          ],
        },
        {
          id: 'tbl_ntk_tptnt',
          proposalKey: 'urinalysis',
          title: 'Tổng phân tích nước tiểu (TPTNT)',
          subtitle: '02/10/2026 — Khoa Xét nghiệm',
          rows: [
            { id: 'r_u_glu', name: 'Glucose niệu', value: 'Dương tính (+)', unit: '—', reference: 'Âm tính', note: 'Đường niệu dương tính' },
            { id: 'r_u_pro', name: 'Protein niệu', value: 'Âm tính (-)', unit: '—', reference: 'Âm tính', note: 'Chưa ghi nhận đạm niệu đại thể' },
            { id: 'r_u_hc', name: 'Hồng cầu niệu (HC)', value: 'Âm tính (-)', unit: '—', reference: 'Âm tính', note: 'Bình thường' },
            { id: 'r_u_bc', name: 'Bạch cầu niệu (BC)', value: 'Âm tính (-)', unit: '—', reference: 'Âm tính', note: 'Bình thường' },
          ],
        },
      ],
      imagingItems: [
        {
          id: 'img_ntk_ct',
          proposalKey: 'ct_brain',
          modality: 'CT Scan',
          title: 'CT Scan sọ não không cản quang',
          date: '01/10/2026',
          resultText: [
            '- Ghi nhận ổ giảm đậm độ kích thước nhỏ (~7×9 mm, < 15 mm), bờ tương đối rõ tại vùng phần sau trụ sau bao trong – cạnh ngoài đồi thị bán cầu phải.',
            '- Không thấy hình ảnh xuất huyết nội sọ hay xuất huyết dưới nhện; không phù não lan rộng, không hiệu ứng choán chỗ, đường giữa không lệch.',
            '- Nhận xét: Tổn thương nhỏ < 15 mm tại phần sau trụ sau bao trong – cạnh đồi thị phải tương xứng hoàn toàn với biểu hiện yếu và giảm cảm giác chân trái trên lâm sàng.',
          ].join('\n'),
          caption: 'Phim CT Scan sọ não không cản quang (bổ sung ảnh phim nếu có)',
          pendingImage: false,
        },
        {
          id: 'img_ntk_cxr',
          proposalKey: 'cxr',
          modality: 'X-quang',
          title: 'X-quang ngực thẳng',
          date: '02/10/2026',
          resultText:
            'Bóng tim không to, chỉ số tim/lồng ngực trong giới hạn bình thường, phế trường hai bên sáng đều, không tổn thương nhu mô hay tràn dịch màng phổi.',
          pendingImage: false,
        },
        {
          id: 'img_ntk_carotid',
          proposalKey: 'doppler_carotid',
          modality: 'Siêu âm',
          title: 'Siêu âm Doppler động mạch cảnh – đốt sống hai bên',
          date: '02/10/2026',
          resultText: [
            '- Động mạch cảnh chung, trong, ngoài hai bên thành mạch dày không đều, xơ vữa vôi hóa chưa gây tắc hẹp có ý nghĩa.',
            '- Doppler hệ động mạch cảnh – đốt sống: flow (+), phổ đơn pha, không ổ tăng vận tốc khu trú.',
            '- Kết luận: Xơ vữa vôi hóa động mạch cảnh 2 bên; hiện chưa thấy tắc hẹp có ý nghĩa động mạch cảnh – đốt sống 2 bên.',
          ].join('\n'),
          pendingImage: false,
        },
        {
          id: 'img_ntk_echo',
          proposalKey: 'echo',
          modality: 'Siêu âm',
          title: 'Siêu âm Doppler tim màu qua thành ngực',
          date: '02/10/2026',
          resultText: [
            '- Các buồng tim không dày dãn (VLT 12/15 mm, TT 45/31 mm, Nhĩ trái 33 mm, ĐMC gốc 32 mm).',
            '- Chức năng tâm thu thất trái bảo tồn EF # 56%, FS 28%; chức năng tâm thu thất phải bình thường TAPSE # 21 mm; không rối loạn vận động vùng.',
            '- Van tim xơ hóa, hở van hai lá < 1/4, hở van ba lá nhẹ PAPs 21 mmHg (không tăng áp động mạch phổi), không tràn dịch màng ngoài tim, không thấy huyết khối buồng tim.',
          ].join('\n'),
          pendingImage: false,
        },
        {
          id: 'img_ntk_ecg',
          proposalKey: 'ecg',
          modality: 'ECG',
          title: 'Điện tâm đồ (ECG) 12 chuyển đạo',
          date: '02/10/2026',
          resultText:
            'Nhịp xoang đều 80 lần/phút, không ghi nhận rung nhĩ, không biến đổi ST-T gợi ý thiếu máu cơ tim cấp.',
          pendingImage: false,
        },
      ],
      summaryNote:
        'CTM ghi nhận thiếu máu nhẹ đẳng sắc đẳng bào (Hgb 11,0 g/dL, MCV 85,6 fL, MCH 29,3 pg) cần tầm soát thêm nguyên nhân. Đường huyết 7,79 mmol/L kèm HbA1c 8,1% kiểm soát chưa đạt; LDL-C 3,6 mmol/L và TG 2,1 mmol/L rối loạn lipid máu hỗn hợp; men gan bình thường thuận lợi khởi trị statin cường độ cao; eGFR ~74 mL/phút/1,73m² an toàn duy trì Metformin. Các thăm dò tim mạch và mạch máu loại trừ hẹp ĐM cảnh có ý nghĩa và nguồn thuyên tắc từ tim, củng cố chẩn đoán nhồi máu não lỗ khuyết do bệnh mạch máu nhỏ (TOAST).',
    },
    finalDiagnosis: {
      primary:
        'Nhồi máu não cấp bán cầu phải thể lỗ khuyết (khiếm khuyết vận động – cảm giác chân trái, tổn thương phần sau trụ sau bao trong – cạnh ngoài đồi thị phải) do bệnh mạch máu nhỏ (TOAST), nhập viện giờ thứ 27 ngoài cửa sổ tái tưới máu (ngày thứ 3 nằm viện / ngày thứ 4 của bệnh), mức độ nhẹ (NIHSS 3 → 1 điểm, mRS 3 → 2 điểm, GUSS 20/20), chưa biến chứng.',
      secondary:
        'Đái tháo đường típ 2 (15 năm) biến chứng đa dây thần kinh ngoại biên hai bàn chân; Hội chứng ống cổ tay hai bên; Tăng huyết áp; Rối loạn lipid máu hỗn hợp; Xơ vữa vôi hóa động mạch cảnh hai bên chưa hẹp có ý nghĩa; Thiếu máu nhẹ đẳng sắc đẳng bào (Hb 11,0 g/dL) chưa rõ nguyên nhân.',
      icdCode:
        'I63.5 | Kèm: E11.4†, G63.2*, G56.0, I10, E78.2, I70.8, D64.9',
      icdItems: [
        { code: 'I63.5', name: 'Nhồi máu não không xác định do tắc hay hẹp ở động mạch não', role: 'primary' },
        { code: 'E11.4†', name: 'Bệnh đái tháo đường không phụ thuộc insuline (Có biến chứng thần kinh)', role: 'secondary' },
        { code: 'G63.2*', name: 'Bệnh đa dây thần kinh do đái tháo đường (E10-E14 với ký tự thứ tự chung là .4†)', role: 'secondary' },
        { code: 'G56.0', name: 'Hội chứng ống cổ tay', role: 'secondary' },
        { code: 'I10', name: 'Bệnh lý tăng huyết áp', role: 'secondary' },
        { code: 'E78.2', name: 'Tăng lipid máu hỗn hợp', role: 'secondary' },
        { code: 'I70.8', name: 'Xơ vữa động mạch khác', role: 'secondary' },
        { code: 'D64.9', name: 'Thiếu máu không đặc hiệu', role: 'secondary' },
      ],
    },
    treatment: {
      principles: [
        '- Nhập viện giờ thứ 27 và nhồi máu lỗ khuyết mạch máu nhỏ → không có chỉ định tái tưới máu.',
        '- Kháng kết tập tiểu cầu kép (DAPT) ngắn hạn 21 ngày cho đột quỵ nhẹ không do tim (NIHSS = 3 ≤ 3), sau đó chuyển đơn trị lâu dài; theo dõi sát chảy máu trên nền thiếu máu nhẹ.',
        '- Statin cường độ cao đạt mục tiêu LDL-C < 1,4–1,8 mmol/L và giảm ≥ 50% so với nền.',
        '- Quản lý huyết áp: tôn trọng HA cho phép 24–48 giờ đầu (< 220/120 mmHg), tái dùng hạ áp đường uống hướng tới < 130/80 mmHg, ưu tiên ACEi hoặc ARB bảo vệ thận ĐTĐ khi ngoại trú, tránh tụt HA tư thế.',
        '- Kiểm soát đường huyết an toàn nội viện, hướng mục tiêu lâu dài HbA1c < 7,0%; chăm sóc bàn chân ĐTĐ, nẹp cổ tay ban đêm và phục hồi chức năng sớm.',
      ].join('\n'),
      specificDrugs: [
        'Định hướng đơn thuốc & tối ưu hóa điều trị:',
        '1. Kháng kết tập tiểu cầu: Aspirin 81 mg 1 viên uống sáng + Clopidogrel 75 mg 1 viên uống sáng — giới hạn DAPT đúng 21 ngày, sau đó chuyển đơn trị (Clopidogrel 75 mg/ngày hoặc Aspirin 81 mg/ngày); cân nhắc PPI nếu có yếu tố nguy cơ XHTH.',
        '2. Statin: Nâng lên Statin cường độ cao (Atorvastatin 40 mg hoặc Rosuvastatin 20 mg buổi tối), kiểm tra lại bilan lipid và men gan sau 4–12 tuần.',
        '3. Hạ áp: Amlodipine 5 mg 1 viên uống sáng (theo dõi HA tư thế đứng); khi ổn định ngoại trú và có uACR ưu tiên chuyển sang ACEi tác dụng dài hoặc ARB.',
        '4. Đái tháo đường: Metformin XR 750 mg 1 viên sáng + Gliclazide MR 30 mg 1 viên sáng ngay bữa ăn (eGFR ~74 an toàn duy trì Metformin); theo dõi sát hạ đường huyết, ngoại trú cân nhắc phối hợp SGLT2i bảo vệ tim mạch – thận.',
      ].join('\n'),
      careNutrition: [
        '- Chăm sóc bàn chân ĐTĐ: kiểm tra bàn chân hằng ngày tìm vết trầy xước, rửa nước ấm lau khô kẽ ngón, mang dép quai hậu vừa khít tránh tuột rớt.',
        '- Hội chứng ống cổ tay hai bên: hạn chế gập – duỗi hoặc tì đè cổ tay kéo dài, mang nẹp cổ tay tư thế trung tính ban đêm.',
        '- Dinh dưỡng: GUSS 20/20 (nuốt an toàn) → ăn đường miệng chế độ bệnh lý ĐTĐ, giảm muối (< 5 g/ngày), giảm chất béo bão hòa, tăng rau xanh, đủ đạm và nước.',
        '- Phòng ngừa biến chứng nằm lâu: xoay trở, vận động sớm tại giường, theo dõi phân hằng ngày.',
      ].join('\n'),
      rehab: [
        '- Vật lý trị liệu (PT): Tập vận động chủ động có trợ giúp chuyển sang kháng lực tăng dần cơ lực chân trái (đã đạt 4/5); tập ngồi vững, đứng thăng bằng và tập đi với giày dép chắc chắn/người đỡ nhẹ (chú ý nguy cơ té ngã do mất cảm giác bản thể hai bàn chân).',
        '- Hoạt động trị liệu (OT): Duy trì vận động tinh vi hai tay (tránh quá tải cổ tay) và luyện tập độc lập sinh hoạt hằng ngày (ADL).',
      ].join('\n'),
    },
    prognosis: {
      near: 'Tốt về sinh tồn và phục hồi vận động (ổ nhồi máu lỗ khuyết nhỏ ~7×9 mm, GCS 15, GUSS 20/20, sức cơ chân trái cải thiện 2+/5–3-/5 lên 4/5 sau 2 ngày, NIHSS 3 → 1 điểm). Cần phòng ngừa té ngã và theo dõi nguyên nhân thiếu máu nhẹ Hb 11,0 g/dL khi dùng DAPT.',
      far: 'Khả năng đi lại và sinh hoạt độc lập cao (kỳ vọng mRS 0–1 điểm sau 3 tháng nếu tập PHCN đều); tuy nhiên nguy cơ tái phát đột quỵ và tiến triển biến chứng mạch máu nhỏ vẫn mức trung bình – cao nếu không kiểm soát chặt HbA1c (< 7,0%), LDL-C (< 1,4–1,8 mmol/L) và huyết áp lâu dài.',
    },
    prevention: [
      '- Bổ sung tầm soát trước/khi xuất viện: uACR niệu, Ferritin, sắt huyết thanh, hồng cầu lưới, FOBT tìm máu ẩn trong phân, Vitamin B12 và khám đáy mắt định kỳ ĐTĐ.',
      '- Giáo dục bệnh nhân và gia đình: tuyệt đối không tự ý ngưng thuốc; nhớ mốc chuyển từ DAPT sang đơn trị sau đúng 21 ngày; trang bị máy đo HA và đường huyết mao mạch tại nhà; nhận biết dấu hiệu đột quỵ tái phát (F.A.S.T.), hạ đường huyết và xuất huyết tiêu hóa.',
      '- Tái khám sau xuất viện 2 tuần (đánh giá HA, chuyển đơn trị ngày thứ 21, xem kết quả bilan thiếu máu và uACR) và sau 4–12 tuần (kiểm tra lại HbA1c, LDL-C, men gan, đo EMG/NCS hai tay và hai chân).',
    ].join('\n'),
  };
}
