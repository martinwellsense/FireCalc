import type { FieldErrors, FieldKey } from '../engine/validate';

export const FIELD_LABELS: Record<FieldKey, string> = {
  age: '当前年龄',
  assets: '当前可投资净资产',
  income: '每月税后收入',
  expenses: '当前每月支出',
  fireExpenses: 'FIRE 后每月支出',
  returnPct: '预期年化实际收益率',
  swrPct: '安全提取率',
};

interface FieldErrorSummaryProps {
  errors: FieldErrors;
  onJump: (key: FieldKey) => void;
}

export default function FieldErrorSummary({ errors, onJump }: FieldErrorSummaryProps) {
  const entries = (Object.keys(errors) as FieldKey[]).filter((k) => errors[k]);
  if (entries.length === 0) return null;
  return (
    <div className="error-summary" role="alert">
      <p className="error-summary-title">请修正以下问题：</p>
      <ul className="error-summary-list">
        {entries.map((k) => (
          <li key={k}>
            <button type="button" className="error-jump" onClick={() => onJump(k)}>
              {FIELD_LABELS[k]}：{errors[k]}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
