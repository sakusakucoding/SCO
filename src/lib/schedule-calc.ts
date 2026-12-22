// 年間スケジュールの日付計算。画面から切り離した純関数で、タイムゾーンに左右されないよう UTC で扱います。
import type { ScheduleItem, Tab, Shift, Toggle } from '../data/schedule-items.ts';

export interface Ymd { y: number; m: number; d: number }
export type Chukan = 'all' | 'none' | '1' | '3'; // 消費税の中間申告：すべて表示／なし／年1回／年3回
export interface Flags {
  tokurei: boolean; enchou: boolean; npo: boolean; yakuin: boolean; staff: boolean;
  kazei: boolean; shokyaku: boolean; car: boolean; chukan: Chukan; // 消費税の課税事業者／償却資産あり／社用車あり／中間申告の回数
}
export const defaultFlags: Flags = {
  tokurei: false, enchou: false, npo: false, yakuin: false, staff: false,
  kazei: true, shokyaku: true, car: true, chukan: 'all',
};
export interface Win { y: number; m: number } // 表示する12か月の最初の月

const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (t: Ymd) => `${t.y}-${pad(t.m)}-${pad(t.d)}`;
export const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const dowOf = (t: Ymd) => new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay(); // 0=日
export const DOW = ['日', '月', '火', '水', '木', '金', '土'];
export const fmt = (t: Ymd) => `${t.m}/${t.d}(${DOW[dowOf(t)]})`;
export const fmtFull = (t: Ymd) => `${t.y}-${pad(t.m)}-${pad(t.d)}(${DOW[dowOf(t)]})`;
const addDay = (t: Ymd): Ymd => {
  const n = new Date(Date.UTC(t.y, t.m - 1, t.d + 1));
  return { y: n.getUTCFullYear(), m: n.getUTCMonth() + 1, d: n.getUTCDate() };
};
const idx = (y: number, m: number) => y * 12 + (m - 1); // 月の通し番号
const fromIdx = (i: number) => ({ y: Math.floor(i / 12), m: (i % 12) + 1 });

/** 休日（土日祝、国税は12/29〜1/3も）なら、次の平日まで進める */
export function shiftDate(t: Ymd, shift: Shift, holidays: ReadonlySet<string>): Ymd {
  if (shift === 'none') return t;
  const rest = (x: Ymd) =>
    dowOf(x) === 0 || dowOf(x) === 6 || holidays.has(keyOf(x)) ||
    (shift === 'next_business_day_kokuzei' && ((x.m === 12 && x.d >= 29) || (x.m === 1 && x.d <= 3)));
  let cur = t;
  while (rest(cur)) cur = addDay(cur);
  return cur;
}

const toggleOn = (t: Toggle, f: Flags) =>
  t === 'tokurei' ? f.tokurei : t === 'enchou' ? f.enchou : t === 'npo' ? f.npo : t === 'yakuin_only' ? f.yakuin :
  t === 'kazei' ? f.kazei : t === 'shokyaku' ? f.shokyaku : t === 'car' ? f.car :
  t === 'chukan3' ? f.kazei && (f.chukan === 'all' || f.chukan === '3') : t === 'chukan1' ? f.kazei && (f.chukan === 'all' || f.chukan === '1') : false;

export function isVisible(item: ScheduleItem, tab: Tab, f: Flags): boolean {
  if (!item.tabs.includes(tab)) return false;
  if (item.showWhen && !item.showWhen.every((t) => toggleOn(t, f))) return false;
  if (item.hideWhen && item.hideWhen.some((t) => toggleOn(t, f))) return false;
  // 個人事業主タブ：給与を払う人向けの項目は「人を雇っている」のときだけ
  if (tab === 'kojin' && !f.staff && item.taisho !== '個人事業主' && item.taisho !== '該当時') return false;
  return true;
}

/** 表示する12か月の最初の月。会社＝今日を含む事業年度の期首、それ以外＝今年の1月。yearOffset で前後の年度へ */
export function windowStart(tab: Tab, fyMonth: number, today: Ymd, yearOffset = 0): Win {
  let start: Win;
  if (tab === 'company') {
    // 今日を含む事業年度の決算月（末）を求め、その11か月前が期首
    let endY = today.y;
    if (today.m > fyMonth) endY += 1;
    const s = fromIdx(idx(endY, fyMonth) - 11);
    start = s;
  } else {
    start = { y: today.y, m: 1 };
  }
  return { y: start.y + yearOffset, m: start.m };
}

export interface Row {
  item: ScheduleItem;
  date?: Ymd; // 実日付（ずれ反映後）
  from?: Ymd; // ずれる前の日（ずれたときだけ）
  text?: string; // 日付にならない時期の表示
  slot: number | 'always'; // 12か月の何番目か（0〜11）
}

