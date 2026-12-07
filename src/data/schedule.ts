// 決算月別 年間スケジュールの元データ。期限・数値は、国税庁・日本年金機構・厚生労働省・自治体のページで確認したものです。
// 変更するときは、この表だけを直せば、ページに反映されます。
export type EventType = 'must' | 'cond' | 'opt';

export interface Item {
  when: string;
  title: string;
  type: EventType;
  note?: string;
  tag?: 'nokiOn' | 'nokiOff' | 'extend';
}
export interface CalendarItem extends Item { month: number }
export interface FiscalItem extends Item { offset: number }
export interface NpoItem extends Item { offset?: number; event?: boolean; calendarMonth?: number }

export const monthly: Item[] = [
  { when: '毎月10日', title: '源泉所得税の納付', type: 'must', note: '前月支払分', tag: 'nokiOff' },
  { when: '毎月10日', title: '住民税（特別徴収）の納入', type: 'must', note: '前月天引き分', tag: 'nokiOff' },
  { when: '毎月末日', title: '社会保険料の納付', type: 'must', note: '前月分。口座振替が一般的' },
  { when: '給与日の前', title: '勤怠締め・給与計算・振込', type: 'must' },
  { when: '月初〜10日ごろ', title: '月次締め（記帳・通帳照合・請求書発行・経費精算）', type: 'opt' },
  { when: '月次締めの後', title: '予算と実績の比較', type: 'opt' },
  { when: '賞与を払ったとき', title: '賞与支払届', type: 'cond', note: '支給日から5日以内' },
  { when: '入社・退社のとき', title: '社会保険の資格取得届・喪失届、雇用保険の手続き', type: 'cond', note: '社保は事実発生から5日以内' },
  { when: '固定給が変わったとき', title: '月額変更届', type: 'cond', note: '変動月から3か月平均で2等級以上ずれたら' },
];

export const calendarFixed: CalendarItem[] = [
  { month: 1, when: '1月20日', title: '源泉所得税の納付（納期の特例・7〜12月分）', type: 'cond', tag: 'nokiOn' },
  { month: 1, when: '1月31日', title: '法定調書合計表・源泉徴収票などの提出（税務署）', type: 'must' },
  { month: 1, when: '1月31日', title: '給与支払報告書の提出（市区町村）', type: 'must', note: '1月1日に住んでいた市区町村へ' },
  { month: 1, when: '1月31日', title: '償却資産申告（市区町村）', type: 'cond', note: '事業用の償却資産がある場合' },
  { month: 1, when: '1月31日', title: '労働保険料の延納 第3期', type: 'cond', note: '延納している場合' },
  { month: 3, when: '3月中', title: '健康保険・介護保険の料率改定の確認', type: 'opt', note: '協会けんぽは例年3月分（4月納付）から' },
  { month: 4, when: '4月', title: '雇用保険料率の改定の確認・給与ソフト更新', type: 'opt' },
  { month: 5, when: '5月31日まで', title: '住民税の特別徴収税額決定通知書が届く', type: 'must', note: '6月給与から新税額' },
  { month: 5, when: '5月末が多い', title: '自動車税（種別割）・軽自動車税の納付', type: 'cond', note: '社用車がある場合。期限は自治体で確認' },
  { month: 6, when: '6月1日〜', title: '労働保険の年度更新 開始', type: 'must', note: '7月10日まで' },
  { month: 6, when: '6月10日', title: '住民税特別徴収の納入（納期の特例・12〜5月分）', type: 'cond', tag: 'nokiOn' },
  { month: 6, when: '6月の給与', title: '住民税を新税額に切り替え', type: 'must' },
  { month: 7, when: '7月1日〜10日', title: '算定基礎届の提出', type: 'must', note: '9月分から標準報酬改定' },
  { month: 7, when: '7月10日', title: '労働保険の年度更新の期限・延納 第1期', type: 'must' },
  { month: 7, when: '7月10日', title: '源泉所得税の納付（納期の特例・1〜6月分）', type: 'cond', tag: 'nokiOn' },
  { month: 7, when: '支給日から5日以内', title: '夏の賞与の賞与支払届', type: 'cond' },
  { month: 9, when: '9月分の給与', title: '算定基礎届による新しい社会保険料に切り替え', type: 'must', note: '9月分（10月納付）から' },
  { month: 10, when: '10月31日', title: '労働保険料の延納 第2期', type: 'cond' },
  { month: 10, when: '10月ごろ', title: '最低賃金の改定の確認', type: 'opt' },
  { month: 11, when: '11月中', title: '年末調整の準備（扶養控除等申告書・保険料控除申告書の回収）', type: 'must' },
  { month: 12, when: '12月10日', title: '住民税特別徴収の納入（納期の特例・6〜11月分）', type: 'cond', tag: 'nokiOn' },
  { month: 12, when: '12月の最後の給与', title: '年末調整', type: 'must', note: '過不足は12月か翌年1月の給与で精算' },
  { month: 12, when: '支給日から5日以内', title: '冬の賞与の賞与支払届', type: 'cond' },
];

