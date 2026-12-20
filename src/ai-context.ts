// Compact text context for the AI assistant built from the Insight Engine state and
// the verified China prices dataset. Shared by the Node gateway and the Worker.

import type { AnalysisState } from './analysis/engine.ts';
import type { ChinaPricesPayload } from './china-prices.ts';

const n = (v: unknown, d = 1): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : '—';

export function formatAnalysisContext(s: AnalysisState): string {
  const lines: string[] = [`موتور تحلیل (ALX Insight Engine) — تاریخ داده ${s.asOf}:`];
  if (s.regimes?.length) {
    lines.push(
      'رژیم‌های بازار: ' +
        s.regimes.map((r) => `${r.segment}: ${r.label} (اعتماد ${r.confidence})`).join('؛ '),
    );
  }
  const sigs = (s.signals || [])
    .filter((x) => x.value && Number.isFinite(x.value.v))
    .slice(0, 16)
    .map((x) => `${x.label}=${n(x.value!.v, Math.abs(x.value!.v) < 10 ? 3 : 1)}${x.unit ? ' ' + x.unit : ''}`);
  if (sigs.length) lines.push('سیگنال‌ها: ' + sigs.join('؛ '));
  const targetIds = new Set(['LME_CASH', 'LME_3M', 'SHFE_AO', 'SHFE_AL', 'USDCNY', 'DXY']);
  const fcs = (s.forecasts || [])
    .filter((f) => targetIds.has(f.id) && (f.h === 5 || f.h === 21))
    .map(
      (f) =>
        `${f.id} افق ${f.h} روزه: P10/P50/P90 = ${n(f.p10, 0)}/${n(f.p50, 0)}/${n(f.p90, 0)}${f.unit ? ' ' + f.unit : ''} · اعتماد ${f.confidence.level}`,
    );
  if (fcs.length) lines.push('پیش‌بینی‌ها: ' + fcs.join('؛ '));
  if (s.trader) {
    const tr = s.trader;
    const parts = [`اسپرد ناخالص ${n(tr.grossSpread, 1)} USD/t`, `اسپرد خالص ${n(tr.netSpread, 1)} USD/t`];
    if (tr.partial?.length) parts.push('جزئی: ' + tr.partial.join('، '));
    if (!tr.ok) parts.push('محاسبه کامل نیست');
    lines.push('حاشیهٔ تبدیل معامله‌گر: ' + parts.join(' · '));
  }
  if (s.votes) {
    lines.push(
      `رأی‌گیری سیگنال‌ها برای ${s.votes.target}: امتیاز خالص ${n(s.votes.net, 2)}${s.votes.conflict ? ' (تعارض سیگنال‌ها)' : ''} · ${s.votes.rule}`,
    );
  }
  if (s.scenarios) {
    const sc = s.scenarios.items
      .slice(0, 5)
      .map((x) => `${x.name} (احتمال ${n((x.probability || 0) * 100, 0)}٪): ${x.mechanism}`)
      .join('؛ ');
    if (sc) lines.push(`سناریوها (${s.scenarios.target}، ${s.scenarios.h} روزه): ${sc}`);
  }
  return lines.join('\n');
}

export function formatChinaPricesContext(p: ChinaPricesPayload): string {
  const lines: string[] = [`قیمت‌های تأییدشدهٔ چین (ساخت ${String(p.generatedAt || '').slice(0, 10)}):`];
  for (const r of (p.rows || []).slice(0, 18)) {
    const src = (r.sources || []).map((s) => s.domain).filter(Boolean).slice(0, 3).join('، ');
    lines.push(
      `- ${r.company}${r.companyFa ? ' (' + r.companyFa + ')' : ''} | ${r.product}${r.scope ? ' — ' + r.scope : ''} | ${r.value ?? '—'} ${r.unit || ''} | تاریخ ${String(r.date || '—').slice(0, 10)} | تأیید ${r.verifiedBy || 0} منبع${src ? ' (' + src + ')' : ''}`,
    );
  }
  if (!p.rows?.length) lines.push('- دادهٔ تأییدشده‌ای موجود نیست.');
  return lines.join('\n');
}
