import { describe, expect, it } from 'vitest';
import { validateInputs, type FieldKey } from './validate';

function raw(overrides: Partial<Record<FieldKey, string>> = {}): Record<FieldKey, string> {
  return {
    age: '30',
    assets: '300000',
    income: '20000',
    expenses: '10000',
    fireExpenses: '8000',
    returnPct: '3',
    swrPct: '4',
    ...overrides,
  };
}

describe('validateInputs', () => {
  it('合法输入：无错误、可解析', () => {
    const v = validateInputs(raw());
    expect(v.errors).toEqual({});
    expect(v.warnings).toEqual({});
    expect(v.missingCount).toBe(0);
    expect(v.parsed?.age).toBe(30);
  });

  it('空输入：逐项提示并统计缺失数量', () => {
    const v = validateInputs(raw({ age: '', assets: '', income: '', expenses: '', fireExpenses: '' }));
    expect(v.missingCount).toBe(5);
    expect(v.errors.age).toBe('请填写当前年龄');
    expect(v.parsed).toBeNull();
  });

  it('金额千位分隔符输入可正常解析', () => {
    const v = validateInputs(raw({ assets: '2,400,000' }));
    expect(v.parsed?.assets).toBe(2_400_000);
  });

  it('负数金额：阻断', () => {
    const v = validateInputs(raw({ income: '-100' }));
    expect(v.errors.income).toBe('金额不能为负数');
    expect(v.parsed).toBeNull();
  });

  it('年龄非整数或超过 99：阻断', () => {
    expect(validateInputs(raw({ age: '30.5' })).errors.age).toBe('年龄请填写整数');
    expect(validateInputs(raw({ age: '100' })).errors.age).toBe('年龄需小于 100 岁');
  });

  it('收益率低于 -100% 或达到 100%：阻断', () => {
    expect(validateInputs(raw({ returnPct: '-101' })).errors.returnPct).toBe('收益率不能低于 -100%');
    expect(validateInputs(raw({ returnPct: '100' })).errors.returnPct).toBe('收益率需小于 100%');
  });

  it('收益率偏高：仅警告，不阻断', () => {
    const v = validateInputs(raw({ returnPct: '20' }));
    expect(v.errors.returnPct).toBeUndefined();
    expect(v.warnings.returnPct).toBeTruthy();
    expect(v.parsed).not.toBeNull();
  });

  it('提取率非正数或超 100%：阻断；偏高：仅警告', () => {
    expect(validateInputs(raw({ swrPct: '0' })).errors.swrPct).toBe('提取率需大于 0');
    expect(validateInputs(raw({ swrPct: '101' })).errors.swrPct).toBe('提取率需不超过 100%');
    const v = validateInputs(raw({ swrPct: '12' }));
    expect(v.errors.swrPct).toBeUndefined();
    expect(v.warnings.swrPct).toBeTruthy();
  });

  it('极大金额：阻断', () => {
    expect(validateInputs(raw({ assets: '1e16' })).errors.assets).toBe('金额过大，请检查输入');
  });
});
