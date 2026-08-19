import { calculateFire, type FireInputs, type FireResult } from '../engine/fire';
import type { ParsedInputs } from '../engine/validate';
import { toFireInputs } from '../engine/validate';
import { formatDuration } from '../engine/format';

interface ScenariosProps {
  inputs: ParsedInputs;
  result: FireResult;
}

interface Scenario {
  title: string;
  delta: number | null;
}

function buildScenarios(inputs: ParsedInputs, base: FireResult): Scenario[] {
  const baseMonths = base.fireMonthsFromNow;
  const alt = (patch: Partial<FireInputs>): number | null => {
    if (baseMonths === null) return null;
    const r = calculateFire({ ...toFireInputs(inputs), ...patch });
    if (r.outcome !== 'projected' || r.fireMonthsFromNow === null) return null;
    return baseMonths - r.fireMonthsFromNow;
  };
  return [
    { title: '每月收入增加 1,000 元', delta: alt({ monthlyIncome: inputs.income + 1000 }) },
    { title: '当前每月支出减少 1,000 元', delta: alt({ currentExpenses: Math.max(0, inputs.expenses - 1000) }) },
    { title: 'FIRE 后每月支出减少 1,000 元', delta: alt({ fireExpenses: Math.max(0, inputs.fireExpenses - 1000) }) },
  ];
}

export default function Scenarios({ inputs, result }: ScenariosProps) {
  const scenarios = buildScenarios(inputs, result);
  return (
    <section className="scenarios">
      <h3 className="section-subtitle">调整条件，看看能提前多少年</h3>
      <p className="scenarios-note">以下为单项调整的粗略对比，修改上方输入即可实时更新结果。</p>
      <div className="scenario-grid">
        {scenarios.map((s) => (
          <div className="scenario-card" key={s.title}>
            <p className="scenario-title">{s.title}</p>
            <p className="scenario-delta">
              {s.delta === null
                ? '100 岁前仍无法实现 FIRE'
                : s.delta > 0
                  ? `可以提前约 ${formatDuration(s.delta)} 开始 FIRE`
                  : 'FIRE 时间没有明显变化'}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
