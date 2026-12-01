import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Baby,
  Brain,
  Calculator,
  Check,
  ChevronUp,
  Copy,
  HeartPulse,
  PlusCircle,
  Stethoscope,
  Wind,
  X,
} from 'lucide-react';
import type { Specialty } from '../types/record';

export type CalculatorId =
  | 'gcs'
  | 'mmrc'
  | 'nihss'
  | 'mrs'
  | 'kps'
  | 'curb65'
  | 'nyha'
  | 'apgar'
  | 'bishop';

export type CalculatorInsertTarget =
  | 'generalNote'
  | 'neuroMsk'
  | 'chestLung'
  | 'chestHeart'
  | 'sanPelvic'
  | 'nhiGrowth'
  | 'summary';

export interface CalculatorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertResult: (target: CalculatorInsertTarget, text: string) => void;
  defaultSpecialty?: Specialty;
}

const TARGET_OPTIONS: { value: CalculatorInsertTarget; label: string }[] = [
  { value: 'generalNote', label: 'Khám toàn trạng / Sinh hiệu' },
  { value: 'neuroMsk', label: 'Khám Thần kinh - CXK' },
  { value: 'chestLung', label: 'Khám Hô hấp' },
  { value: 'chestHeart', label: 'Khám Tim mạch' },
  { value: 'sanPelvic', label: 'Khám Sản khoa' },
  { value: 'nhiGrowth', label: 'Khám Nhi khoa' },
  { value: 'summary', label: 'Tóm tắt bệnh án' },
];

const CALCULATOR_TABS: {
  id: CalculatorId;
  name: string;
  badge: string;
  defaultTarget: CalculatorInsertTarget;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'gcs', name: 'Glasgow (GCS)', badge: 'Thần kinh', defaultTarget: 'neuroMsk', icon: Brain },
  { id: 'mmrc', name: 'mMRC', badge: 'Hô hấp', defaultTarget: 'chestLung', icon: Wind },
  { id: 'nihss', name: 'NIHSS rút gọn', badge: 'Đột quỵ', defaultTarget: 'neuroMsk', icon: Brain },
  { id: 'mrs', name: 'mRS', badge: 'Chức năng', defaultTarget: 'neuroMsk', icon: Activity },
  { id: 'kps', name: 'KPS', badge: 'Toàn trạng', defaultTarget: 'generalNote', icon: Stethoscope },
  { id: 'curb65', name: 'CURB-65', badge: 'Viêm phổi', defaultTarget: 'chestLung', icon: Wind },
  { id: 'nyha', name: 'NYHA', badge: 'Tim mạch', defaultTarget: 'chestHeart', icon: HeartPulse },
  { id: 'apgar', name: 'Apgar', badge: 'Nhi sơ sinh', defaultTarget: 'nhiGrowth', icon: Baby },
  { id: 'bishop', name: 'Bishop', badge: 'Sản khoa', defaultTarget: 'sanPelvic', icon: Activity },
];

