export type ViewMode =
  | 'compare'      // Split screen: Normal (left) vs Uncontrolled (right)
  | 'normal'       // Full screen: Normal cell division (Mode 1)
  | 'uncontrolled' // Full screen: Uncontrolled cell division / Tumor formation (Mode 2)
  | 'cell-inspect' // Single animal cell 3D anatomy explorer
  | 'division-stages'; // Single cell step-by-step mitosis division explorer

export type SimulationStatus = 'idle' | 'running' | 'paused';

export type SpecializedCellType = 'plant' | 'neuron' | 'rbc';

export interface MitosisStageInfo {
  id: number;
  name: string;
  shortName: string;
  progressRange: [number, number];
  description: string;
  checkpointNote: string;
}

export interface ChartDataPoint {
  time: number; // simulated seconds
  normalCount: number;
  uncontrolledCount: number;
}

export interface ProjectedAnnotation {
  id: string;
  label: string;
  detail: string;
  x: number; // percentage 0..100 within pane
  y: number; // percentage 0..100 within pane
  pane: 'left' | 'right' | 'full';
  accent: 'teal' | 'rose' | 'amber' | 'sky';
  visible: boolean;
}

export interface SimulationSnapshot {
  elapsedTime: number;
  normalCount: number;
  normalTarget: number;
  normalRemovedCount: number;
  normalDivisions: number;
  normalStatusText: string;
  normalCheckpointState: 'ready' | 'checking' | 'approved' | 'removing-damaged' | 'balanced';
  uncontrolledCount: number;
  uncontrolledGeneration: number;
  uncontrolledStatusText: string;
  tumorFormed: boolean;
  singleStageIndex: number;
  singleProgress: number; // 0..1
  annotations: ProjectedAnnotation[];
}

export const MITOSIS_STAGES: MitosisStageInfo[] = [
  {
    id: 0,
    name: '1. Chuẩn bị & Nhân đôi ADN',
    shortName: 'Chuẩn bị',
    progressRange: [0.0, 0.2],
    description:
      'Tế bào nhận tín hiệu phân chia, tăng kích thước tế bào chất và nhân đôi vật chất di truyền (nhiễm sắc thể).',
    checkpointNote: 'Tín hiệu kích thích phân chia được tiếp nhận tại màng tế bào.',
  },
  {
    id: 1,
    name: '2. Kiểm tra chu kỳ tế bào',
    shortName: 'Kiểm tra',
    progressRange: [0.2, 0.35],
    description:
      'Hệ thống kiểm soát kiểm tra tính toàn vẹn của vật chất di truyền trước khi cho phép bước vào phân chia nhân.',
    checkpointNote: 'Tế bào tổn thương không sửa chữa được sẽ bị loại bỏ ở bước này.',
  },
  {
    id: 2,
    name: '3. Hình thành thoi phân bào & Xếp hàng NST',
    shortName: 'Kỳ đầu - Giữa',
    progressRange: [0.35, 0.55],
    description:
      'Trung thể di chuyển về hai cực, tạo thoi phân bào. Các nhiễm sắc thể kép co xoắn và tập trung thành hàng ở mặt phẳng xích đạo.',
    checkpointNote: 'Thoi phân bào gắn chính xác vào tâm động từng nhiễm sắc thể.',
  },
  {
    id: 3,
    name: '4. Tách vật chất di truyền về hai cực',
    shortName: 'Kỳ sau',
    progressRange: [0.55, 0.72],
    description:
      'Các sợi thoi co rút, kéo hai bộ nhiễm sắc thể đơn giống hệt nhau di chuyển đều về hai cực đối diện của tế bào.',
    checkpointNote: 'Đảm bảo mỗi tế bào con nhận đủ bộ vật chất di truyền.',
  },
  {
    id: 4,
    name: '5. Phân chia nhân & Hình thành eo thắt',
    shortName: 'Kỳ cuối',
    progressRange: [0.72, 0.88],
    description:
      'Màng nhân mới hình thành bao quanh mỗi bộ nhiễm sắc thể ở hai cực; màng tế bào bắt đầu thắt sâu vào ở vùng giữa.',
    checkpointNote: 'Hai nhân con hoàn thiện, tế bào chất phân bố đều về hai phía.',
  },
  {
    id: 5,
    name: '6. Tách thành hai tế bào con',
    shortName: 'Hai tế bào con',
    progressRange: [0.88, 1.0],
    description:
      'Tế bào chất phân chia hoàn toàn, tạo ra hai tế bào con độc lập tiếp tục lớn lên và thực hiện chức năng sinh học.',
    checkpointNote: 'Trong mô bình thường, tế bào con chỉ tiếp tục phân chia khi cơ thể cần.',
  },
];

