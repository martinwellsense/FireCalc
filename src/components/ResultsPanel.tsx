import type { FireResult } from '../engine/fire';
import type { FieldWarnings, ParsedInputs } from '../engine/validate';
import { formatAgeMonths, formatDuration, formatMoney, formatRate } from '../engine/format';
import AssetChart from './AssetChart';
import Scenarios from './Scenarios';
import Assumptions from './Assumptions';

interface ResultsPanelProps {
  result: FireResult;
  inputs: ParsedInputs;
  warnings: FieldWarnings;
  onReset: () => void;
}

export default function ResultsPanel({ result, inputs, warnings, onReset }: ResultsPanelProps) {
  const { outcome } = result;

  return (
    <section className="results" aria-live="polite">
      <h2 className="results-title">测算结果</h2>

      {outcome === 'never' && (
        <div className="status-banner danger">
          <p className="status-main">按当前条件，100 岁前无法实现 FIRE</p>
          <p className="status-sub">
            {result.neverReason === 'deficit'
              ? `目前每月存在 ${formatMoney(-result.monthlySavings)} 缺口，资产无法持续积累。`
              : '即使按当前条件持续积累，资产在 100 岁前也达不到目标资产。'}
          </p>
        </div>
      )}

      {outcome === 'already' && (
        <div className="status-banner success">
          <p className="status-main">按照当前假设，你现在即可 FIRE</p>
        </div>
      )}

      {(outcome === 'projected' || outcome === 'already') && (
        <div className="core-grid">
          <div className="result-card">
            <p className="result-label">FIRE 开始时间</p>
            <p className="result-value">{outcome === 'already' ? '现在' : formatAgeMonths(result.fireAgeMonths!)}</p>
            <p className="result-sub">{outcome === 'already' ? '已经达到目标资产' : '预计开始 FIRE'}</p>
          </div>
          {outcome === 'projected' && (
            <div className="result-card">
              <p className="result-label">距离现在</p>
              <p className="result-value">{formatDuration(result.fireMonthsFromNow!)}</p>
              <p className="result-sub">从现在起</p>
            </div>
          )}
          <div className="result-card">
            <p className="result-label">可持续年龄</p>
            {result.sustainableMonths === 'inf' ? (
              <>
                <p className="result-value">inf</p>
                <p className="result-sub">在当前模型下，100 岁以前资金不会耗尽</p>
              </>
            ) : (
              <>
                <p className="result-value">{formatAgeMonths(result.depletionAgeMonths!)}</p>
                <p className="result-sub">当前模型下资金耗尽的年龄</p>
              </>
            )}
          </div>
        </div>
      )}

      <dl className="stats-grid">
        <div className="stat">
          <dt>FIRE 目标资产</dt>
          <dd>{formatMoney(result.targetAsset)}</dd>
        </div>
        {outcome !== 'never' && (
          <div className="stat">
            <dt>FIRE 时预计资产</dt>
            <dd>{formatMoney(result.assetAtFire!)}</dd>
          </div>
        )}
        <div className="stat">
          <dt>{result.monthlySavings >= 0 ? '当前每月储蓄' : '当前每月缺口'}</dt>
          <dd>{formatMoney(Math.abs(result.monthlySavings))}</dd>
        </div>
        <div className="stat">
          <dt>当前储蓄率</dt>
          <dd>{formatRate(result.savingsRate)}</dd>
        </div>
      </dl>

      {outcome !== 'never' && <AssetChart result={result} inputs={inputs} />}
      {outcome === 'projected' && <Scenarios inputs={inputs} result={result} />}

      <Assumptions inputs={inputs} warnings={warnings} />

      <div className="reset-row">
        <button type="button" className="btn-ghost" onClick={onReset}>
          重新填写
        </button>
      </div>
    </section>
  );
}
