// 受け入れテスト（要件定義書 11 章）。実行：npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { items } from '../src/data/schedule-items.ts';
import { defaultFlags, buildSchedule, windowStart, thisMonth, fmtFull, shiftDate, type Flags, type Row } from '../src/lib/schedule-calc.ts';

const holidays = new Set<string>(JSON.parse(readFileSync(new URL('../src/data/holidays.json', import.meta.url), 'utf8')));
const base: Flags = defaultFlags;
const rowsOf = (s: ReturnType<typeof buildSchedule>) => [...s.months.flatMap((m) => m.rows), ...s.always];
const find = (rows: Row[], id: string) => rows.find((r) => r.item.id === id);
const company = (fy: number, f: Partial<Flags>, today = { y: 2027, m: 1, d: 5 }) => {
  const win = windowStart('company', fy, today);
  return { win, sch: buildSchedule(items, 'company', fy, { ...base, ...f }, win, holidays) };
};

test('3月決算：確定申告は 2027-05-31(月)、延長特例ONなら 2027-06-30(水)', () => {
  const today = { y: 2027, m: 4, d: 10 }; // 2027年度（2027-04〜2028-03）
  const a = company(3, {}, today);
  assert.equal(fmtFull(find(rowsOf(a.sch), 'shinkoku')!.date!), '2027-05-31(月)');
  const b = company(3, { enchou: true }, today);
  assert.equal(find(rowsOf(b.sch), 'shinkoku'), undefined);
  assert.equal(fmtFull(find(rowsOf(b.sch), 'shinkoku-enchou')!.date!), '2027-06-30(水)');
});

test('9月決算・延長ON（2026年9月期）：2026-12-31 が 2027-01-04(月) にずれる', () => {
  const { sch } = company(9, { enchou: true }, { y: 2026, m: 12, d: 22 });
  const r = find(rowsOf(sch), 'shinkoku-enchou')!;
  assert.equal(fmtFull(r.date!), '2027-01-04(月)');
  assert.equal(fmtFull(r.from!), '2026-12-31(木)');
});

test('2027-01-31(日) の法定調書・給与支払報告書・償却資産 → 2027-02-01(月)', () => {
  const { sch } = company(3, {}, { y: 2027, m: 1, d: 5 });
  for (const id of ['hotei-chosho', 'kyuyo-hokokusho', 'shokyaku']) {
    assert.equal(fmtFull(find(rowsOf(sch), id)!.date!), '2027-02-01(月)', id);
  }
});

test('2027-07-10(土) の算定基礎届・年度更新・源泉税特例 → 2027-07-12(月)', () => {
  const { sch } = company(3, { tokurei: true }, { y: 2027, m: 7, d: 1 });
  for (const id of ['santei', 'roho-koshin', 'gensen-tokurei-1']) {
    assert.equal(fmtFull(find(rowsOf(sch), id)!.date!), '2027-07-12(月)', id);
  }
});

test('納期の特例ON：毎月10日の源泉・住民税が消え、1/20・6/10・7/10・12/10 が出る', () => {
  const off = rowsOf(company(3, {}).sch).map((r) => r.item.id);
  assert.ok(off.includes('gensen-monthly') && off.includes('juminzei-monthly'));
  assert.ok(!off.some((id) => id.includes('tokurei')));
  const on = rowsOf(company(3, { tokurei: true }).sch).map((r) => r.item.id);
  assert.ok(!on.includes('gensen-monthly') && !on.includes('juminzei-monthly'));
  for (const id of ['gensen-tokurei-2', 'juminzei-tokurei-1', 'gensen-tokurei-1', 'juminzei-tokurei-2']) assert.ok(on.includes(id), id);
});

test('役員のみON：労働保険が出ない。算定基礎届・年末調整は出る', () => {
  const ids = rowsOf(company(3, { yakuin: true }).sch).map((r) => r.item.id);
  for (const id of ['roho-koshin', 'roho-ennou-2', 'roho-ennou-3', 'koyo-ryoritsu', 'saichin']) assert.ok(!ids.includes(id), id);
  for (const id of ['santei', 'nenmatsu', 'nenmatsu-junbi']) assert.ok(ids.includes(id), id);
});

test('12か月表示は、どの決算月でも期首月から始まる（決算月の翌月）', () => {
  for (let fy = 1; fy <= 12; fy++) {
    const { sch } = company(fy, {});
    assert.equal(sch.months.length, 12);
    assert.equal(sch.months[0].m, (fy % 12) + 1, `決算月${fy}`);
    assert.equal(sch.months[11].m, fy);
    // 決算月の申告は期首から2か月目に入る
    assert.equal(sch.months[1].rows.some((r) => r.item.id === 'shinkoku'), true, `決算月${fy}`);
  }
});

