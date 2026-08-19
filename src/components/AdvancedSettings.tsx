import Collapsible from './Collapsible';
import NumberField from './NumberField';
import type { FieldErrors, FieldWarnings } from '../engine/validate';

interface AdvancedSettingsProps {
  returnPct: string;
  swrPct: string;
  onReturnChange: (v: string) => void;
  onSwrChange: (v: string) => void;
  onBlur: (key: 'returnPct' | 'swrPct') => void;
  errors: FieldErrors;
  warnings: FieldWarnings;
  showErrors: boolean;
}

function fmt(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '') return '—';
  const n = Number(trimmed);
  return Number.isFinite(n) ? `${n}%` : '—';
}

export default function AdvancedSettings({
  returnPct,
  swrPct,
  onReturnChange,
  onSwrChange,
  onBlur,
  errors,
  warnings,
  showErrors,
}: AdvancedSettingsProps) {
  return (
    <section className="card">
      <Collapsible title="高级设置" summary={`实际收益率 ${fmt(returnPct)} · 安全提取率 ${fmt(swrPct)}`} id="advanced">
        <div className="field-grid">
          <NumberField
            id="field-returnPct"
            label="预期年化实际收益率"
            unit="%/年"
            inputMode="decimal"
            info="实际收益率是扣除通货膨胀后的年化收益率。长期历史水平通常为 2%–5%，过高的预期会让结果过于乐观。"
            value={returnPct}
            onChange={onReturnChange}
            onBlur={() => onBlur('returnPct')}
            error={showErrors ? errors.returnPct : undefined}
            warning={warnings.returnPct}
          />
          <NumberField
            id="field-swrPct"
            label="安全提取率"
            unit="%/年"
            inputMode="decimal"
            info="每年从资产中提取用于生活的比例。经典研究建议 4%，3%–5% 为常见范围；比例越高目标资产越低，但资金耗尽的概率越大。"
            value={swrPct}
            onChange={onSwrChange}
            onBlur={() => onBlur('swrPct')}
            error={showErrors ? errors.swrPct : undefined}
            warning={warnings.swrPct}
          />
        </div>
      </Collapsible>
    </section>
  );
}