// offset: 決算月 = 0、翌月 = 1 …、負は前月、12以上は +12 で翌年扱い
export const fiscal: FiscalItem[] = [
  { offset: -1, when: '期末の1〜2か月前', title: '翌期の予算・事業計画づくり', type: 'opt' },
  { offset: 0, when: '期末まで', title: '決算賞与を出すなら支給額を通知', type: 'cond', note: '期末後1か月以内に支払い' },
  { offset: 0, when: '期末日まで', title: '法人税・消費税の申告期限延長の申請・届出', type: 'cond', note: '初めて使う年だけ' },
  { offset: 0, when: '期末日', title: '棚卸・現金残高・預金残高の確認', type: 'must' },
  { offset: 1, when: '決算月の翌月〜翌々月', title: '決算整理・計算書類と申告書の作成', type: 'must' },
  { offset: 2, when: '下旬', title: '定時株主総会（決算承認・役員報酬の決定・役員選任）', type: 'must', note: '延長特例ありなら翌月' },
  { offset: 2, when: '月末', title: '法人税・地方法人税・法人住民税・事業税・消費税の確定申告と納付', type: 'must', note: '延長特例ありなら申告は翌月末（納付はこの月末）', tag: 'extend' },
  { offset: 2, when: '総会後すぐ', title: '決算公告', type: 'must', note: '株式会社のみ' },
  { offset: 2, when: '総会から2週間以内', title: '役員変更登記', type: 'cond', note: '任期満了・重任・退任があった年' },
  { offset: 3, when: '月末まで（期首から3か月以内）', title: '役員報酬の改定（定期同額給与）', type: 'cond' },
  { offset: 3, when: '総会決議から1か月以内', title: '事前確定届出給与の届出', type: 'cond', note: '期首から4か月以内の早い方' },
  { offset: 5, when: '月末', title: '消費税の中間申告・納付（年3回の1回目）', type: 'cond', note: '前期の消費税額400万円超' },
  { offset: 6, when: '', title: '上半期の試算・納税額の見込み', type: 'opt' },
  { offset: 8, when: '月末', title: '法人税・消費税の中間申告と納付', type: 'cond', note: '法人税は前期税額20万円超。消費税は前期48万円超で年1回、400万円超で年3回の2回目' },
  { offset: 11, when: '月末', title: '消費税の中間申告・納付（年3回の3回目）', type: 'cond' },
];

export const npo: NpoItem[] = [
  { offset: 2, when: '定款で決めた時期', title: '通常総会で事業報告・決算を承認', type: 'must' },
  { offset: 3, when: '期首から3か月以内', title: '事業報告書等を所轄庁へ提出', type: 'must', note: '事業報告書・活動計算書・貸借対照表・財産目録・年間役員名簿・社員10人以上の名簿。活動がない年も提出' },
  { offset: 3, when: '作成後すぐ', title: '貸借対照表の公告', type: 'must', note: '定款で決めた方法（官報・新聞・HP/NPOポータル・掲示）' },
  { event: true, when: '役員が変わったとき', title: '役員変更届を所轄庁へ', type: 'cond', note: '遅滞なく。重任も届出' },
  { event: true, when: '代表理事が変わったとき', title: '理事の変更登記', type: 'cond', note: '変更から2週間以内' },
  { event: true, when: '任期満了の前', title: '役員改選の準備', type: 'opt', note: '任期は2年以内で定款で定める' },
  { calendarMonth: 4, when: '例年春ごろ', title: '法人住民税均等割の減免申請', type: 'cond', note: '収益事業がない場合。期限は自治体で確認' },
];

export const npoNotes: string[] = [
  'NPO法人の資産の総額の変更登記は2018年10月1日から不要（組合等登記令の改正）',
  '法人税はNPOの場合、収益事業がある場合のみ',
];
