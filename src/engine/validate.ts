/** 输入解析与校验（纯函数）。阻断性错误阻止计算；警告仅提示，不阻止。 */
import type { FireInputs } from './fire';
import { parseAmountInput } from './format';

export type FieldKey =
  | 'age'
  | 'assets'
  | 'income'
  | 'expenses'
  | 'fireExpenses'
  | 'returnPct'
  | 'swrPct';

export interface ParsedInputs {
  age: number;
  assets: number;
  income: number;
  expenses: number;
  fireExpenses: number;
  returnPct: number;
  swrPct: number;
}

export type FieldErrors = Partial<Record<FieldKey, string>>;
export type FieldWarnings = Partial<Record<FieldKey, string>>;

export interface ValidationResult {
  parsed: ParsedInputs | null;
  errors: FieldErrors;
  warnings: FieldWarnings;
  missingCount: number;
}

const REQUIRED_FIELDS: FieldKey[] = ['age', 'assets', 'income', 'expenses', 'fireExpenses'];

/** 收益率 > 15% 视为明显过于乐观（非阻断） */
const OPTIMISTIC_RETURN = 15;
/** 提取率 > 10% 视为明显偏高（非阻断） */
const HIGH_SWR = 10;

export function validateInputs(raw: Record<FieldKey, string>): ValidationResult {
  const errors: FieldErrors = {};
  const warnings: FieldWarnings = {};

  const ageRaw = raw.age.trim();
  if (ageRaw === '') {
    errors.age = '请填写当前年龄';
  } else {
    const age = Number(ageRaw);
    if (!Number.isInteger(age)) errors.age = '年龄请填写整数';
    else if (age < 0) errors.age = '年龄不能为负数';
    else if (age >= 100) errors.age = '年龄需小于 100 岁';
  }

  const amountFields: Array<{ key: FieldKey; label: string }> = [
    { key: 'assets', label: '可投资净资产' },
    { key: 'income', label: '每月税后收入' },
    { key: 'expenses', label: '当前每月支出' },
    { key: 'fireExpenses', label: 'FIRE 后每月支出' },
  ];
  for (const { key, label } of amountFields) {
    const v = parseAmountInput(raw[key]);
    if (v === null) errors[key] = `请填写${label}`;
    else if (v < 0) errors[key] = '金额不能为负数';
    else if (v > 1e15) errors[key] = '金额过大，请检查输入';
  }

  const returnRaw = raw.returnPct.trim();
  if (returnRaw === '') {
    errors.returnPct = '请填写预期年化实际收益率';
  } else {
    const r = Number(returnRaw);
    if (!Number.isFinite(r)) errors.returnPct = '收益率请填写数字';
    else if (r < -100) errors.returnPct = '收益率不能低于 -100%';
    else if (r >= 100) errors.returnPct = '收益率需小于 100%';
    else if (r > OPTIMISTIC_RETURN) {
      warnings.returnPct = '收益率明显高于长期历史水平，结果可能过于乐观。';
    }
  }

  const swrRaw = raw.swrPct.trim();
  if (swrRaw === '') {
    errors.swrPct = '请填写安全提取率';
  } else {
    const s = Number(swrRaw);
    if (!Number.isFinite(s)) errors.swrPct = '提取率请填写数字';
    else if (s <= 0) errors.swrPct = '提取率需大于 0';
    else if (s > 100) errors.swrPct = '提取率需不超过 100%';
    else if (s > HIGH_SWR) {
      warnings.swrPct = '安全提取率明显高于常见范围（3%–5%），目标资产可能被低估。';
    }
  }

  const missingCount = REQUIRED_FIELDS.filter((k) => raw[k].trim() === '').length;

  const hasBlocking = Object.keys(errors).length > 0;
  const parsed: ParsedInputs | null = hasBlocking
    ? null
    : {
        age: Number(ageRaw),
        assets: parseAmountInput(raw.assets) as number,
        income: parseAmountInput(raw.income) as number,
        expenses: parseAmountInput(raw.expenses) as number,
        fireExpenses: parseAmountInput(raw.fireExpenses) as number,
        returnPct: Number(returnRaw),
        swrPct: Number(swrRaw),
      };

  return { parsed, errors, warnings, missingCount };
}

/** 解析结果 -> 引擎输入 */
export function toFireInputs(p: ParsedInputs): FireInputs {
  return {
    currentAge: p.age,
    netAssets: p.assets,
    monthlyIncome: p.income,
    currentExpenses: p.expenses,
    fireExpenses: p.fireExpenses,
    annualReturnPct: p.returnPct,
    withdrawalRatePct: p.swrPct,
  };
}
