import { useMemo, useRef, useState } from 'react';
import { calculateFire } from './engine/fire';
import { formatMoney, formatRate, parseAmountInput } from './engine/format';
import { validateInputs, toFireInputs, type FieldKey } from './engine/validate';
import NumberField from './components/NumberField';
import AdvancedSettings from './components/AdvancedSettings';
import FieldErrorSummary from './components/FieldErrorSummary';
import ResultsPanel from './components/ResultsPanel';

const INITIAL_FIELDS: Record<FieldKey, string> = {
  age: '',
  assets: '',
  income: '',
  expenses: '',
  fireExpenses: '',
  returnPct: '3',
  swrPct: '4',
};

const FIELD_IDS: Record<FieldKey, string> = {
  age: 'field-age',
  assets: 'field-assets',
  income: 'field-income',
  expenses: 'field-expenses',
  fireExpenses: 'field-fireExpenses',
  returnPct: 'field-returnPct',
  swrPct: 'field-swrPct',
};

export default function App() {
  const [fields, setFields] = useState<Record<FieldKey, string>>(INITIAL_FIELDS);
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [hasCalculated, setHasCalculated] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const { parsed, errors, warnings, missingCount } = useMemo(() => validateInputs(fields), [fields]);
  const result = useMemo(() => (parsed ? calculateFire(toFireInputs(parsed)) : null), [parsed]);

  const setField = (key: FieldKey, value: string) => setFields((prev) => ({ ...prev, [key]: value }));
  const blurField = (key: FieldKey) => setTouched((prev) => ({ ...prev, [key]: true }));

  /** 当前每月支出变化时，若用户未手动改过 FIRE 后支出，则自动同步 */
  const handleExpensesChange = (value: string) => {
    setFields((prev) => {
      const next = { ...prev, expenses: value };
      if (!touched.fireExpenses) {
        const n = parseAmountInput(value);
        if (n !== null) next.fireExpenses = String(n);
      }
      return next;
    });
  };

  /** 每月收支下的即时派生提示 */
  const savingsLine = useMemo(() => {
    const income = parseAmountInput(fields.income);
    const expenses = parseAmountInput(fields.expenses);
    if (income === null || expenses === null) return null;
    const savings = income - expenses;
    if (savings > 0) {
      return { tone: 'positive', text: `你目前每月可储蓄 ${formatMoney(savings)}，储蓄率为 ${formatRate(savings / income)}。` };
    }
    if (savings === 0) {
      return { tone: 'neutral', text: '你目前没有新增储蓄，资产只能依靠投资增长。' };
    }
    return { tone: 'danger', text: `你目前每月支出超过收入 ${formatMoney(-savings)}，按当前条件资产无法持续积累。` };
  }, [fields.income, fields.expenses]);

  const handleSubmit = () => {
    setSubmitAttempted(true);
    if (result) setHasCalculated(true);
    window.setTimeout(() => {
      const target = result ? resultsRef.current : summaryRef.current;
      target?.scrollIntoView({ behavior: 'smooth', block: result ? 'start' : 'center' });
    }, 50);
  };

  const handleReset = () => {
    setFields(INITIAL_FIELDS);
    setTouched({});
    setHasCalculated(false);
    setSubmitAttempted(false);
  };

  const jumpToField = (key: FieldKey) => {
    const el = document.getElementById(FIELD_IDS[key]);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus();
  };

  const showErrorSummary = (submitAttempted || hasCalculated) && !result && Object.keys(errors).length > 0;
  const showFieldError = (key: FieldKey) => touched[key] || submitAttempted;
  const fireHint = !touched.fireExpenses && fields.fireExpenses !== '' ? '已按当前生活水平填入，你可以修改。' : undefined;

  return (
    <main className="page">
      <header className="hero">
        <h1>你的 FIRE 还要多久？</h1>
        <p className="hero-sub">输入几个数字，测算何时可以开始 FIRE，以及资金预计能支持到几岁。</p>
        <p className="privacy-note">无需注册，数据仅在本地计算</p>
      </header>

      <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        <section className="card">
          <h2 className="card-title">现在的你</h2>
          <div className="field-grid">
            <NumberField
              id={FIELD_IDS.age}
              label="当前年龄"
              unit="岁"
              inputMode="numeric"
              value={fields.age}
              onChange={(v) => setField('age', v)}
              onBlur={() => blurField('age')}
              error={showFieldError('age') ? errors.age : undefined}
            />
            <NumberField
              id={FIELD_IDS.assets}
              label="当前可投资净资产"
              unit="元"
              group
              info="包括现金、存款、基金、股票等；通常不包括不准备变现的自住房。"
              value={fields.assets}
              onChange={(v) => setField('assets', v)}
              onBlur={() => blurField('assets')}
              error={showFieldError('assets') ? errors.assets : undefined}
            />
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">每月收支</h2>
          <div className="field-grid">
            <NumberField
              id={FIELD_IDS.income}
              label="每月税后收入"
              unit="元/月"
              group
              value={fields.income}
              onChange={(v) => setField('income', v)}
              onBlur={() => blurField('income')}
              error={showFieldError('income') ? errors.income : undefined}
            />
            <NumberField
              id={FIELD_IDS.expenses}
              label="当前每月支出"
              unit="元/月"
              group
              value={fields.expenses}
              onChange={handleExpensesChange}
              onBlur={() => blurField('expenses')}
              error={showFieldError('expenses') ? errors.expenses : undefined}
            />
          </div>
          {savingsLine && <p className={`savings-line ${savingsLine.tone}`}>{savingsLine.text}</p>}
        </section>

        <section className="card">
          <h2 className="card-title">FIRE 后的生活</h2>
          <NumberField
            id={FIELD_IDS.fireExpenses}
            label="FIRE 后每月支出"
            unit="元/月"
            group
            hint={fireHint}
            value={fields.fireExpenses}
            onChange={(v) => setField('fireExpenses', v)}
            onBlur={() => blurField('fireExpenses')}
            error={showFieldError('fireExpenses') ? errors.fireExpenses : undefined}
          />
        </section>

        <AdvancedSettings
          returnPct={fields.returnPct}
          swrPct={fields.swrPct}
          onReturnChange={(v) => setField('returnPct', v)}
          onSwrChange={(v) => setField('swrPct', v)}
          onBlur={blurField}
          errors={errors}
          warnings={warnings}
          showErrors={submitAttempted}
        />

        <div ref={summaryRef}>
          {showErrorSummary && <FieldErrorSummary errors={errors} onJump={jumpToField} />}
        </div>

        <div className="submit-row">
          {!hasCalculated ? (
            <>
              <button type="submit" className="btn-primary">
                计算我的 FIRE 时间
              </button>
              {missingCount > 0 && <span className="missing-hint">还需填写 {missingCount} 项</span>}
            </>
          ) : (
            <p className="live-hint">修改任意输入，结果会实时更新。</p>
          )}
        </div>
      </form>

      {hasCalculated && result && parsed && (
        <div ref={resultsRef}>
          <ResultsPanel result={result} inputs={parsed} warnings={warnings} onReset={handleReset} />
        </div>
      )}

      <footer className="footer">
        <p>
          本工具按固定收入、支出和收益率进行情景估算，不构成投资建议。结果会随输入实时更新，所有计算都在你的浏览器本地完成。
        </p>
      </footer>
    </main>
  );
}
