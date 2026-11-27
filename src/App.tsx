import { useCallback, useRef, useState } from 'react';
import { SimulationViewport } from './components/SimulationViewport';
import { ControlDock } from './components/ControlDock';
import { PopulationChart } from './components/PopulationChart';
import { SpecializedCellsSection } from './components/SpecializedCellsSection';
import { KnowledgeConclusionSection } from './components/KnowledgeConclusionSection';
import type { CellSimulationEngine } from './three/simulationEngine';
import {
  MITOSIS_STAGES,
  type ChartDataPoint,
  type SimulationSnapshot,
  type SimulationStatus,
  type ViewMode,
} from './types/simulation';

const INITIAL_SNAPSHOT: SimulationSnapshot = {
  elapsedTime: 0,
  normalCount: 4,
  normalTarget: 8,
  normalRemovedCount: 0,
  normalDivisions: 0,
  normalStatusText: 'Nhóm 4 tế bào bình thường với màu sắc riêng biệt, sẵn sàng phân chia có kiểm soát.',
  normalCheckpointState: 'ready',
  uncontrolledCount: 1,
  uncontrolledGeneration: 0,
  uncontrolledStatusText: '1 tế bào ban đầu sẵn sàng phân chia liên tục không được kiểm soát.',
  tumorFormed: false,
  singleStageIndex: 0,
  singleProgress: 0.04,
  annotations: [],
};

export default function App() {
  const engineRef = useRef<CellSimulationEngine | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('compare');
  const [status, setStatus] = useState<SimulationStatus>('idle');
  const [speed, setSpeed] = useState<number>(1.0);
  const [showAnnotations, setShowAnnotations] = useState<boolean>(true);
  const [snapshot, setSnapshot] = useState<SimulationSnapshot>(INITIAL_SNAPSHOT);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([
    { time: 0, normalCount: 4, uncontrolledCount: 1 },
  ]);

  const handleStart = useCallback(() => {
    setStatus('running');
  }, []);

  const handlePause = useCallback(() => {
    setStatus('paused');
  }, []);

  const handleResume = useCallback(() => {
    setStatus('running');
  }, []);

  const handleReset = useCallback(() => {
    setStatus('idle');
    setChartData([{ time: 0, normalCount: 4, uncontrolledCount: 1 }]);
    engineRef.current?.resetSimulation();
  }, []);

  const handleChartSample = useCallback((point: ChartDataPoint) => {
    setChartData((prev) => {
      if (point.time === 0) {
        return [point];
      }
      const next = [...prev, point];
      return next.length > 90 ? next.slice(next.length - 90) : next;
    });
  }, []);

  const handleSelectMitosisStage = useCallback((stageIndex: number) => {
    const stage = MITOSIS_STAGES[stageIndex];
    if (!stage) return;
    const mid = (stage.progressRange[0] + stage.progressRange[1]) * 0.5;
    setStatus('paused');
    engineRef.current?.setSingleMitosisProgress(mid, false);
  }, []);

  const handleScrubMitosisProgress = useCallback((progress: number) => {
    setStatus('paused');
    engineRef.current?.setSingleMitosisProgress(progress, false);
  }, []);

  const handlePrimaryHeaderAction = () => {
    if (status === 'running') {
      handlePause();
    } else {
      handleStart();
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-slate-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#mo-phong-3d"
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg"
          >
            Sinh Học 3D · Chu Kỳ Tế Bào
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#mo-phong-3d"
              className="transition-colors hover:text-slate-950 whitespace-nowrap shrink-0"
            >
              Mô phỏng 3D
            </a>
            <a
              href="#bieu-do"
              className="transition-colors hover:text-slate-950 whitespace-nowrap shrink-0"
            >
              Biểu đồ
            </a>
            <a
              href="#cac-loai-te-bao"
              className="transition-colors hover:text-slate-950 whitespace-nowrap shrink-0"
            >
              Các loại tế bào
            </a>
            <a
              href="#kien-thuc"
              className="transition-colors hover:text-slate-950 whitespace-nowrap shrink-0"
            >
              Kiến thức
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrimaryHeaderAction}
              className="h-9 rounded-lg bg-teal-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              {status === 'running'
                ? 'Tạm dừng'
                : status === 'paused'
                  ? 'Tiếp tục'
                  : 'Bắt đầu mô phỏng'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1380px] space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        {/* Compact Scientific Header */}
        <section id="mo-phong-3d" className="scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Sự sinh sản của tế bào và sự hình thành khối u
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Quan sát trực tiếp quá trình phân chia tế bào có kiểm soát và tăng sinh mất kiểm soát trong không gian 3D tương tác.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
              <span>
                Thời gian mô phỏng:{' '}
                <strong className="font-mono font-semibold text-slate-800">
                  {snapshot.elapsedTime.toFixed(1)}s
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Tốc độ: <strong className="font-mono font-semibold text-slate-800">{speed.toFixed(2)}×</strong>
              </span>
            </div>
          </div>

          {/* 3D Interactive Stage */}
          <SimulationViewport
            viewMode={viewMode}
            status={status}
            speed={speed}
            showAnnotations={showAnnotations}
            snapshot={snapshot}
            onSnapshot={setSnapshot}
            onChartSample={handleChartSample}
            engineRef={engineRef}
          />

          {/* Unified Collapsible Control Dock (All 10 Controls + Speed + Mode Switch) */}
          <ControlDock
            viewMode={viewMode}
            status={status}
            speed={speed}
            showAnnotations={showAnnotations}
            singleStageIndex={snapshot.singleStageIndex}
            singleProgress={snapshot.singleProgress}
            onStart={handleStart}
            onPause={handlePause}
            onResume={handleResume}
            onReset={handleReset}
            onSpeedChange={setSpeed}
            onViewModeChange={setViewMode}
            onToggleAnnotations={() => setShowAnnotations((v) => !v)}
            onSelectMitosisStage={handleSelectMitosisStage}
            onScrubMitosisProgress={handleScrubMitosisProgress}
          />
        </section>

        {/* Live Synchronized Population Chart */}
        <PopulationChart
          data={chartData}
          normalCount={snapshot.normalCount}
          uncontrolledCount={snapshot.uncontrolledCount}
          uncontrolledGeneration={snapshot.uncontrolledGeneration}
        />

        {/* Specialized Cells 3D Section: Not All Cells Reproduce */}
        <SpecializedCellsSection />

        {/* Textbook Explanations & Student Conclusions */}
        <KnowledgeConclusionSection />
      </main>

      {/* Clean Quiet Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>Mô phỏng Sinh học 3D · Chủ đề Sự sinh sản của tế bào và Sự hình thành khối u</span>
          <span>Tương tác WebGL 3D · Hỗ trợ máy tính và điện thoại</span>
        </div>
      </footer>
    </div>
  );
}
