import React, { useEffect, useRef } from 'react';
import { RotateCcw, ShieldCheck, AlertTriangle, Microscope } from 'lucide-react';
import { CellSimulationEngine } from '../three/simulationEngine';
import {
  MITOSIS_STAGES,
  type ChartDataPoint,
  type ProjectedAnnotation,
  type SimulationSnapshot,
  type SimulationStatus,
  type ViewMode,
} from '../types/simulation';

interface SimulationViewportProps {
  viewMode: ViewMode;
  status: SimulationStatus;
  speed: number;
  showAnnotations: boolean;
  snapshot: SimulationSnapshot;
  onSnapshot: (s: SimulationSnapshot) => void;
  onChartSample: (p: ChartDataPoint) => void;
  engineRef: React.MutableRefObject<CellSimulationEngine | null>;
}

function AnnotationPin({ item }: { item: ProjectedAnnotation }) {
  if (!item.visible) return null;

  const borderMap: Record<ProjectedAnnotation['accent'], string> = {
    teal: 'border-teal-400/70 text-teal-100',
    rose: 'border-rose-400/75 text-rose-100',
    amber: 'border-amber-400/75 text-amber-100',
    sky: 'border-sky-400/70 text-sky-100',
  };

  return (
    <div
      className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-150"
      style={{ left: `${item.x}%`, top: `${item.y}%` }}
    >
      <div
        className={`max-w-[205px] rounded-md border bg-[#0b1322]/92 px-2.5 py-1.5 shadow-lg ${borderMap[item.accent]}`}
      >
        <div className="text-[11px] font-semibold leading-tight tracking-tight text-white">
          {item.label}
        </div>
        <div className="mt-0.5 text-[10px] leading-snug text-slate-300">
          {item.detail}
        </div>
      </div>
    </div>
  );
}