const NIHSS_ITEMS: {
  key: string;
  label: string;
  options: { score: number; text: string }[];
}[] = [
  {
    key: '1a',
    label: '1a. Mức độ ý thức',
    options: [
      { score: 0, text: '0 – Tỉnh táo hoàn toàn' },
      { score: 1, text: '1 – Lơ mơ, kích thích nhẹ tỉnh' },
      { score: 2, text: '2 – U ám, cần kích thích lặp lại/mạnh' },
      { score: 3, text: '3 – Hôn mê sâu, chỉ đáp ứng phản xạ' },
    ],
  },
  {
    key: '1b',
    label: '1b. Hỏi tháng hiện tại & tuổi',
    options: [
      { score: 0, text: '0 – Trả lời đúng cả 2' },
      { score: 1, text: '1 – Trả lời đúng 1 câu' },
      { score: 2, text: '2 – Không trả lời đúng câu nào' },
    ],
  },
  {
    key: '1c',
    label: '1c. Thực hiện 2 mệnh lệnh (nhắm mở mắt, nắm mở tay)',
    options: [
      { score: 0, text: '0 – Thực hiện đúng cả 2' },
      { score: 1, text: '1 – Thực hiện đúng 1 lệnh' },
      { score: 2, text: '2 – Không thực hiện đúng lệnh nào' },
    ],
  },
  {
    key: '2',
    label: '2. Vận nhãn ngang',
    options: [
      { score: 0, text: '0 – Bình thường' },
      { score: 1, text: '1 – Liệt liếc mắt không hoàn toàn' },
      { score: 2, text: '2 – Liệt liếc hoàn toàn / quay mắt cưỡng bức' },
    ],
  },
  {
    key: '3',
    label: '3. Thị trường',
    options: [
      { score: 0, text: '0 – Không mất thị trường' },
      { score: 1, text: '1 – Bán manh góc phần tư' },
      { score: 2, text: '2 – Bán manh hoàn toàn cùng bên' },
      { score: 3, text: '3 – Mù vỏ não / bán manh hai bên' },
    ],
  },
  {
    key: '4',
    label: '4. Liệt mặt',
    options: [
      { score: 0, text: '0 – Cử động đối xứng bình thường' },
      { score: 1, text: '1 – Liệt nhẹ (mờ rãnh mũi má)' },
      { score: 2, text: '2 – Liệt phần dưới mặt rõ' },
      { score: 3, text: '3 – Liệt hoàn toàn một hoặc hai bên mặt' },
    ],
  },
  {
    key: '5a',
    label: '5a. Vận động tay trái (giữ 90°/45° trong 10 giây)',
    options: [
      { score: 0, text: '0 – Giữ đủ 10 giây, không rơi' },
      { score: 1, text: '1 – Rơi nhẹ nhưng không chạm giường' },
      { score: 2, text: '2 – Có nỗ lực chống trọng lực, rơi chạm giường < 10 giây' },
      { score: 3, text: '3 – Không thắng được trọng lực, rơi ngay' },
      { score: 4, text: '4 – Không cử động (liệt hoàn toàn)' },
    ],
  },
  {
    key: '5b',
    label: '5b. Vận động tay phải (giữ 90°/45° trong 10 giây)',
    options: [
      { score: 0, text: '0 – Giữ đủ 10 giây, không rơi' },
      { score: 1, text: '1 – Rơi nhẹ nhưng không chạm giường' },
      { score: 2, text: '2 – Có nỗ lực chống trọng lực, rơi chạm giường < 10 giây' },
      { score: 3, text: '3 – Không thắng được trọng lực, rơi ngay' },
      { score: 4, text: '4 – Không cử động (liệt hoàn toàn)' },
    ],
  },
  {
    key: '6a',
    label: '6a. Vận động chân trái (giữ 30° trong 5 giây)',
    options: [
      { score: 0, text: '0 – Giữ đủ 5 giây, không rơi' },
      { score: 1, text: '1 – Rơi nhẹ trước 5 giây nhưng không chạm giường' },
      { score: 2, text: '2 – Có nỗ lực chống trọng lực, rơi chạm giường < 5 giây' },
      { score: 3, text: '3 – Không thắng được trọng lực, rơi ngay' },
      { score: 4, text: '4 – Không cử động (liệt hoàn toàn)' },
    ],
  },
  {
    key: '6b',
    label: '6b. Vận động chân phải (giữ 30° trong 5 giây)',
    options: [
      { score: 0, text: '0 – Giữ đủ 5 giây, không rơi' },
      { score: 1, text: '1 – Rơi nhẹ trước 5 giây nhưng không chạm giường' },
      { score: 2, text: '2 – Có nỗ lực chống trọng lực, rơi chạm giường < 5 giây' },
      { score: 3, text: '3 – Không thắng được trọng lực, rơi ngay' },
      { score: 4, text: '4 – Không cử động (liệt hoàn toàn)' },
    ],
  },
  {
    key: '7',
    label: '7. Thất điều chi (ngón tay chỉ mũi / gót chân đầu gối)',
    options: [
      { score: 0, text: '0 – Không thất điều' },
      { score: 1, text: '1 – Thất điều ở 1 chi' },
      { score: 2, text: '2 – Thất điều ở ≥ 2 chi' },
    ],
  },
  {
    key: '8',
    label: '8. Cảm giác nông',
    options: [
      { score: 0, text: '0 – Bình thường' },
      { score: 1, text: '1 – Giảm cảm giác nhẹ đến trung bình' },
      { score: 2, text: '2 – Mất cảm giác nặng hoặc hoàn toàn' },
    ],
  },
  {
    key: '9',
    label: '9. Ngôn ngữ',
    options: [
      { score: 0, text: '0 – Không thất ngôn' },
      { score: 1, text: '1 – Thất ngôn nhẹ đến trung bình' },
      { score: 2, text: '2 – Thất ngôn nặng' },
      { score: 3, text: '3 – Câm / thất ngôn toàn bộ' },
    ],
  },
  {
    key: '10',
    label: '10. Loạn vận ngôn (nói đớ)',
    options: [
      { score: 0, text: '0 – Nói rõ bình thường' },
      { score: 1, text: '1 – Nói đớ nhẹ – trung bình, còn hiểu được' },
      { score: 2, text: '2 – Nói đớ nặng không hiểu được / câm' },
    ],
  },
  {
    key: '11',
    label: '11. Bỏ qua / Không chú ý (Neglect)',
    options: [
      { score: 0, text: '0 – Không bất thường' },
      { score: 1, text: '1 – Bỏ qua ở 1 kênh (thị giác hoặc xúc giác)' },
      { score: 2, text: '2 – Bỏ qua nặng ở > 1 kênh giác quan' },
    ],
  },
];

