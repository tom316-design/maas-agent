export type CheckStatus = 'pass' | 'fail' | 'warning';

export interface CheckItem {
  id: number;
  name: string;
  status: CheckStatus;
  description: string;
  suggestion?: string;
}

export interface StatusStats {
  pass: number;
  fail: number;
  warning: number;
}

const STATUS_LABELS: Record<CheckStatus, string> = {
  pass: '通过',
  fail: '不通过',
  warning: '警告',
};

export function getStatusLabel(status: CheckStatus): string {
  return STATUS_LABELS[status];
}

export function getStatusStats(items: CheckItem[]): StatusStats {
  return {
    pass: items.filter(item => item.status === 'pass').length,
    fail: items.filter(item => item.status === 'fail').length,
    warning: items.filter(item => item.status === 'warning').length,
  };
}

export function calculateScore(items: CheckItem[]): number {
  if (items.length === 0) return 0;
  const { pass, warning } = getStatusStats(items);
  return Math.round((pass + warning * 0.5) / items.length * 100);
}

export function formatCheckResults(items: CheckItem[]): string {
  return items.map(item => `
### ${item.name}
- 状态：${getStatusLabel(item.status)}
- 问题描述：${item.description}
${item.suggestion ? `- 改进建议：${item.suggestion}` : ''}`).join('\n');
}

export function getPercentage(count: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((count / total) * 100);
}