export interface SpecializedCellInfo {
  id: SpecializedCellType;
  title: string;
  reproductionAbility: string;
  canDivide: 'partial' | 'none';
  summaryPoints: string[];
  structureHighlights: string[];
  textbookNote: string;
}

export const SPECIALIZED_CELLS_DATA: SpecializedCellInfo[] = [
  {
    id: 'plant',
    title: 'Tế bào thực vật',
    reproductionAbility: 'Chỉ một số nhóm tế bào có khả năng sinh sản',
    canDivide: 'partial',
    summaryPoints: [
      'Tế bào đã sinh sản và phân hóa (như tế bào mô mềm, mô dẫn) thường không tiếp tục sinh sản.',
      'Một số tế bào ở mô phân sinh như đầu rễ và chồi vẫn giữ khả năng phân chia tạo tế bào mới giúp cây lớn lên.',
    ],
    structureHighlights: [
      'Thành tế bào xenlulôzơ dạng khối hộp bo góc vững chắc & màng sinh chất phân tách rõ',
      'Không bào trung tâm lớn đẩy nhân tế bào về phía ngoại vi',
      'Lục lạp có chồng tilacoit (grana), ti thể có mào, lưới nội chất hạt/trơn, bộ máy Golgi túi dẹt & ribosome',
    ],
    textbookNote:
      'Trong cơ thể thực vật, sự sinh sản tế bào tập trung chủ yếu ở các mô phân sinh (đầu rễ, đỉnh chồi) thay vì diễn ra đồng đều ở mọi tế bào đã phân hóa.',
  },
  {
    id: 'neuron',
    title: 'Tế bào thần kinh (Nơron)',
    reproductionAbility: 'Hầu như không còn khả năng sinh sản sau biệt hóa',
    canDivide: 'none',
    summaryPoints: [
      'Tế bào thần kinh sau khi biệt hóa hoàn chỉnh hầu như không còn khả năng sinh sản.',
      'Có cấu trúc phân nhánh phức tạp (sợi nhánh, sợi trục dài có bao myelin) chuyên hóa cho việc dẫn truyền xung thần kinh.',
    ],
    structureHighlights: [
      'Thân tế bào hình sao chứa nhân lớn',
      'Hệ thống sợi nhánh tiếp nhận tín hiệu',
      'Sợi trục dài bọc bao myelin dẫn truyền xung động',
    ],
    textbookNote:
      'Vì đã biệt hóa cao độ về cấu tạo và chức năng dẫn truyền tín hiệu, tế bào thần kinh trưởng thành hầu như không phân chia.',
  },
  {
    id: 'rbc',
    title: 'Tế bào hồng cầu',
    reproductionAbility: 'Không có khả năng sinh sản (đã mất nhân)',
    canDivide: 'none',
    summaryPoints: [
      'Tế bào hồng cầu sau khi biệt hóa bị mất nhân nên không thể tự phân chia.',
      'Hồng cầu chỉ hoạt động vận chuyển khí trong một thời gian rồi bị chết và được thay thế bằng tế bào mới sinh ra từ tủy xương.',
    ],
    structureHighlights: [
      'Hình đĩa lõm hai mặt giúp tăng diện tích tiếp xúc',
      'Không có nhân tế bào bên trong',
      'Giàu huyết sắc tố (hemoglobin) tạo màu đỏ đặc trưng',
    ],
    textbookNote:
      'Sự mất nhân giúp hồng cầu tăng không gian chứa huyết sắc tố vận chuyển khí, đồng thời làm tế bào không thể tự sinh sản mà cần được thay mới liên tục.',
  },
];