test('今月のやること：開いた日の月の項目が期限順に並ぶ', () => {
  const today = { y: 2027, m: 7, d: 1 };
  const { sch } = company(3, {}, today);
  const rows = thisMonth(sch, today, holidays)!;
  const ids = rows.map((r) => r.item.id);
  assert.ok(ids.includes('santei') && ids.includes('gensen-monthly') && ids.includes('shaho-monthly'));
  const keys = rows.filter((r) => r.date).map((r) => fmtFull(r.date!));
  assert.deepEqual(keys, [...keys].sort());
  assert.ok(!ids.includes('nenmatsu')); // 12月のもの
});

test('個人事業主：暦年表示。人を雇っていなければ給与関係が出ない', () => {
  const today = { y: 2027, m: 2, d: 1 };
  const win = windowStart('kojin', 12, today);
  assert.deepEqual(win, { y: 2027, m: 1 });
  const solo = rowsOf(buildSchedule(items, 'kojin', 12, base, win, holidays)).map((r) => r.item.id);
  assert.ok(solo.includes('kojin-kakutei') && !solo.includes('nenmatsu'));
  const staff = rowsOf(buildSchedule(items, 'kojin', 12, { ...base, staff: true }, win, holidays)).map((r) => r.item.id);
  assert.ok(staff.includes('nenmatsu') && staff.includes('hotei-chosho'));
  // 確定申告 3/15（2027年は月曜）
  const k = find(rowsOf(buildSchedule(items, 'kojin', 12, base, win, holidays)), 'kojin-kakutei')!;
  assert.equal(fmtFull(k.date!), '2027-03-15(月)');
});

test('年末年始：国税は 12/29〜1/3 も休日、地方税・社保は土日祝のみ', () => {
  assert.equal(fmtFull(shiftDate({ y: 2026, m: 12, d: 29 }, 'next_business_day_kokuzei', holidays)), '2027-01-04(月)');
  assert.equal(fmtFull(shiftDate({ y: 2026, m: 12, d: 29 }, 'next_business_day', holidays)), '2026-12-29(火)');
  assert.equal(fmtFull(shiftDate({ y: 2027, m: 3, d: 21 }, 'next_business_day', holidays)), '2027-03-23(火)'); // 日曜＋振替休日
});

test('項目の id は重複しない', () => {
  const ids = items.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

import { buildIcs } from '../src/lib/schedule-ics.ts';
import { parseState, toParams } from '../src/lib/schedule-params.ts';

test('ICS：終日予定で、ずれ反映後の日付と説明が入る', () => {
  const ics = buildIcs(new URLSearchParams('tab=company&m=3&tokurei=1'), holidays, { y: 2026, m: 12, d: 22 });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR') && ics.trimEnd().endsWith('END:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270712')); // 2027-07-10(土) → 07-12
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270531')); // 3月決算の確定申告
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20260531')); // 今の事業年度（2026-04〜）
  assert.ok(!ics.includes('源泉所得税の納付（前月')); // 納期の特例ON：毎月10日は出ない
  assert.ok(ics.includes('用意するもの'));
  for (const l of ics.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75, l);
});

test('URLパラメータの往復', () => {
  const s = parseState(new URLSearchParams('tab=company&m=9&enchou=1&car=0&chukan=3&view=cal'));
  assert.equal(s.m, 9); assert.equal(s.flags.enchou, true); assert.equal(s.flags.car, false); assert.equal(s.flags.chukan, '3'); assert.equal(s.view, 'cal');
  assert.equal(toParams(s).toString(), 'tab=company&m=9&enchou=1&car=0&chukan=3&view=cal');
});

test('追加の切替：社用車・償却資産・課税事業者・中間申告', () => {
  const ids = (f: Partial<Flags>) => rowsOf(company(3, f).sch).map((r) => r.item.id);
  assert.ok(ids({}).includes('jidosha-zei') && ids({}).includes('shokyaku'));
  assert.ok(!ids({ car: false }).includes('jidosha-zei') && !ids({ shokyaku: false }).includes('shokyaku'));
  assert.ok(ids({ chukan: '3' }).includes('shohi-chukan3-1') && !ids({ chukan: '1' }).includes('shohi-chukan3-1') && !ids({ chukan: 'none' }).includes('shohi-chukan3-3'));
  assert.ok(!ids({ kazei: false }).includes('shohi-chukan3-1'));
});
