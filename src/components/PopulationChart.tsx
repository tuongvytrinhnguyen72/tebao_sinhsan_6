import React from 'react';
import type { ChartDataPoint } from '../types/simulation';

interface PopulationChartProps {
  data: ChartDataPoint[];
  normalCount: number;
  uncontrolledCount: number;
  uncontrolledGeneration: number;
}

export const PopulationChart: React.FC<PopulationChartProps> = ({
  data,
  normalCount,
  uncontrolledCount,
  uncontrolledGeneration,
}) => {
  const width = 760;
  const height = 270;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = data.length > 0 ? data : [{ time: 0, normalCount: 4, uncontrolledCount: 1 }];
  const maxTime = Math.max(20, points[points.length - 1].time);
  const maxCells = Math.max(
    18,
    Math.ceil(
      Math.max(...points.map((p) => Math.max(p.normalCount, p.uncontrolledCount))) / 8
    ) * 8
  );

  const scaleX = (t: number) => padLeft + (t / maxTime) * plotW;
  const scaleY = (v: number) => padTop + plotH - (v / maxCells) * plotH;

  const normalPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(p.time).toFixed(1)} ${scaleY(p.normalCount).toFixed(1)}`)
    .join(' ');

  const uncontrolledPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(p.time).toFixed(1)} ${scaleY(p.uncontrolledCount).toFixed(1)}`)
    .join(' ');

  const uncontrolledArea =
    points.length > 1
      ? `${uncontrolledPath} L ${scaleX(points[points.length - 1].time).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${scaleX(points[0].time).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const yTicks = [0, Math.round(maxCells * 0.25), Math.round(maxCells * 0.5), Math.round(maxCells * 0.75), maxCells];
  const xTicks = [0, Math.round(maxTime * 0.25), Math.round(maxTime * 0.5), Math.round(maxTime * 0.75), Math.round(maxTime)];

  const latest = points[points.length - 1];
  const sequenceMilestones = [1, 2, 4, 8, 16, 32];

  return (
    <section id="bieu-do" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Biểu đồ số lượng tế bào theo thời gian
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Cập nhật đồng bộ trực tiếp với hoạt ảnh 3D của hai quá trình phân chia tế bào.
          </p>
        </div>

        {/* Clean unboxed tabular summary metrics (Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm tabular-nums">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-5 rounded-xs bg-teal-600" aria-hidden="true" />
            <span className="text-slate-600">Bình thường:</span>
            <strong className="font-mono font-semibold text-teal-800">{normalCount} tế bào</strong>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-5 rounded-xs bg-rose-600" aria-hidden="true" />
            <span className="text-slate-600">Không kiểm soát:</span>
            <strong className="font-mono font-semibold text-rose-700">
              {uncontrolledCount} tế bào
            </strong>
            <span className="text-xs text-slate-500">(Thế hệ {uncontrolledGeneration})</span>
          </div>
        </div>
      </div>

      {/* Exponential progression indicator */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-y border-slate-100 py-2.5 text-xs text-slate-600 tabular-nums">
        <span className="font-medium text-slate-800">Cấp số tăng sinh không kiểm soát:</span>
        {sequenceMilestones.map((val, idx) => {
          const reached = uncontrolledCount >= val;
          return (
            <React.Fragment key={val}>
              <span
                className={`font-mono ${
                  reached ? 'font-bold text-rose-700' : 'text-slate-400'
                }`}
              >
                {val} tế bào
              </span>
              {idx < sequenceMilestones.length - 1 && (
                <span aria-hidden="true" className="text-slate-400">→</span>
              )}
            </React.Fragment>
          );
        })}
        <span aria-hidden="true" className="text-slate-400">→</span>
        <span className={uncontrolledCount > 32 ? 'font-semibold text-rose-700' : 'text-slate-400'}>
          khối tế bào bất thường
        </span>
      </div>

      {/* SVG Live Coordinate Chart */}
      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Biểu đồ động so sánh số lượng tế bào giữa sinh sản bình thường và sinh sản không kiểm soát"
          className="h-auto w-full min-w-[540px]"
        >
          {/* Horizontal gridlines & Y labels */}
          {yTicks.map((tick) => {
            const y = scaleY(tick);
            return (
              <g key={`y-${tick}`}>
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[11px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* X-axis ticks */}
          {xTicks.map((t) => {
            const x = scaleX(t);
            return (
              <g key={`x-${t}`}>
                <line
                  x1={x}
                  x2={x}
                  y1={padTop + plotH}
                  y2={padTop + plotH + 5}
                  stroke="#94a3b8"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[11px]"
                >
                  {t}s
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line
            x1={padLeft}
            x2={padLeft}
            y1={padTop}
            y2={padTop + plotH}
            stroke="#94a3b8"
            strokeWidth={1.25}
          />
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={padTop + plotH}
            y2={padTop + plotH}
            stroke="#94a3b8"
            strokeWidth={1.25}
          />

          {/* Soft shaded area under uncontrolled curve */}
          {uncontrolledArea && (
            <path d={uncontrolledArea} fill="rgba(225, 29, 72, 0.08)" />
          )}

          {/* Curve 1: Normal Controlled Division (Teal) */}
          <path
            d={normalPath}
            fill="none"
            stroke="#0d9488"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Curve 2: Uncontrolled Proliferation (Crimson Rose) */}
          <path
            d={uncontrolledPath}
            fill="none"
            stroke="#e11d48"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Latest live markers */}
          <circle
            cx={scaleX(latest.time)}
            cy={scaleY(latest.normalCount)}
            r={4.5}
            fill="#0d9488"
            stroke="#ffffff"
            strokeWidth={2}
          />
          <circle
            cx={scaleX(latest.time)}
            cy={scaleY(latest.uncontrolledCount)}
            r={4.5}
            fill="#e11d48"
            stroke="#ffffff"
            strokeWidth={2}
          />

          {/* Axis Titles */}
          <text
            x={padLeft + plotW / 2}
            y={height - 1}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Thời gian mô phỏng (giây)
          </text>
          <text
            x={14}
            y={padTop + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${padTop + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Số lượng tế bào
          </text>
        </svg>
      </div>

      {/* Mandatory Textbook Simulation Disclaimer */}
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Ghi chú: Đây là dữ liệu mô phỏng minh họa xu hướng điều chỉnh số lượng tế bào bình thường so với sự tăng sinh nhanh không kiểm soát, không phải số liệu thực nghiệm lâm sàng.
      </p>
    </section>
  );
};
