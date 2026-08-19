import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { FireResult } from '../engine/fire';
import type { ParsedInputs } from '../engine/validate';
import { formatAgeMonths, formatMoney } from '../engine/format';

interface AssetChartProps {
  result: FireResult;
  inputs: ParsedInputs;
}

const H = 300;
const PAD = { top: 20, right: 14, bottom: 34, left: 64 };
const ACCENT = '#2f6fed';
const DANGER = '#c73e3e';
const WITHDRAW = '#8b9cb0';
const TARGET_LINE = '#aab4c2';

export default function AssetChart({ result, inputs }: AssetChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const series = result.series;
  if (series.length < 2) return null;

  const firstAge = series[0].ageMonths;
  const lastAge = series[series.length - 1].ageMonths;
  const fireMonthIdx =
    result.fireAgeMonths !== null ? Math.max(0, result.fireAgeMonths - firstAge) : 0;
  const maxAsset = Math.max(...series.map((p) => p.asset), result.targetAsset, 1);
  const yMax = maxAsset * 1.06;
  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const xSpan = Math.max(1, lastAge - firstAge);

  const x = (age: number) => PAD.left + ((age - firstAge) / xSpan) * plotW;
  const y = (asset: number) => PAD.top + plotH - (asset / yMax) * plotH;

  const toPath = (pts: typeof series) =>
    pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.ageMonths).toFixed(1)},${y(p.asset).toFixed(1)}`)
      .join(' ');

  const accumulatePts = series.slice(0, fireMonthIdx + 1);
  const withdrawPts = series.slice(fireMonthIdx);

  const targetY = y(result.targetAsset);
  const firePt = series[fireMonthIdx];
  const endPt = series[series.length - 1];
  const hasDepletion = result.depletionAgeMonths !== null;

  const handleMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const age = firstAge + ((px - PAD.left) / plotW) * xSpan;
    const idx = Math.max(0, Math.min(series.length - 1, Math.round(age - firstAge)));
    setHoverIdx(idx);
  };

  const summary =
    result.outcome === 'already'
      ? `资产已达到目标 ${formatMoney(result.targetAsset)}，从当前年龄开始提取，${
          result.sustainableMonths === 'inf'
            ? '预计可持续到 100 岁以上。'
            : `预计可持续到 ${formatAgeMonths(result.depletionAgeMonths!)}。`
        }`
      : `资产从 ${formatMoney(inputs.assets)} 开始积累，在 ${formatAgeMonths(result.fireAgeMonths!)} 达到目标 ${formatMoney(result.targetAsset)} 后开始提取，${
          result.sustainableMonths === 'inf'
            ? '预计可持续到 100 岁以上。'
            : `预计可持续到 ${formatAgeMonths(result.depletionAgeMonths!)}。`
        }`;

  const hoverPt = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <h3 className="chart-title">资产变化曲线</h3>
      {width > 0 && (
        <div className="chart-inner">
          <svg
            width={width}
            height={H}
            role="img"
            aria-label="资产变化曲线：横轴为年龄，纵轴为资产。实线为 FIRE 前积累期，虚线为 FIRE 后提取期，并标记 FIRE 开始与资产耗尽时点。"
            onPointerMove={handleMove}
            onPointerLeave={() => setHoverIdx(null)}
          >
            {/* Y 轴网格与刻度 */}
            {[0, result.targetAsset, yMax].map((v, i) => (
              <g key={i}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="#e3e8ef"
                  strokeDasharray={v === result.targetAsset ? '4 4' : undefined}
                />
                <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#8b98a6">
                  {v === 0 ? '0' : formatMoney(v).replace(/ 元$/, '')}
                </text>
              </g>
            ))}
            {/* X 轴刻度 */}
            {[
              { age: firstAge, label: result.outcome === 'already' ? '现在' : `${inputs.age} 岁` },
              { age: firePt.ageMonths, label: formatAgeMonths(firePt.ageMonths) },
              { age: lastAge, label: hasDepletion ? formatAgeMonths(lastAge) : '100 岁' },
            ].map((t, i) => (
              <text
                key={i}
                x={x(t.age)}
                y={H - 10}
                textAnchor="middle"
                fontSize="11"
                fill="#8b98a6"
              >
                {t.label}
              </text>
            ))}
            {/* 目标资产参考线 */}
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={targetY}
              y2={targetY}
              stroke={TARGET_LINE}
              strokeDasharray="6 4"
            />
            <text x={width - PAD.right} y={targetY - 6} textAnchor="end" fontSize="11" fill={TARGET_LINE}>
              目标资产
            </text>
            {/* 资产曲线：积累期实线、提取期虚线，不以颜色区分阶段 */}
            {accumulatePts.length > 1 && (
              <path d={toPath(accumulatePts)} fill="none" stroke="#24344d" strokeWidth="2.5" strokeLinejoin="round" />
            )}
            <path d={toPath(withdrawPts)} fill="none" stroke={WITHDRAW} strokeWidth="2.5" strokeDasharray="7 5" strokeLinejoin="round" />
            {/* FIRE 开始标记 */}
            <circle cx={x(firePt.ageMonths)} cy={y(firePt.asset)} r="5.5" fill={ACCENT} stroke="#fff" strokeWidth="2">
              <title>FIRE 开始</title>
            </circle>
            {/* 资产耗尽标记 */}
            {hasDepletion && (
              <circle cx={x(endPt.ageMonths)} cy={y(endPt.asset)} r="5.5" fill={DANGER} stroke="#fff" strokeWidth="2">
                <title>资产耗尽</title>
              </circle>
            )}
            {/* 悬停交互层 */}
            {hoverPt && (
              <line
                x1={x(hoverPt.ageMonths)}
                x2={x(hoverPt.ageMonths)}
                y1={PAD.top}
                y2={H - PAD.bottom}
                stroke="#8b98a6"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}
            {hoverPt && (
              <circle cx={x(hoverPt.ageMonths)} cy={y(hoverPt.asset)} r="4.5" fill="#24344d" stroke="#fff" strokeWidth="1.5" />
            )}
            <rect
              x={PAD.left}
              y={PAD.top}
              width={plotW}
              height={plotH}
              fill="transparent"
              style={{ pointerEvents: 'visible' }}
            />
          </svg>
          {hoverPt && width > 0 && (
            <div
              className="chart-tooltip"
              style={{
                left: Math.min(Math.max(x(hoverPt.ageMonths), PAD.left), width - PAD.right),
                top: Math.max(34, y(hoverPt.asset)),
              }}
            >
              {formatAgeMonths(hoverPt.ageMonths)} · {formatMoney(hoverPt.asset)}
            </div>
          )}
          <ul className="chart-legend">
            <li>
              <span className="legend-line solid" /> 积累期（实线）
            </li>
            <li>
              <span className="legend-line dashed" /> 提取期（虚线）
            </li>
            <li>
              <span className="legend-dot fire" /> FIRE 开始
            </li>
            {hasDepletion && (
              <li>
                <span className="legend-dot end" /> 资产耗尽
              </li>
            )}
            <li>
              <span className="legend-line target" /> 目标资产
            </li>
          </ul>
          <p className="chart-summary">{summary}</p>
        </div>
      )}
    </div>
  );
}
