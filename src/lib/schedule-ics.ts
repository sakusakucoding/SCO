// カレンダー購読（iCalendar）の生成。向こう2事業年度（個人・ノーマルは2年）ぶんの終日予定を返します。
import { items, type ScheduleItem } from '../data/schedule-items.ts';
import { buildSchedule, expandMonthly, keyOf, windowStart, type Row, type Ymd } from './schedule-calc.ts';
import { parseState } from './schedule-params.ts';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// 75バイトで折り返す（RFC 5545）
function fold(line: string): string {
  const enc = new TextEncoder();
  let out = '', cur = '', n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > 74) { out += cur + '\r\n '; cur = ''; n = 1; }
    cur += ch; n += b;
  }
  return out + cur;
}
const ymd = (t: Ymd) => keyOf(t).replace(/-/g, '');
const nextDay = (t: Ymd): Ymd => { const d = new Date(Date.UTC(t.y, t.m - 1, t.d + 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };

function describe(it: ScheduleItem): string {
  const parts = [`区分：${it.kubun}`, `対象：${it.condition ? `${it.taisho}（${it.condition}）` : it.taisho}`];
  if (it.junbi) parts.push(`用意するもの：${it.junbi}`);
  if (it.dashisaki) parts.push(`出し先・方法：${it.dashisaki}`);
  if (it.note) parts.push(it.note);
  it.links.forEach((l) => parts.push(`${l.label}：${l.url}`));
  parts.push('※ 目安です。最新の情報は各公式ページでご確認ください。');
  return parts.join('\n');
}

export function buildIcs(params: URLSearchParams, holidays: ReadonlySet<string>, today: Ymd, host = 'sakuma-cpaoffice.com'): string {
  const st = parseState(params);
  const rows = new Map<string, Row>();
  for (const yo of [0, 1]) {
    const win = windowStart(st.tab, st.m, today, yo);
    const sch = buildSchedule(items, st.tab, st.m, st.flags, win, holidays);
    const all = [...sch.months.flatMap((mo) => mo.rows), ...expandMonthly(sch, win, holidays)];
    for (const r of all) if (r.date) rows.set(`${r.item.id}@${keyOf(r.date)}`, r);
  }
  const name = st.tab === 'company' ? `年間スケジュール（${st.m}月決算）` : st.tab === 'kojin' ? '年間スケジュール（個人事業主）' : '年間スケジュール（ノーマル）';
  const stamp = `${keyOf(today).replace(/-/g, '')}T000000Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SCO//schedule//JA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`, 'X-WR-TIMEZONE:Asia/Tokyo', 'X-PUBLISHED-TTL:PT12H', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H'];
  [...rows.entries()].sort(([a], [b]) => a.split('@')[1].localeCompare(b.split('@')[1])).forEach(([uid, r]) => {
    lines.push('BEGIN:VEVENT', `UID:${uid}-${st.tab}@${host}`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(r.date!)}`, `DTEND;VALUE=DATE:${ymd(nextDay(r.date!))}`,
      `SUMMARY:${esc(`[${r.item.kubun}] ${r.item.name}`)}`, `DESCRIPTION:${esc(describe(r.item))}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