const MMRC_OPTIONS = [
  { grade: 0, text: 'Độ 0: Chỉ khó thở khi gắng sức mạnh' },
  { grade: 1, text: 'Độ 1: Khó thở khi đi nhanh trên đường bằng hoặc đi lên dốc nhẹ' },
  { grade: 2, text: 'Độ 2: Đi bộ chậm hơn người cùng tuổi vì khó thở hoặc phải dừng lại để thở khi đi theo nhịp bình thường' },
  { grade: 3, text: 'Độ 3: Phải dừng lại để thở sau khi đi khoảng 100m hoặc vài phút trên đường bằng' },
  { grade: 4, text: 'Độ 4: Quá khó thở không thể ra khỏi nhà hoặc khó thở khi mặc/thay quần áo' },
];

const MRS_OPTIONS = [
  { score: 0, text: '0 điểm: Không có triệu chứng' },
  { score: 1, text: '1 điểm: Không tàn tật đáng kể, thực hiện được mọi hoạt động thường ngày dù còn triệu chứng nhẹ' },
  { score: 2, text: '2 điểm: Tàn tật nhẹ, không làm được một số việc trước đây nhưng tự phục vụ không cần trợ giúp' },
  { score: 3, text: '3 điểm: Tàn tật trung bình, cần hỗ trợ một phần nhưng tự đi lại không cần người dìu' },
  { score: 4, text: '4 điểm: Tàn tật trung bình – nặng, không tự đi lại và không tự vệ sinh cá nhân nếu thiếu hỗ trợ' },
  { score: 5, text: '5 điểm: Tàn tật nặng, nằm liệt giường, tiêu tiểu không tự chủ, cần chăm sóc liên tục' },
  { score: 6, text: '6 điểm: Tử vong' },
];

const KPS_OPTIONS = [
  { score: 100, text: '100 – Bình thường, không triệu chứng bệnh' },
  { score: 90, text: '90 – Sinh hoạt bình thường, triệu chứng nhẹ' },
  { score: 80, text: '80 – Sinh hoạt bình thường với nỗ lực, có triệu chứng rõ' },
  { score: 70, text: '70 – Tự chăm sóc bản thân, không làm được việc bình thường' },
  { score: 60, text: '60 – Cần trợ giúp thỉnh thoảng, tự lo phần lớn nhu cầu' },
  { score: 50, text: '50 – Cần trợ giúp đáng kể và chăm sóc y tế thường xuyên' },
  { score: 40, text: '40 – Tàn tật, cần chăm sóc và hỗ trợ đặc biệt' },
  { score: 30, text: '30 – Tàn tật nặng, cần nhập viện điều trị' },
  { score: 20, text: '20 – Bệnh rất nặng, cần nằm viện điều trị tích cực' },
  { score: 10, text: '10 – Hấp hối, tiến triển tử vong nhanh' },
  { score: 0, text: '0 – Tử vong' },
];

const NYHA_OPTIONS = [
  { grade: 'I', text: 'Độ I: Không hạn chế vận động thể lực; gắng sức thông thường không gây mệt, khó thở hay hồi hộp' },
  { grade: 'II', text: 'Độ II: Hạn chế nhẹ vận động thể lực; khỏe khi nghỉ, gắng sức thông thường gây mệt, khó thở hoặc hồi hộp' },
  { grade: 'III', text: 'Độ III: Hạn chế nhiều vận động thể lực; khỏe khi nghỉ, gắng sức nhẹ đã gây triệu chứng' },
  { grade: 'IV', text: 'Độ IV: Không thể thực hiện bất kỳ gắng sức nào; triệu chứng suy tim xuất hiện ngay cả khi nghỉ ngơi' },
];

const APGAR_CRITERIA = [
  { key: 'a', label: 'Màu da (Appearance)', opts: ['0 – Tím tái / trắng bệch toàn thân', '1 – Thân hồng, đầu chi tím', '2 – Hồng hào toàn thân'] },
  { key: 'p', label: 'Nhịp tim (Pulse)', opts: ['0 – Không có', '1 – < 100 lần/phút', '2 – ≥ 100 lần/phút'] },
  { key: 'g', label: 'Phản xạ kích thích (Grimace)', opts: ['0 – Không đáp ứng', '1 – Nhăn mặt nhẹ', '2 – Khóc to / ho / hắt hơi'] },
  { key: 'act', label: 'Trương lực cơ (Activity)', opts: ['0 – Mềm nhẽo', '1 – Gập nhẹ tứ chi', '2 – Cử động tích cực'] },
  { key: 'r', label: 'Hô hấp (Respiration)', opts: ['0 – Không thở', '1 – Thở chậm, không đều / rên nhẹ', '2 – Thở đều, khóc to'] },
];