function dayOf(y: number, m: number, day: number | '末'): Ymd {
  return { y, m, d: day === '末' ? lastDay(y, m) : day };
}

export function place(item: ScheduleItem, win: Win, fyMonth: number, holidays: ReadonlySet<string>): Row | null {
  const wi = idx(win.y, win.m);
  const due = item.due;
  const mk = (t: Ymd, slot: number): Row => {
    const d = shiftDate(t, item.shift, holidays);
    const moved = keyOf(d) !== keyOf(t);
    return { item, date: d, from: moved ? t : undefined, slot };
  };
  const slotOfMonth = (calMonth: number) => (calMonth - win.m + 12) % 12;
  const yearOfSlot = (slot: number) => fromIdx(wi + slot);
  switch (due.kind) {
    case 'monthly':
      return { item, slot: 'always', text: due.day === '末' ? '毎月末日' : `毎月${due.day}日` };
    case 'fixed': {
      const s = slotOfMonth(due.month);
      const { y } = yearOfSlot(s);
      return mk(dayOf(y, due.month, due.day), s);
    }
    case 'fixedRange': {
      const s = slotOfMonth(due.to[0]);
      const { y } = yearOfSlot(s);
      const row = mk(dayOf(y, due.to[0], due.to[1]), s);
      row.text = `${due.from[0]}/${due.from[1]}〜${due.to[0]}/${due.to[1]}`;
      return row;
    }
    case 'relative': {
      // 決算月M（事業年度の末）。M+1以降は、前の事業年度の決算から数える
      const endIdx = wi + 11;
      const base = due.offsetMonths >= 1 ? endIdx - 12 : endIdx;
      const s = base + due.offsetMonths - wi;
      if (s < 0 || s > 11) return null;
      const { y, m } = fromIdx(wi + s);
      return mk(dayOf(y, m, due.day), s);
    }
    case 'event': {
      if (due.month !== undefined) return { item, slot: slotOfMonth(due.month), text: due.text };
      if (due.offsetMonths !== undefined) {
        const o = due.offsetMonths;
        const s = 11 + (o >= 1 ? o - 12 : o);
        if (s < 0 || s > 11) return null;
        return { item, slot: s, text: due.text };
      }
      return { item, slot: 'always', text: due.text };
    }
  }
}

const sortKey = (r: Row) => (r.date ? keyOf(r.date) : '9999');

export interface Month { y: number; m: number; rows: Row[] }
export interface Schedule { months: Month[]; always: Row[] }

export function buildSchedule(
  allItems: readonly ScheduleItem[], tab: Tab, fyMonth: number, flags: Flags, win: Win, holidays: ReadonlySet<string>,
): Schedule {
  const wi = idx(win.y, win.m);
  const months: Month[] = Array.from({ length: 12 }, (_, i) => ({ ...fromIdx(wi + i), rows: [] }));
  const always: Row[] = [];
  for (const item of allItems) {
    if (!isVisible(item, tab, flags)) continue;
    const row = place(item, win, fyMonth, holidays);
    if (!row) continue;
    if (row.slot === 'always') always.push(row);
    else months[row.slot].rows.push(row);
  }
  months.forEach((mo) => mo.rows.sort((a, b) => sortKey(a).localeCompare(sortKey(b))));
  return { months, always };
}

/** 今月のやること：開いた日の月の項目（期限が近い順）。毎月の項目は今月分の日付を入れる */
export function thisMonth(sch: Schedule, today: Ymd, holidays: ReadonlySet<string>): Row[] | null {
  const mo = sch.months.find((x) => x.y === today.y && x.m === today.m);
  if (!mo) return null; // 表示中の年度に今月が含まれない
  const rows = [...mo.rows];
  for (const r of sch.always) {
    if (r.item.due.kind !== 'monthly') continue;
    const day = r.item.due.day;
    const t = dayOf(today.y, today.m, day);
    const d = shiftDate(t, r.item.shift, holidays);
    rows.push({ item: r.item, date: d, from: keyOf(d) !== keyOf(t) ? t : undefined, slot: 0 });
  }
  return rows.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
}

/** 毎月の項目を、表示中の12か月ぶんの実日付の行に展開する（ICS・カレンダー表示用） */
export function expandMonthly(sch: Schedule, win: Win, holidays: ReadonlySet<string>): Row[] {
  const out: Row[] = [];
  const wi = idx(win.y, win.m);
  for (const r of sch.always) {
    if (r.item.due.kind !== 'monthly') continue;
    for (let i = 0; i < 12; i++) {
      const { y, m } = fromIdx(wi + i);
      const t = dayOf(y, m, r.item.due.day);
      const d = shiftDate(t, r.item.shift, holidays);
      out.push({ item: r.item, date: d, from: keyOf(d) !== keyOf(t) ? t : undefined, slot: i });
    }
  }
  return out;
}
