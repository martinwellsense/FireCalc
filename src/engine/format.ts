/** 展示格式化工具（纯函数） */

/** 年龄/时长：总月数 -> "47 岁 5 个月"；整年时省略月数 */
export function formatAgeMonths(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (months === 0) return `${years} 岁`;
  return `${years} 岁 ${months} 个月`;
}

/** 时长：总月数 -> "12 年 8 个月"；不足 1 年时只显示月 */
export function formatDuration(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0) return `${months} 个月`;
  if (months === 0) return `${years} 年`;
  return `${years} 年 ${months} 个月`;
}

/** 金额 -> "240 万元" / "8,000 元" / "1.5 亿元" */
export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  const strip = (s: string) => s.replace(/\.0$/, '');
  const abs = Math.abs(amount);
  if (abs >= 1e8) return `${strip((amount / 1e8).toFixed(1))} 亿元`;
  if (abs >= 1e4) return `${strip((amount / 1e4).toFixed(1))} 万元`;
  return `${Math.round(amount).toLocaleString('zh-CN')} 元`;
}

/** 储蓄率（0–1）-> "40%"；null 显示 "—" */
export function formatRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) return '—';
  return `${Math.round(rate * 100)}%`;
}

/** 输入框展示：给整数部分加千位分隔符（金额字段用），小数保留最多 2 位 */
export function formatInputDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return trimmed;
  const [intPart, decPart] = String(n).split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart ? `${grouped}.${decPart.slice(0, 2)}` : grouped;
}

/** 解析输入：去掉千位分隔符和空白，返回数字；无法解析时为 null */
export function parseAmountInput(raw: string): number | null {
  const cleaned = raw.replace(/[,，\s]/g, '');
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}
