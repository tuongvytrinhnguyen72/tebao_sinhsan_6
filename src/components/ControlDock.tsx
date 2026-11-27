import React, { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Minus,
  Eye,
  GitBranch,
  Columns2,
  Tag,
  ChevronDown,
  ChevronUp,
  StepForward,
} from 'lucide-react';
import {
  MITOSIS_STAGES,
  type SimulationStatus,
  type ViewMode,
} from '../types/simulation';

interface ControlDockProps {
  viewMode: ViewMode;
  status: SimulationStatus;
  speed: number;
  showAnnotations: boolean;
  singleStageIndex: number;
  singleProgress: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onToggleAnnotations: () => void;
  onSelectMitosisStage: (stageIndex: number) => void;
  onScrubMitosisProgress: (progress: number) => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  viewMode,
  status,
  speed,
  showAnnotations,
  singleStageIndex,
  singleProgress,
  onStart,
  onPause,
  onResume,
  onReset,
  onSpeedChange,
  onViewModeChange,
  onToggleAnnotations,
  onSelectMitosisStage,
  onScrubMitosisProgress,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const decreaseSpeed = () => onSpeedChange(Math.max(0.25, Number((speed - 0.25).toFixed(2))));
  const increaseSpeed = () => onSpeedChange(Math.min(3.0, Number((speed + 0.25).toFixed(2))));

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Header strip with collapse toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-900">Bảng điều khiển mô phỏng</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-xs text-slate-500">
            Trạng thái:{' '}
            <strong className="font-semibold text-slate-800">
              {status === 'running' ? 'Đang chạy' : status === 'paused' ? 'Tạm dừng' : 'Sẵn sàng'}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
        >
          {collapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          <span>{collapsed ? 'Mở bảng điều khiển' : 'Thu gọn điều khiển'}</span>
        </button>
      </div>

      {!collapsed && (
        <div className="space-y-4 p-4">
          {/* Row 1: Primary Playback Controls (Buttons 1–4) + Speed Controls (Buttons 5–6 + Slider) */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onStart}
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  status === 'running'
                    ? 'bg-teal-800 text-white'
                    : 'bg-teal-700 text-white hover:bg-teal-800'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                <span>Bắt đầu mô phỏng</span>
              </button>

              <button
                type="button"
                onClick={onPause}
                disabled={status !== 'running'}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>Tạm dừng</span>
              </button>

              <button
                type="button"
                onClick={onResume}
                disabled={status !== 'paused'}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <StepForward className="h-3.5 w-3.5" />
                <span>Tiếp tục</span>
              </button>

              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Speed controls: Buttons 5 & 6 + accessible range slider */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={decreaseSpeed}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Minus className="h-3.5 w-3.5" />
                <span>Giảm tốc độ</span>
              </button>

              <div className="flex items-center gap-2.5 px-1">
                <label htmlFor="sim-speed-slider" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                  Tốc độ:
                </label>
                <input
                  id="sim-speed-slider"
                  type="range"
                  min={0.25}
                  max={3.0}
                  step={0.25}
                  value={speed}
                  onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
                  className="bio-slider w-28 sm:w-36"
                  aria-label="Điều chỉnh tốc độ phân chia tế bào"
                />
                <span className="w-11 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {speed.toFixed(2)}×
                </span>
              </div>

              <button
                type="button"
                onClick={increaseSpeed}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tăng tốc độ</span>
              </button>
            </div>
          </div>

          {/* Row 2: View Modes (Buttons 7–10) + Normal / Uncontrolled Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
            {/* Segmented Mode Selector */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onViewModeChange('compare')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'compare'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>So sánh hai trường hợp</span>
              </button>

              <button
                type="button"
                onClick={() => onViewModeChange('normal')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'normal'
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Chế độ bình thường</span>
              </button>

              <button
                type="button"
                onClick={() => onViewModeChange('uncontrolled')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'uncontrolled'
                    ? 'bg-rose-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Chế độ không kiểm soát</span>
              </button>

              <button
                type="button"
                onClick={() => onViewModeChange('cell-inspect')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'cell-inspect'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Quan sát tế bào</span>
              </button>

              <button
                type="button"
                onClick={() => onViewModeChange('division-stages')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'division-stages'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Quan sát quá trình phân chia</span>
              </button>
            </div>

            {/* Button 10: Toggle 3D Annotations */}
            <button
              type="button"
              onClick={onToggleAnnotations}
              aria-pressed={showAnnotations}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showAnnotations
                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span>Hiển thị chú thích: {showAnnotations ? 'Bật' : 'Tắt'}</span>
            </button>
          </div>

          {/* Interactive Mitosis Stage Scrubber when viewing "Quan sát quá trình phân chia" */}
          {viewMode === 'division-stages' && (
            <div className="space-y-3 border-t border-slate-100 pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Chọn hoặc kéo từng giai đoạn phân chia của một tế bào
                </span>
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  Tiến trình: {Math.round(singleProgress * 100)}%
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={singleProgress}
                onChange={(e) => onScrubMitosisProgress(parseFloat(e.target.value))}
                className="bio-slider w-full"
                aria-label="Thanh tiến trình các giai đoạn phân chia tế bào"
              />

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
                {MITOSIS_STAGES.map((stage) => {
                  const active = stage.id === singleStageIndex;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => onSelectMitosisStage(stage.id)}
                      className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                        active
                          ? 'border-teal-600 bg-teal-50 font-semibold text-teal-950'
                          : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="truncate">{stage.shortName}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
