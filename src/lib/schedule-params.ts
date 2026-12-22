// URLパラメータと画面の状態の相互変換。画面・埋め込み・カレンダー購読（ICS）で共通に使います。
import { defaultFlags, type Chukan, type Flags } from './schedule-calc.ts';
import type { Tab } from '../data/schedule-items.ts';

export interface State { tab: Tab; m: number; y: number; view: 'list' | 'cal'; flags: Flags }

const TABS: Tab[] = ['normal', 'kojin', 'company'];
const ON = ['staff', 'tokurei', 'enchou', 'npo', 'yakuin'] as const; // 1 のとき有効
const OFF = ['kazei', 'shokyaku', 'car'] as const; // 0 のとき無効（初期値は有効）

export function parseState(p: URLSearchParams, defaultTab: Tab = 'normal'): State {
  const tab = TABS.includes(p.get('tab') as Tab) ? (p.get('tab') as Tab) : defaultTab;
  const m = Math.min(12, Math.max(1, Math.floor(Number(p.get('m'))) || 3));
  const y = Math.max(-1, Math.min(1, Math.floor(Number(p.get('y'))) || 0));
  const flags: Flags = { ...defaultFlags };
  ON.forEach((k) => { flags[k] = p.get(k) === '1'; });
  OFF.forEach((k) => { flags[k] = p.get(k) !== '0'; });
  const c = p.get('chukan');
  flags.chukan = (['all', 'none', '1', '3'].includes(c || '') ? c : 'all') as Chukan;
  if (tab === 'normal') Object.assign(flags, { ...defaultFlags });
  return { tab, m, y, view: p.get('view') === 'cal' ? 'cal' : 'list', flags };
}

export function toParams(s: State, withView = true): URLSearchParams {
  const p = new URLSearchParams();
  p.set('tab', s.tab);
  if (s.tab === 'company') p.set('m', String(s.m));
  if (s.tab !== 'normal') {
    ON.forEach((k) => { if (s.flags[k] && (s.tab === 'company' || k === 'staff' || k === 'tokurei')) p.set(k, '1'); });
    OFF.forEach((k) => { if (!s.flags[k]) p.set(k, '0'); });
    if (s.flags.chukan !== 'all') p.set('chukan', s.flags.chukan);
  }
  if (s.y) p.set('y', String(s.y));
  if (withView && s.view === 'cal') p.set('view', 'cal');
  return p;
}
