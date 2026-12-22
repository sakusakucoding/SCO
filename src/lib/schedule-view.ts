// 画面（/schedule と埋め込み）で共通に使う、表示まわりの部品。
import type { ScheduleItem, Tab } from '../data/schedule-items.ts';
import { fmt, type Row, type Ymd } from './schedule-calc.ts';

export const KUBUN: Record<string, 'must' | 'cond' | 'opt'> = { 必須: 'must', 該当時: 'cond', 任意: 'opt' };
const TAISHO_KOJIN: Record<string, string> = { 全社: '給与を払う人', 社保加入: '社会保険に入っている事業所', 従業員あり: '従業員がいる事業所' };

/** 開いた日（日本時間） */
export function todayJst(): Ymd {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number);
  return { y: p[0], m: p[1], d: p[2] };
}

export function el(tag: string, cls?: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export const taishoText = (it: ScheduleItem, tab: Tab) => {
  const t = tab === 'kojin' ? TAISHO_KOJIN[it.taisho] ?? it.taisho : it.taisho;
  return it.condition ? `${t}（${it.condition}）` : t;
};

export function detail(it: ScheduleItem, tab: Tab) {
  const dl = el('dl', 'detail');
  const add = (k: string, v: string | HTMLElement) => {
    dl.append(el('dt', undefined, k));
    const dd = el('dd');
    if (typeof v === 'string') dd.textContent = v; else dd.append(v);
    dl.append(dd);
  };
  add('対象', taishoText(it, tab));
  if (it.junbi) add('用意するもの', it.junbi);
  if (it.dashisaki) add('出し先・方法', it.dashisaki);
  if (it.note) add('ひとこと', it.note);
  if (it.links.length) {
    const ul = el('ul');
    it.links.forEach((l) => {
      const li = el('li'); const a = el('a', undefined, l.label) as HTMLAnchorElement;
      a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); ul.append(li);
    });
    add('公式リンク', ul);
  }
  add('最終確認日', it.checkedAt || '未確認（公式ページで確認してからご利用ください）');
  return dl;
}

/** 項目1行（クリックで詳細が開く） */
export function li(r: Row, tab: Tab) {
  const row = el('li');
  const det = el('details');
  const sum = el('summary');
  const top = el('div', 'top');
  const when = el('span', 'when');
  if (r.date) {
    if (r.from) when.append(el('s', undefined, fmt(r.from)), ' → ', fmt(r.date)); else when.textContent = fmt(r.date);
  } else if (r.text) when.textContent = r.text;
  if (r.date && r.text && r.item.due.kind === 'fixedRange') when.append(el('span', 'memo', `（${r.text}）`));
  top.append(el('span', `badge ${KUBUN[r.item.kubun]}`, r.item.kubun));
  if (when.textContent) top.append(when);
  top.append(el('span', 'title', r.item.name));
  sum.append(top, el('div', 'memo', `対象：${taishoText(r.item, tab)}`));
  det.append(sum, detail(r.item, tab));
  row.append(det);
  return row;
}

export function list(rows: Row[], tab: Tab) {
  const ul = el('ul', 'ev');
  rows.forEach((r) => ul.append(li(r, tab)));
  return ul;
}
