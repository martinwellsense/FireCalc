import { describe, expect, it } from 'vitest';
import { calculateFire, type FireInputs } from './fire';

function base(overrides: Partial<FireInputs> = {}): FireInputs {
  return {
    currentAge: 30,
    netAssets: 300_000,
    monthlyIncome: 20_000,
    currentExpenses: 10_000,
    fireExpenses: 8_000,
    annualReturnPct: 3,
    withdrawalRatePct: 4,
    ...overrides,
  };
}

describe('calculateFire 基础规则', () => {
  it('目标资产 = FIRE 后月支出 × 12 ÷ 提取率', () => {
    const r = calculateFire(base({ fireExpenses: 8_000, withdrawalRatePct: 4 }));
    expect(r.targetAsset).toBe(2_400_000);
  });

  it('储蓄率 = 储蓄 / 收入；收入为 0 时为 null', () => {
    expect(calculateFire(base()).savingsRate).toBeCloseTo(0.5);
    expect(calculateFire(base({ monthlyIncome: 0, currentExpenses: 0 })).savingsRate).toBeNull();
  });
});

describe('PRD 测试场景', () => {
  it('1. 当前已经达到 FIRE 目标：显示 already', () => {
    const r = calculateFire(base({ netAssets: 5_000_000 }));
    expect(r.outcome).toBe('already');
    expect(r.fireMonthsFromNow).toBe(0);
  });

  it('2. 正常工作若干年后实现 FIRE，且 FIRE 时资产达到目标', () => {
    const r = calculateFire(base());
    expect(r.outcome).toBe('projected');
    expect(r.fireMonthsFromNow).toBeGreaterThan(0);
    expect(r.assetAtFire).toBeGreaterThanOrEqual(r.targetAsset);
    expect(r.sustainableMonths).not.toBe('inf');
  });

  it('3. 收支相等：无新增储蓄，资产只能靠增长', () => {
    const r = calculateFire(base({ currentExpenses: 20_000 }));
    expect(r.monthlySavings).toBe(0);
    // 零利率时永远达不到目标
    const zeroGrowth = calculateFire(base({ currentExpenses: 20_000, annualReturnPct: 0 }));
    expect(zeroGrowth.outcome).toBe('never');
  });

  it('4. 支出高于收入且资产不足：never（deficit）', () => {
    const r = calculateFire(base({ currentExpenses: 25_000, netAssets: 100_000 }));
    expect(r.outcome).toBe('never');
    expect(r.neverReason).toBe('deficit');
  });

  it('5. 当前资产为零，靠储蓄逐步达到目标', () => {
    const r = calculateFire(base({ netAssets: 0 }));
    expect(r.outcome).toBe('projected');
    expect(r.fireMonthsFromNow).toBeGreaterThan(0);
  });

  it('6a. 收益率为零：仅靠储蓄积累', () => {
    const r = calculateFire(base({ annualReturnPct: 0 }));
    expect(r.outcome).toBe('projected');
  });

  it('6b. 收益率为负：积累速度下降', () => {
    const r = calculateFire(base({ annualReturnPct: -2 }));
    expect(r.outcome).toBe('projected');
    expect(r.fireMonthsFromNow).toBeGreaterThan(
      calculateFire(base({ annualReturnPct: 3 })).fireMonthsFromNow ?? 0,
    );
  });

  it('7. FIRE 后资金很快耗尽：给出具体耗尽年龄', () => {
    // 零收益率下确定性耗尽：目标 240 万，FIRE 后每月提取 8000，25 年（300 个月）耗尽
    const r = calculateFire(base({ annualReturnPct: 0, netAssets: 0, fireExpenses: 8_000 }));
    expect(r.outcome).toBe('projected');
    expect(r.sustainableMonths).toBe(300);
    expect(r.depletionAgeMonths).not.toBeNull();
    if (typeof r.sustainableMonths === 'number') {
      expect(r.depletionAgeMonths).toBe(r.fireAgeMonths! + r.sustainableMonths);
    }
    expect(r.depletionAgeMonths).toBeLessThan(100 * 12);
  });

  it('8. 资金可维持到 100 岁以上：显示 inf', () => {
    const r = calculateFire(base({ netAssets: 5_000_000, fireExpenses: 4_000 }));
    expect(r.outcome).toBe('already');
    expect(r.sustainableMonths).toBe('inf');
    expect(r.depletionAgeMonths).toBeNull();
  });

  it('9. 100 岁前无法实现 FIRE：never，而非 inf', () => {
    const r = calculateFire(
      base({ currentAge: 60, netAssets: 100_000, monthlyIncome: 5_000, currentExpenses: 5_000, fireExpenses: 10_000 }),
    );
    expect(r.outcome).toBe('never');
    expect(r.sustainableMonths).toBeNull();
  });

  it('10. 极大金额不崩溃且结果稳定', () => {
    const r = calculateFire(base({ netAssets: 1e12, monthlyIncome: 1e7, fireExpenses: 1e6 }));
    expect(r.outcome).toBe('already');
    expect(r.sustainableMonths).toBe('inf');
  });

  it('11. 小数输入正常参与计算', () => {
    const r = calculateFire(base({ monthlyIncome: 12_345.67, currentExpenses: 6_789.12 }));
    expect(r.monthlySavings).toBeCloseTo(5_556.55, 2);
    expect(r.outcome).toBe('projected');
  });

  it('12. 资产恰好等于目标资产：already', () => {
    const r = calculateFire(base({ netAssets: 2_400_000 }));
    expect(r.outcome).toBe('already');
  });

  it('13. FIRE 后支出为 0：目标为 0，永远可持续', () => {
    const r = calculateFire(base({ fireExpenses: 0 }));
    expect(r.outcome).toBe('already');
    expect(r.sustainableMonths).toBe('inf');
  });

  it('14. 积累序列完整：FIRE 前为 accumulate，之后为 withdraw', () => {
    const r = calculateFire(base());
    expect(r.series[0].phase).toBe('accumulate');
    expect(r.series[r.series.length - 1].phase).toBe('withdraw');
    const firePointIdx = r.series.findIndex((p) => p.ageMonths === r.fireAgeMonths);
    expect(firePointIdx).toBeGreaterThan(0);
  });
});