export const SimulationViewport: React.FC<SimulationViewportProps> = ({
  viewMode,
  status,
  speed,
  showAnnotations,
  snapshot,
  onSnapshot,
  onChartSample,
  engineRef,
}) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const leftOverlayRef = useRef<HTMLDivElement | null>(null);
  const rightOverlayRef = useRef<HTMLDivElement | null>(null);
  const fullOverlayRef = useRef<HTMLDivElement | null>(null);

  const onSnapshotRef = useRef(onSnapshot);
  const onChartSampleRef = useRef(onChartSample);
  onSnapshotRef.current = onSnapshot;
  onChartSampleRef.current = onChartSample;

  useEffect(() => {
    if (
      !canvasHostRef.current ||
      !leftOverlayRef.current ||
      !rightOverlayRef.current ||
      !fullOverlayRef.current
    ) {
      return;
    }

    const engine = new CellSimulationEngine(
      canvasHostRef.current,
      leftOverlayRef.current,
      rightOverlayRef.current,
      fullOverlayRef.current,
      {
        onSnapshot: (s) => onSnapshotRef.current(s),
        onChartSample: (pt) => onChartSampleRef.current(pt),
      }
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [engineRef]);

  useEffect(() => {
    engineRef.current?.setViewMode(viewMode);
  }, [viewMode, engineRef]);

  useEffect(() => {
    engineRef.current?.setStatus(status);
  }, [status, engineRef]);

  useEffect(() => {
    engineRef.current?.setSpeed(speed);
  }, [speed, engineRef]);

  useEffect(() => {
    engineRef.current?.setShowAnnotations(showAnnotations);
  }, [showAnnotations, engineRef]);

  const leftAnnotations = snapshot.annotations.filter((a) => a.pane === 'left');
  const rightAnnotations = snapshot.annotations.filter((a) => a.pane === 'right');
  const fullAnnotations = snapshot.annotations.filter((a) => a.pane === 'full');

  const currentStage = MITOSIS_STAGES[snapshot.singleStageIndex] || MITOSIS_STAGES[0];

  return (
    <div className="relative h-[540px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0b1322] shadow-sm sm:h-[600px] lg:h-[640px]">
      {/* Dedicated WebGL canvas mount — never re-mounted on React state changes */}
      <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" />

      {/* Split-screen divider line when comparing both modes */}
      {viewMode === 'compare' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-px -translate-x-1/2 bg-slate-600/70"
        />
      )}

      {/* Interactive OrbitControls hit-target overlays */}
      <div
        ref={leftOverlayRef}
        aria-label="Vùng tương tác 3D phân chia tế bào bình thường"
        className={`absolute inset-y-0 left-0 z-10 cursor-grab active:cursor-grabbing ${
          viewMode === 'compare'
            ? 'w-1/2'
            : viewMode === 'normal'
              ? 'w-full'
              : 'pointer-events-none hidden'
        }`}
      />
      <div
        ref={rightOverlayRef}
        aria-label="Vùng tương tác 3D phân chia tế bào không kiểm soát"
        className={`absolute inset-y-0 right-0 z-10 cursor-grab active:cursor-grabbing ${
          viewMode === 'compare'
            ? 'w-1/2'
            : viewMode === 'uncontrolled'
              ? 'w-full'
              : 'pointer-events-none hidden'
        }`}
      />
      <div
        ref={fullOverlayRef}
        aria-label="Vùng tương tác 3D quan sát tế bào đơn"
        className={`absolute inset-0 z-10 cursor-grab active:cursor-grabbing ${
          viewMode === 'cell-inspect' || viewMode === 'division-stages'
            ? 'block'
            : 'pointer-events-none hidden'
        }`}
      />

      {/* COMPARE MODE OVERLAYS (Left: Normal, Right: Uncontrolled) */}
      {viewMode === 'compare' && (
        <>
          {/* Left Pane Top HUD */}
          <div className="pointer-events-none absolute top-3 left-3 z-20 max-w-[46%] rounded-lg border border-slate-700/80 bg-[#0b1322]/90 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Chế độ 1 · Phân chia bình thường</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300 tabular-nums">
              <span>
                Số tế bào:{' '}
                <strong className="font-mono text-white">{snapshot.normalCount}</strong>
                /{snapshot.normalTarget}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                Đã loại bỏ tế bào lỗi:{' '}
                <strong className="font-mono text-amber-300">{snapshot.normalRemovedCount}</strong>
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300">
              {snapshot.normalStatusText}
            </p>
          </div>

          {/* Right Pane Top HUD */}
          <div className="pointer-events-none absolute top-3 left-[calc(50%+12px)] z-20 max-w-[46%] rounded-lg border border-rose-900/70 bg-[#140d1d]/90 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Chế độ 2 · Phân chia không kiểm soát</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300 tabular-nums">
              <span>
                Số tế bào:{' '}
                <strong className="font-mono text-rose-200">{snapshot.uncontrolledCount}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                Thế hệ:{' '}
                <strong className="font-mono text-white">{snapshot.uncontrolledGeneration}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-rose-300">
                {snapshot.tumorFormed ? 'Đã tạo khối u' : 'Đang tăng sinh'}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300">
              {snapshot.uncontrolledStatusText}
            </p>
          </div>

          {/* Left Pane 3D Annotations */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2">
            {leftAnnotations.map((a) => (
              <AnnotationPin key={a.id} item={a} />
            ))}
          </div>

          {/* Right Pane 3D Annotations */}
          <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-1/2">
            {rightAnnotations.map((a) => (
              <AnnotationPin key={a.id} item={a} />
            ))}
          </div>

          {/* Left & Right Textbook Bottom Captions */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 max-w-[46%] rounded-md border border-slate-700/70 bg-[#0b1322]/90 px-3 py-2 text-[11px] leading-relaxed text-slate-200">
            “Trong điều kiện bình thường, quá trình sinh sản của tế bào được điều khiển chính xác, tạo ra vừa đủ số lượng tế bào cần thiết để thay thế các tế bào cũ.”
          </div>
          <div className="pointer-events-none absolute right-3 bottom-3 z-20 max-w-[46%] rounded-md border border-rose-900/70 bg-[#140d1d]/90 px-3 py-2 text-[11px] leading-relaxed text-rose-100">
            {snapshot.tumorFormed
              ? '“Khối u hình thành do tế bào tăng sinh không được kiểm soát.”'
              : 'Chuỗi tăng sinh nhanh: 1 → 2 → 4 → 8 → 16 → hình thành khối tế bào bất thường.'}
          </div>
        </>
      )}

      {/* NORMAL FULL VIEW OVERLAY */}
      {viewMode === 'normal' && (
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-20 max-w-md rounded-lg border border-slate-700/80 bg-[#0b1322]/90 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Chế độ 1 · Sự sinh sản của tế bào bình thường</span>
            </div>
            <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-300 tabular-nums">
              <span>
                Số tế bào: <strong className="font-mono text-white">{snapshot.normalCount}</strong>/{snapshot.normalTarget}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                Lần phân chia: <strong className="font-mono text-white">{snapshot.normalDivisions}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                Loại bỏ tế bào tổn thương:{' '}
                <strong className="font-mono text-amber-300">{snapshot.normalRemovedCount}</strong>
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {snapshot.normalStatusText}
            </p>
          </div>
          <div className="pointer-events-none absolute inset-0 z-20">
            {fullAnnotations.map((a) => (
              <AnnotationPin key={a.id} item={a} />
            ))}
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 max-w-xl rounded-md border border-slate-700/70 bg-[#0b1322]/90 px-3.5 py-2 text-xs leading-relaxed text-slate-200">
            “Trong điều kiện bình thường, quá trình sinh sản của tế bào được điều khiển chính xác, tạo ra vừa đủ số lượng tế bào cần thiết để thay thế các tế bào cũ.”
          </div>
        </>
      )}

      {/* UNCONTROLLED FULL VIEW OVERLAY */}
      {viewMode === 'uncontrolled' && (
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-20 max-w-md rounded-lg border border-rose-900/70 bg-[#140d1d]/90 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Chế độ 2 · Tế bào sinh sản không được kiểm soát</span>
            </div>
            <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-300 tabular-nums">
              <span>
                Số tế bào:{' '}
                <strong className="font-mono text-rose-200">{snapshot.uncontrolledCount}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                Thế hệ: <strong className="font-mono text-white">{snapshot.uncontrolledGeneration}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-rose-300">
                {snapshot.tumorFormed ? 'Khối tế bào bất thường' : 'Tăng sinh liên tục'}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {snapshot.uncontrolledStatusText}
            </p>
          </div>
          <div className="pointer-events-none absolute inset-0 z-20">
            {fullAnnotations.map((a) => (
              <AnnotationPin key={a.id} item={a} />
            ))}
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 max-w-xl rounded-md border border-rose-900/70 bg-[#140d1d]/90 px-3.5 py-2 text-xs leading-relaxed text-rose-100">
            “Khối u hình thành do tế bào tăng sinh không được kiểm soát.”
          </div>
        </>
      )}

      {/* SINGLE CELL ANATOMY & DIVISION STAGES OVERLAY */}
      {(viewMode === 'cell-inspect' || viewMode === 'division-stages') && (
        <>
          <div className="pointer-events-none absolute top-3 left-3 z-20 max-w-md rounded-lg border border-slate-700/80 bg-[#0b1322]/90 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Microscope className="h-4 w-4 shrink-0" />
              <span>
                {viewMode === 'cell-inspect'
                  ? 'Quan sát cấu trúc tế bào động vật 3D'
                  : `Quan sát quá trình phân chia · ${currentStage.name}`}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
              {viewMode === 'cell-inspect'
                ? 'Kéo chuột để xoay 360° và cuộn để phóng to xuyên qua lớp màng tế bào bán thấm, quan sát nhân tế bào, vật chất di truyền, trung thể và các bào quan bên trong.'
                : currentStage.description}
            </p>
            {viewMode === 'division-stages' && (
              <p className="mt-1 text-[11px] text-teal-300">
                Cơ chế kiểm soát: {currentStage.checkpointNote}
              </p>
            )}
          </div>
          <div className="pointer-events-none absolute inset-0 z-20">
            {fullAnnotations.map((a) => (
              <AnnotationPin key={a.id} item={a} />
            ))}
          </div>
        </>
      )}

      {/* Subtle corner camera reset button + interaction hint */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
        <span className="hidden rounded-md border border-slate-700/70 bg-[#0b1322]/85 px-2.5 py-1.5 text-[11px] text-slate-300 xl:inline-block">
          Kéo để xoay 360° · Cuộn để phóng to / thu nhỏ
        </span>
        <button
          type="button"
          onClick={() => engineRef.current?.resetCameras()}
          title="Đặt lại góc nhìn camera 3D"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-700 bg-[#0b1322]/90 px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Góc nhìn gốc</span>
        </button>
      </div>
    </div>
  );
};
