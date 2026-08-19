/**
 * FIRE 计算引擎（纯函数，无副作用，可独立测试）。
 *
 * 规则（与 PRD.md 保持一致）：
 * - 金额按"今天的购买力"计算，收益率为扣除通胀后的实际收益率。
 * - 目标资产 = FIRE 后月支出 × 12 ÷ 安全提取率。
 * - 按月模拟：积累期"月初加入储蓄后整月增长"；FIRE 后"月初提取支出后整月增长"。
 * - 首次达到目标资产的月份即为 FIRE 开始；FIRE 后模拟到 100 岁，
 *   100 岁仍有剩余资产则可持续时间为 inf。
 */

export interface FireInputs {
  /** 当前年龄（周岁，整数，0–99） */
  currentAge: number;
  /** 当前可投资净资产（元，>= 0） */
  netAssets: number;
  /** 每月税后收入（元，>= 0） */
  monthlyIncome: number;
  /** 当前每月支出（元，>= 0） */
  currentExpenses: number;
  /** FIRE 后每月支出（元，>= 0） */
  fireExpenses: number;
  /** 预期年化实际收益率（%，-100 < r < 100） */
  annualReturnPct: number;
  /** 安全提取率（%，> 0 且 <= 100） */
  withdrawalRatePct: number;
}

export type Outcome = 'already' | 'projected' | 'never';

export interface SeriesPoint {
  /** 该月对应的年龄（月数，自出生起） */
  ageMonths: number;
  /** 该月月初资产（元，展示用，不低于 0） */
  asset: number;
  phase: 'accumulate' | 'withdraw';
}

export interface FireResult {
  outcome: Outcome;
  /** 目标资产（元） */
  targetAsset: number;
  /** 每月储蓄 = 收入 - 当前支出（元，可为负） */
  monthlySavings: number;
  /** 储蓄率（0–1），收入为 0 时为 null */
  savingsRate: number | null;
  /** FIRE 时年龄（月数）；already 时为当前年龄 */
  fireAgeMonths: number | null;
  /** 距 FIRE 还有多少个月；already 时为 0；never 时为 null */
  fireMonthsFromNow: number | null;
  /** FIRE 后可持续月数；资金可撑过 100 岁时为 'inf'；never 时为 null */
  sustainableMonths: number | 'inf' | null;
  /** 资产耗尽时年龄（月数）；inf 或 never 时为 null */
  depletionAgeMonths: number | null;
  /** FIRE 当月的资产（元） */
  assetAtFire: number | null;
  /** never 时的原因 */
  neverReason: 'deficit' | 'insufficient' | null;
  /** 逐月资产序列（用于图表） */
  series: SeriesPoint[];
}

const AGE_LIMIT = 100;

export function calculateFire(input: FireInputs): FireResult {
  const {
    currentAge,
    netAssets,
    monthlyIncome,
    currentExpenses,
    fireExpenses,
    annualReturnPct,
    withdrawalRatePct,
  } = input;

  const monthlySavings = monthlyIncome - currentExpenses;
  const savingsRate = monthlyIncome > 0 ? monthlySavings / monthlyIncome : null;
  const targetAsset = (fireExpenses * 12) / (withdrawalRatePct / 100);
  const monthlyRate = Math.pow(1 + annualReturnPct / 100, 1 / 12) - 1;
  const startAgeMonths = currentAge * 12;
  const horizonMonths = (AGE_LIMIT - currentAge) * 12; // currentAge < 100 已由校验保证

  const grow = (asset: number, cash: number): number => (asset + cash) * (1 + monthlyRate);

  // —— 积累期：逐月模拟，直到首次达到目标资产 ——
  const series: SeriesPoint[] = [{ ageMonths: startAgeMonths, asset: Math.max(0, netAssets), phase: 'accumulate' }];
  let asset = netAssets;
  let fireMonth: number | null = null;

  if (asset >= targetAsset) {
    fireMonth = 0;
  } else {
    for (let m = 1; m <= horizonMonths; m++) {
      asset = grow(asset, monthlySavings);
      series.push({ ageMonths: startAgeMonths + m, asset: Math.max(0, asset), phase: 'accumulate' });
      if (asset >= targetAsset) {
        fireMonth = m;
        break;
      }
      // 资产已归零且没有新增储蓄：在零利率或负利率下不可能再增长
      if (asset <= 0 && monthlySavings <= 0 && monthlyRate <= 0) break;
      if (!Number.isFinite(asset)) break;
    }
  }

  if (fireMonth === null) {
    const neverReason: 'deficit' | 'insufficient' =
      monthlySavings < 0 && asset <= netAssets ? 'deficit' : 'insufficient';
    return {
      outcome: 'never',
      targetAsset,
      monthlySavings,
      savingsRate,
      fireAgeMonths: null,
      fireMonthsFromNow: null,
      sustainableMonths: null,
      depletionAgeMonths: null,
      assetAtFire: null,
      neverReason,
      series,
    };
  }

  const fireAgeMonths = startAgeMonths + fireMonth;
  const assetAtFire = Math.max(0, asset);
  const outcome: Outcome = fireMonth === 0 ? 'already' : 'projected';

  // —— FIRE 后：每月初提取支出，再整月增长 ——
  let withdrawAsset = assetAtFire;
  const monthsAfterFire = horizonMonths - fireMonth;
  let sustainableMonths: number | 'inf' = 'inf';
  let depletionAgeMonths: number | null = null;

  for (let k = 1; k <= monthsAfterFire; k++) {
    withdrawAsset = (withdrawAsset - fireExpenses) * (1 + monthlyRate);
    series.push({
      ageMonths: fireAgeMonths + k,
      asset: Math.max(0, withdrawAsset),
      phase: 'withdraw',
    });
    // 提取后余额归零即视为当月耗尽（含恰好取完的边界情况）
    if (withdrawAsset <= 0) {
      sustainableMonths = k;
      depletionAgeMonths = fireAgeMonths + k;
      break;
    }
    if (!Number.isFinite(withdrawAsset)) break; // 巨额资产下的浮点溢出视为永不耗尽
  }

  return {
    outcome,
    targetAsset,
    monthlySavings,
    savingsRate,
    fireAgeMonths,
    fireMonthsFromNow: fireMonth,
    sustainableMonths,
    depletionAgeMonths,
    assetAtFire,
    neverReason: null,
    series,
  };
}
