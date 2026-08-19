import Collapsible from './Collapsible';
import type { FieldWarnings, ParsedInputs } from '../engine/validate';
import { formatMoney } from '../engine/format';

interface AssumptionsProps {
  inputs: ParsedInputs;
  warnings: FieldWarnings;
}

export default function Assumptions({ inputs, warnings }: AssumptionsProps) {
  return (
    <Collapsible title="查看计算依据" id="assumptions">
      <dl className="assumptions">
        <div className="assumption-row">
          <dt>预期年化实际收益率</dt>
          <dd>{inputs.returnPct}%（实际）</dd>
        </div>
        <div className="assumption-row">
          <dt>安全提取率</dt>
          <dd>{inputs.swrPct}%</dd>
        </div>
        <div className="assumption-row">
          <dt>FIRE 后月支出</dt>
          <dd>{formatMoney(inputs.fireExpenses)}</dd>
        </div>
        <div className="assumption-row">
          <dt>目标资产</dt>
          <dd>FIRE 后月支出 × 12 ÷ 安全提取率</dd>
        </div>
        <div className="assumption-row">
          <dt>模拟方式</dt>
          <dd>
            按月复利：月收益率 = (1 + 年化实际收益率)^(1/12) − 1；积累期月初加入储蓄后增长，FIRE 后月初提取支出后增长。
          </dd>
        </div>
        <div className="assumption-row">
          <dt>未考虑的因素</dt>
          <dd>养老金、社保、医疗与大额支出、税收、市场波动与通胀波动。</dd>
        </div>
      </dl>
      {(warnings.returnPct || warnings.swrPct) && (
        <ul className="assumption-warnings">
          {warnings.returnPct && <li>{warnings.returnPct}</li>}
          {warnings.swrPct && <li>{warnings.swrPct}</li>}
        </ul>
      )}
      <p className="disclaimer">这是基于固定收入、支出和收益率的情景估算，不是投资建议，也不代表未来收益保证。</p>
    </Collapsible>
  );
}