export const CalculatorsModal: React.FC<CalculatorsModalProps> = ({
  isOpen,
  onClose,
  onInsertResult,
  defaultSpecialty,
}) => {
  const initialTab: CalculatorId =
    defaultSpecialty === 'san'
      ? 'bishop'
      : defaultSpecialty === 'nhi'
        ? 'apgar'
        : 'gcs';

  const [activeTab, setActiveTab] = useState<CalculatorId>(initialTab);
  const [target, setTarget] = useState<CalculatorInsertTarget>('neuroMsk');
  const [targetMenuOpen, setTargetMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(1);
  const [copied, setCopied] = useState(false);
  const targetMenuRef = useRef<HTMLDivElement | null>(null);
  const targetTriggerRef = useRef<HTMLButtonElement | null>(null);

  // 1. GCS
  const [gcsE, setGcsE] = useState(4);
  const [gcsV, setGcsV] = useState(5);
  const [gcsM, setGcsM] = useState(6);

  // 2. mMRC
  const [mmrc, setMmrc] = useState(0);

  // 3. NIHSS
  const [nihss, setNihss] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const item of NIHSS_ITEMS) init[item.key] = 0;
    return init;
  });

  // 4. mRS
  const [mrs, setMrs] = useState(2);

  // 5. KPS
  const [kps, setKps] = useState(90);

  // 6. CURB-65
  const [curb, setCurb] = useState({
    c: false,
    u: false,
    r: false,
    b: false,
    age65: false,
  });

  // 7. NYHA
  const [nyha, setNyha] = useState<'I' | 'II' | 'III' | 'IV'>('II');

  // 8. Apgar (1' & 5')
  const [apgar1, setApgar1] = useState<Record<string, number>>({ a: 2, p: 2, g: 2, act: 2, r: 2 });
  const [apgar5, setApgar5] = useState<Record<string, number>>({ a: 2, p: 2, g: 2, act: 2, r: 2 });

  // 9. Bishop
  const [bishop, setBishop] = useState({
    dilation: 1,
    effacement: 1,
    station: 1,
    consistency: 1,
    position: 1,
  });

  useEffect(() => {
    if (!isOpen) {
      setTargetMenuOpen(false);
      return;
    }
    if (defaultSpecialty === 'san') {
      setActiveTab('bishop');
      setTarget('sanPelvic');
    } else if (defaultSpecialty === 'nhi') {
      setActiveTab('apgar');
      setTarget('nhiGrowth');
    } else {
      setActiveTab('gcs');
      setTarget('neuroMsk');
    }
  }, [isOpen, defaultSpecialty]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (targetMenuOpen) {
          e.preventDefault();
          e.stopPropagation();
          setTargetMenuOpen(false);
          targetTriggerRef.current?.focus();
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, targetMenuOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !targetMenuOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (targetMenuRef.current && !targetMenuRef.current.contains(e.target as Node)) {
        setTargetMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isOpen, targetMenuOpen]);

  const handleSelectTab = (tabId: CalculatorId) => {
    setActiveTab(tabId);
    const meta = CALCULATOR_TABS.find((t) => t.id === tabId);
    if (meta) setTarget(meta.defaultTarget);
  };

  const resultOutput = useMemo(() => {
    switch (activeTab) {
      case 'gcs': {
        const total = gcsE + gcsV + gcsM;
        const severity =
          total >= 13
            ? 'Rối loạn tri giác nhẹ / tỉnh (13–15)'
            : total >= 9
              ? 'Rối loạn tri giác trung bình (9–12)'
              : 'Hôn mê nặng (≤ 8)';
        return {
          badge: `${total}/15 điểm`,
          summary: severity,
          text: `Glasgow (GCS): ${total}/15 điểm (E${gcsE} V${gcsV} M${gcsM}) — ${severity}.`,
        };
      }
      case 'mmrc': {
        const opt = MMRC_OPTIONS.find((o) => o.grade === mmrc) ?? MMRC_OPTIONS[0];
        return {
          badge: `mMRC độ ${mmrc}`,
          summary: opt.text,
          text: `Khó thở theo thang điểm mMRC: ${opt.text}.`,
        };
      }
      case 'nihss': {
        const total = Object.values(nihss).reduce((acc, v) => acc + v, 0);
        const level =
          total === 0
            ? 'Không có khiếm khuyết thần kinh'
            : total <= 4
              ? 'Đột quỵ mức độ nhẹ'
              : total <= 15
                ? 'Đột quỵ mức độ trung bình'
                : total <= 20
                  ? 'Đột quỵ mức độ trung bình – nặng'
                  : 'Đột quỵ mức độ nặng';
        const nonZero = NIHSS_ITEMS.filter((i) => (nihss[i.key] ?? 0) > 0)
          .map((i) => `${i.key}: ${nihss[i.key]}đ`)
          .join(', ');
        return {
          badge: `${total}/42 điểm`,
          summary: level,
          text: `Thang điểm NIHSS = ${total}/42 điểm (${level})${nonZero ? ` [${nonZero}]` : ''}.`,
        };
      }
      case 'mrs': {
        const opt = MRS_OPTIONS.find((o) => o.score === mrs) ?? MRS_OPTIONS[0];
        return {
          badge: `mRS ${mrs}/6`,
          summary: opt.text,
          text: `Thang điểm Rankin sửa đổi (mRS) = ${opt.text}.`,
        };
      }
      case 'kps': {
        const opt = KPS_OPTIONS.find((o) => o.score === kps) ?? KPS_OPTIONS[0];
        return {
          badge: `KPS ${kps}%`,
          summary: opt.text,
          text: `Chỉ số toàn trạng Karnofsky (KPS): ${kps}/100 điểm (${opt.text.replace(/^\d+\s–\s/, '')}).`,
        };
      }
      case 'curb65': {
        const total =
          Number(curb.c) +
          Number(curb.u) +
          Number(curb.r) +
          Number(curb.b) +
          Number(curb.age65);
        const advice =
          total <= 1
            ? 'Nguy cơ thấp — Cân nhắc điều trị ngoại trú'
            : total === 2
              ? 'Nguy cơ trung bình — Nhập viện theo dõi / điều trị nội trú ngắn hạn'
              : 'Nguy cơ cao — Nhập viện điều trị nội trú (cân nhắc ICU nếu ≥ 4 điểm)';
        const positives = [
          curb.c ? 'Lú lẫn (C)' : '',
          curb.u ? 'Ure > 7 mmol/L (U)' : '',
          curb.r ? 'Nhịp thở ≥ 30 l/ph (R)' : '',
          curb.b ? 'HA < 90/60 mmHg (B)' : '',
          curb.age65 ? 'Tuổi ≥ 65' : '',
        ]
          .filter(Boolean)
          .join(', ');
        return {
          badge: `CURB-65: ${total}/5`,
          summary: advice,
          text: `Thang điểm CURB-65 = ${total}/5 điểm${positives ? ` (${positives})` : ''} — ${advice}.`,
        };
      }
      case 'nyha': {
        const opt = NYHA_OPTIONS.find((o) => o.grade === nyha) ?? NYHA_OPTIONS[0];
        return {
          badge: `NYHA ${nyha}`,
          summary: opt.text,
          text: `Phân độ suy tim theo NYHA: ${opt.text}.`,
        };
      }
      case 'apgar': {
        const sum1 = Object.values(apgar1).reduce((a, b) => a + b, 0);
        const sum5 = Object.values(apgar5).reduce((a, b) => a + b, 0);
        const classify = (s: number) =>
          s >= 8 ? 'Trẻ ổn định' : s >= 4 ? 'Ngạt nhẹ–trung bình' : 'Ngạt nặng, cần hồi sức tích cực';
        return {
          badge: `1': ${sum1}/10 · 5': ${sum5}/10`,
          summary: `Phút 1: ${classify(sum1)} | Phút 5: ${classify(sum5)}`,
          text: `Chỉ số Apgar: Phút 1 = ${sum1}/10 điểm (${classify(sum1)}); Phút 5 = ${sum5}/10 điểm (${classify(sum5)}).`,
        };
      }
      case 'bishop': {
        const total =
          bishop.dilation +
          bishop.effacement +
          bishop.station +
          bishop.consistency +
          bishop.position;
        const interp =
          total >= 8
            ? 'Cổ tử cung chín muồi, thuận lợi khởi phát chuyển dạ'
            : total >= 6
              ? 'Trung gian, cân nhắc làm chín muồi cổ tử cung'
              : 'Cổ tử cung chưa thuận lợi cho khởi phát chuyển dạ';
        return {
          badge: `Bishop ${total}/13`,
          summary: interp,
          text: `Chỉ số Bishop = ${total}/13 điểm (Mở: ${bishop.dilation}, Xóa: ${bishop.effacement}, Lọt: ${bishop.station}, Mật độ: ${bishop.consistency}, Hướng: ${bishop.position}) — ${interp}.`,
        };
      }
    }
  }, [activeTab, gcsE, gcsV, gcsM, mmrc, nihss, mrs, kps, curb, nyha, apgar1, apgar5, bishop]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(resultOutput.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard might be blocked in non-HTTPS contexts
    }
  };

  const handleInsert = () => {
    setTargetMenuOpen(false);
    onInsertResult(target, resultOutput.text);
    onClose();
  };

  const selectedTargetOption =
    TARGET_OPTIONS.find((t) => t.value === target) ?? TARGET_OPTIONS[0];

  const openTargetMenu = () => {
    const currentIdx = Math.max(
      0,
      TARGET_OPTIONS.findIndex((t) => t.value === target),
    );
    setHighlightedIndex(currentIdx);
    setTargetMenuOpen(true);
  };

  const handleSelectTarget = (value: CalculatorInsertTarget) => {
    setTarget(value);
    setTargetMenuOpen(false);
    targetTriggerRef.current?.focus();
  };

  const handleTargetMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (targetMenuOpen) {
        e.preventDefault();
        e.stopPropagation();
        setTargetMenuOpen(false);
        targetTriggerRef.current?.focus();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!targetMenuOpen) {
        openTargetMenu();
        return;
      }
      setHighlightedIndex((prev) => (prev + 1) % TARGET_OPTIONS.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!targetMenuOpen) {
        openTargetMenu();
        return;
      }
      setHighlightedIndex((prev) => (prev - 1 + TARGET_OPTIONS.length) % TARGET_OPTIONS.length);
      return;
    }

    if (e.key === 'Enter' && targetMenuOpen && e.target === targetTriggerRef.current) {
      e.preventDefault();
      const chosen = TARGET_OPTIONS[highlightedIndex];
      if (chosen) handleSelectTarget(chosen.value);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calculators-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-4xl sm:rounded-2xl sm:border sm:border-sky-200 dark:bg-slate-900 dark:sm:border-slate-700">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="calculators-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Thang điểm lâm sàng
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                9 thang điểm chuẩn chuyên khoa — tính nhanh và chèn thẳng vào bệnh án
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs thang điểm */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-sky-50/50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
          {CALCULATOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-cyan-600 text-white shadow-sm dark:bg-cyan-500 dark:text-slate-950'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.name}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    active
                      ? 'bg-white/20 text-white dark:bg-slate-950/20 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'gcs' && (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  Mở mắt (E: 1–4)
                </h3>
                <div className="space-y-1.5">
                  {[
                    { v: 4, l: '4 – Mở mắt tự nhiên' },
                    { v: 3, l: '3 – Mở khi gọi' },
                    { v: 2, l: '2 – Mở khi kích thích đau' },
                    { v: 1, l: '1 – Không mở mắt' },
                  ].map((o) => (
                    <label
                      key={o.v}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                        gcsE === o.v
                          ? 'border-cyan-500 bg-cyan-50 font-semibold text-cyan-900 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="gcsE"
                        checked={gcsE === o.v}
                        onChange={() => setGcsE(o.v)}
                        className="accent-cyan-600"
                      />
                      <span>{o.l}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  Lời nói (V: 1–5)
                </h3>
                <div className="space-y-1.5">
                  {[
                    { v: 5, l: '5 – Trả lời đúng, định hướng tốt' },
                    { v: 4, l: '4 – Lẫn lộn, mất định hướng' },
                    { v: 3, l: '3 – Nói từ rời rạc, vô nghĩa' },
                    { v: 2, l: '2 – Phát âm ú ớ không thành tiếng' },
                    { v: 1, l: '1 – Không đáp ứng lời nói' },
                  ].map((o) => (
                    <label
                      key={o.v}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                        gcsV === o.v
                          ? 'border-cyan-500 bg-cyan-50 font-semibold text-cyan-900 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="gcsV"
                        checked={gcsV === o.v}
                        onChange={() => setGcsV(o.v)}
                        className="accent-cyan-600"
                      />
                      <span>{o.l}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  Vận động (M: 1–6)
                </h3>
                <div className="space-y-1.5">
                  {[
                    { v: 6, l: '6 – Làm đúng theo lệnh' },
                    { v: 5, l: '5 – Đáp ứng đau định khu (gạt đúng)' },
                    { v: 4, l: '4 – Co chi né tránh đau' },
                    { v: 3, l: '3 – Gấp cứng mất vỏ' },
                    { v: 2, l: '2 – Duỗi cứng mất não' },
                    { v: 1, l: '1 – Không đáp ứng vận động' },
                  ].map((o) => (
                    <label
                      key={o.v}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                        gcsM === o.v
                          ? 'border-cyan-500 bg-cyan-50 font-semibold text-cyan-900 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name="gcsM"
                        checked={gcsM === o.v}
                        onChange={() => setGcsM(o.v)}
                        className="accent-cyan-600"
                      />
                      <span>{o.l}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mmrc' && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Chọn mức độ khó thở theo thang điểm mMRC (0–4):
              </p>
              {MMRC_OPTIONS.map((opt) => (
                <label
                  key={opt.grade}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition ${
                    mmrc === opt.grade
                      ? 'border-cyan-500 bg-cyan-50 font-medium text-cyan-950 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-100'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="mmrc"
                    checked={mmrc === opt.grade}
                    onChange={() => setMmrc(opt.grade)}
                    className="mt-0.5 accent-cyan-600"
                  />
                  <span>{opt.text}</span>
                </label>
              ))}
            </div>
          )}

          {activeTab === 'nihss' && (
            <div className="grid gap-3 md:grid-cols-2">
              {NIHSS_ITEMS.map((item) => (
                <div
                  key={item.key}
                  className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                >
                  <label
                    htmlFor={`nihss-${item.key}`}
                    className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    {item.label}
                  </label>
                  <select
                    id={`nihss-${item.key}`}
                    value={nihss[item.key] ?? 0}
                    onChange={(e) =>
                      setNihss((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {item.options.map((opt) => (
                      <option key={opt.score} value={opt.score}>
                        {opt.text}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'mrs' && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Thang điểm Rankin sửa đổi (Modified Rankin Scale 0–6):
              </p>
              {MRS_OPTIONS.map((opt) => (
                <label
                  key={opt.score}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition ${
                    mrs === opt.score
                      ? 'border-cyan-500 bg-cyan-50 font-medium text-cyan-950 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-100'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="mrs"
                    checked={mrs === opt.score}
                    onChange={() => setMrs(opt.score)}
                    className="mt-0.5 accent-cyan-600"
                  />
                  <span>{opt.text}</span>
                </label>
              ))}
            </div>
          )}

          {activeTab === 'kps' && (
            <div className="grid gap-2 sm:grid-cols-2">
              {KPS_OPTIONS.map((opt) => (
                <label
                  key={opt.score}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition ${
                    kps === opt.score
                      ? 'border-cyan-500 bg-cyan-50 font-semibold text-cyan-950 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-100'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="kps"
                    checked={kps === opt.score}
                    onChange={() => setKps(opt.score)}
                    className="mt-0.5 accent-cyan-600"
                  />
                  <span>{opt.text}</span>
                </label>
              ))}
            </div>
          )}

          {activeTab === 'curb65' && (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Đánh dấu các tiêu chí hiện có trong thang điểm CURB-65 (Viêm phổi cộng đồng):
              </p>
              {[
                { key: 'c' as const, label: 'C (Confusion): Rối loạn ý thức / lú lẫn mới khởi phát (+1)' },
                { key: 'u' as const, label: 'U (Urea): Ure máu > 7 mmol/L hoặc BUN > 19 mg/dL (+1)' },
                { key: 'r' as const, label: 'R (Respiratory rate): Nhịp thở ≥ 30 lần/phút (+1)' },
                {
                  key: 'b' as const,
                  label: 'B (Blood pressure): HATT < 90 mmHg hoặc HATTr ≤ 60 mmHg (+1)',
                },
                { key: 'age65' as const, label: '65: Tuổi bệnh nhân ≥ 65 tuổi (+1)' },
              ].map((item) => (
                <label
                  key={item.key}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                    curb[item.key]
                      ? 'border-cyan-500 bg-cyan-50 font-medium text-cyan-950 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-100'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={curb[item.key]}
                    onChange={(e) =>
                      setCurb((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-cyan-600"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          )}

          {activeTab === 'nyha' && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Phân độ suy tim chức năng theo Hiệp hội Tim mạch New York (NYHA I–IV):
              </p>
              {NYHA_OPTIONS.map((opt) => (
                <label
                  key={opt.grade}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition ${
                    nyha === opt.grade
                      ? 'border-cyan-500 bg-cyan-50 font-medium text-cyan-950 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-100'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="nyha"
                    checked={nyha === opt.grade}
                    onChange={() => setNyha(opt.grade as 'I' | 'II' | 'III' | 'IV')}
                    className="mt-0.5 accent-cyan-600"
                  />
                  <span>{opt.text}</span>
                </label>
              ))}
            </div>
          )}

          {activeTab === 'apgar' && (
            <div className="grid gap-4 md:grid-cols-2">
              {[
                { title: 'Apgar Phút thứ 1', state: apgar1, setState: setApgar1 },
                { title: 'Apgar Phút thứ 5', state: apgar5, setState: setApgar5 },
              ].map((panel) => (
                <div
                  key={panel.title}
                  className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                >
                  <h3 className="mb-2.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                    {panel.title}
                  </h3>
                  <div className="space-y-2.5">
                    {APGAR_CRITERIA.map((c) => (
                      <div key={c.key}>
                        <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {c.label}
                        </div>
                        <select
                          value={panel.state[c.key] ?? 2}
                          onChange={(e) =>
                            panel.setState((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                        >
                          {c.opts.map((label, idx) => (
                            <option key={idx} value={idx}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'bishop' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  key: 'dilation' as const,
                  label: 'Độ mở cổ tử cung',
                  opts: [
                    { v: 0, l: '0 – Đóng (0 cm)' },
                    { v: 1, l: '1 – 1–2 cm' },
                    { v: 2, l: '2 – 3–4 cm' },
                    { v: 3, l: '3 – ≥ 5 cm' },
                  ],
                },
                {
                  key: 'effacement' as const,
                  label: 'Độ xóa cổ tử cung',
                  opts: [
                    { v: 0, l: '0 – 0–30%' },
                    { v: 1, l: '1 – 40–50%' },
                    { v: 2, l: '2 – 60–70%' },
                    { v: 3, l: '3 – ≥ 80%' },
                  ],
                },
                {
                  key: 'station' as const,
                  label: 'Độ lọt ngôi thai (Station)',
                  opts: [
                    { v: 0, l: '0 – -3' },
                    { v: 1, l: '1 – -2' },
                    { v: 2, l: '2 – -1 hoặc 0' },
                    { v: 3, l: '3 – +1 hoặc +2' },
                  ],
                },
                {
                  key: 'consistency' as const,
                  label: 'Mật độ cổ tử cung',
                  opts: [
                    { v: 0, l: '0 – Chắc' },
                    { v: 1, l: '1 – Trung bình' },
                    { v: 2, l: '2 – Mềm' },
                  ],
                },
                {
                  key: 'position' as const,
                  label: 'Vị trí / Hướng cổ tử cung',
                  opts: [
                    { v: 0, l: '0 – Chúc sau' },
                    { v: 1, l: '1 – Trung gian' },
                    { v: 2, l: '2 – Hướng trước' },
                  ],
                },
              ].map((field) => (
                <div
                  key={field.key}
                  className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                >
                  <label
                    htmlFor={`bishop-${field.key}`}
                    className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    {field.label}
                  </label>
                  <select
                    id={`bishop-${field.key}`}
                    value={bishop[field.key]}
                    onChange={(e) =>
                      setBishop((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {field.opts.map((o) => (
                      <option key={o.v} value={o.v}>
                        {o.l}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer: Kết quả + Chọn mục chèn + Nút Chèn */}
        <div className="relative z-20 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/80">
          <div className="mb-3 rounded-xl border border-cyan-200 bg-white p-3 dark:border-cyan-800/60 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-cyan-600 px-2.5 py-1 text-xs font-bold text-white dark:bg-cyan-500 dark:text-slate-950">
                  {resultOutput.badge}
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {resultOutput.summary}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
              {resultOutput.text}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <label
                htmlFor="calc-insert-target"
                className="shrink-0 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Chèn vào mục:
              </label>
              <div
                ref={targetMenuRef}
                onKeyDown={handleTargetMenuKeyDown}
                className="relative min-w-0 flex-1 sm:max-w-xs"
              >
                {targetMenuOpen && (
                  <div
                    id="calc-insert-target-listbox"
                    role="listbox"
                    aria-label="Chọn mục chèn kết quả"
                    className="absolute bottom-full left-0 right-0 z-30 mb-1.5 max-h-[min(280px,45dvh)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl sm:min-w-[260px] dark:border-slate-700 dark:bg-slate-800"
                  >
                    {TARGET_OPTIONS.map((t, idx) => {
                      const isSelected = t.value === target;
                      const isHighlighted = idx === highlightedIndex;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onFocus={() => setHighlightedIndex(idx)}
                          onClick={() => handleSelectTarget(t.value)}
                          className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition sm:min-h-[38px] ${
                            isSelected
                              ? 'bg-cyan-50 font-semibold text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200'
                              : isHighlighted
                                ? 'bg-slate-100 text-slate-900 dark:bg-slate-700/70 dark:text-slate-100'
                                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700/70'
                          }`}
                        >
                          <span className="truncate">{t.label}</span>
                          {isSelected && (
                            <Check
                              className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  ref={targetTriggerRef}
                  type="button"
                  id="calc-insert-target"
                  aria-haspopup="listbox"
                  aria-expanded={targetMenuOpen}
                  aria-controls="calc-insert-target-listbox"
                  onClick={() => {
                    if (targetMenuOpen) {
                      setTargetMenuOpen(false);
                    } else {
                      openTargetMenu();
                    }
                  }}
                  className="flex min-h-[40px] w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-xs font-medium text-slate-800 transition hover:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-cyan-500"
                >
                  <span className="truncate">{selectedTargetOption.label}</span>
                  <ChevronUp
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400 ${
                      targetMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleInsert}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-cyan-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-cyan-700 dark:bg-cyan-500 dark:text-slate-950 dark:hover:bg-cyan-400"
              >
                <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Chèn kết quả vào bệnh án</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalculatorsModal;
