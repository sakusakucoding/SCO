// 年間スケジュール（/schedule）の元データ。1項目1行で、型は要件定義書「4. データモデル」に合わせています。
// 毎年1月ごろ、各項目の公式ページで期限・要件を点検し、checkedAt を更新してください。祝日は holidays.json も更新します。
export type Kubun = '必須' | '該当時' | '任意';
export type Taisho = '全社' | '従業員あり' | '社保加入' | '株式会社' | 'NPO法人' | '該当時' | '個人事業主';
// 全社＝給与を払う会社すべて（役員のみも含む）、従業員あり＝労働保険加入、社保加入＝役員のみでも対象
export type DueRule =
  | { kind: 'monthly'; day: number | '末' }
  | { kind: 'fixed'; month: number; day: number | '末' }
  | { kind: 'fixedRange'; from: [number, number]; to: [number, number] }
  | { kind: 'relative'; offsetMonths: number; day: number | '末' } // 決算月M＋n
  // 日付を出さないもの。month（暦月）か offsetMonths（決算月M＋n）で置く月を決める。どちらもなければ「そのつど」の枠
  | { kind: 'event'; text: string; month?: number; offsetMonths?: number };
// kokuzei: 土日祝＋12/29〜1/3 を翌日へ（国税通則法10条2項・同施行令2条）
// next_business_day: 土日祝を翌日へ（地方税・社保・労働保険。制度ごとに確認）
export type Shift = 'next_business_day_kokuzei' | 'next_business_day' | 'none';
export type Toggle = 'tokurei' | 'enchou' | 'npo' | 'yakuin_only' | 'kazei' | 'chukan1' | 'chukan3' | 'shokyaku' | 'car';
export type Tab = 'normal' | 'kojin' | 'company';
export interface ScheduleItem {
  id: string;
  name: string;
  kubun: Kubun;
  taisho: Taisho;
  condition?: string;
  due: DueRule;
  shift: Shift;
  junbi: string;
  dashisaki: string;
  links: { label: string; url: string }[];
  showWhen?: Toggle[];
  hideWhen?: Toggle[];
  checkedAt: string; // 点検した日（YYYY-MM-DD）。空文字は未確認
  tabs: Tab[]; // 表示するタブ（要件定義書の追加項目）
  note?: string;
}

const KOK = 'next_business_day_kokuzei';
const NXT = 'next_business_day';
const NONE = 'none';
const C0: Tab[] = ['company'];
const CN: Tab[] = ['company', 'normal'];
const CKN: Tab[] = ['company', 'kojin', 'normal'];
const CK: Tab[] = ['company', 'kojin'];
const KN: Tab[] = ['kojin', 'normal'];
const K0: Tab[] = ['kojin'];
const D = '2026-12-22';

const L = {
  kigen: { label: '国税庁 主な国税の納期限', url: 'https://www.nta.go.jp/taxes/nozei/nofu/24200042/noufu_kigen.htm' },
  hojin: { label: '法人税の申告', url: 'https://www.nta.go.jp/taxes/tetsuzuki/shinsei/annai/hojin/shinkoku/01.htm' },
  n6609: { label: '国税庁 No.6609', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shohi/6609.htm' },
  n2505: { label: '国税庁 No.2505', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2505.htm' },
  n5211: { label: '国税庁 No.5211', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/hojin/5211.htm' },
  hotei: { label: '法定調書', url: 'https://www.nta.go.jp/taxes/tetsuzuki/shinsei/annai/hotei/01.htm' },
  eltax: { label: 'eLTAX', url: 'https://www.eltax.lta.go.jp/eltax/gaiyou/tetuduki/' },
  shokyaku: { label: '償却資産の電子申告', url: 'https://www.eltax.lta.go.jp/denshishinkoku/case05/' },
  santei: { label: '算定基礎届（日本年金機構）', url: 'https://www.nenkin.go.jp/tokusetsu/santei.html' },
  shoyo: { label: '賞与支払届（日本年金機構）', url: 'https://www.nenkin.go.jp/service/kounen/hokenryo/hoshu/20141203.html' },
  koshin: { label: '労働保険の年度更新（厚生労働省）', url: 'https://www.mhlw.go.jp/bunya/roudoukijun/roudouhoken01/kousin.html' },
};

export const items: ScheduleItem[] = [
  // ───── 毎月 ─────
  { id: 'gensen-monthly', name: '源泉所得税の納付（前月支払分）', kubun: '必須', taisho: '全社', due: { kind: 'monthly', day: 10 }, shift: KOK,
    junbi: '給与・報酬の支払額と源泉税額、所得税徴収高計算書', dashisaki: 'e-Tax（ダイレクト納付等）か金融機関・税務署', links: [L.kigen, L.n2505],
    hideWhen: ['tokurei'], checkedAt: D, tabs: CKN },
  { id: 'juminzei-monthly', name: '住民税（特別徴収）の納入（前月天引き分）', kubun: '必須', taisho: '全社', due: { kind: 'monthly', day: 10 }, shift: NXT,
    junbi: '市区町村ごとの納入書', dashisaki: 'eLTAXの共通納税か金融機関', links: [L.eltax],
    hideWhen: ['tokurei'], checkedAt: D, tabs: CK },
  { id: 'shaho-monthly', name: '社会保険料の納付（前月分）', kubun: '必須', taisho: '社保加入', due: { kind: 'monthly', day: '末' }, shift: NXT,
    junbi: '納入告知書', dashisaki: '口座振替が一般的', links: [], checkedAt: D, tabs: CKN },
  { id: 'shoyo-todoke', name: '賞与支払届', kubun: '該当時', taisho: '社保加入', due: { kind: 'event', text: '支給日から5日以内' }, shift: NONE,
    junbi: '賞与の額（役員賞与も）', dashisaki: '年金事務所へ。電子申請（e-Gov）か郵送', links: [L.shoyo], checkedAt: D, tabs: CK },
  { id: 'shikaku', name: '社会保険の資格取得届・喪失届', kubun: '該当時', taisho: '社保加入', due: { kind: 'event', text: '事実発生から5日以内' }, shift: NONE,
    junbi: 'マイナンバーか基礎年金番号、報酬月額', dashisaki: '年金事務所へ。電子申請か郵送', links: [], note: '雇用保険の手続きは、ハローワークへ（別手続き）。', checkedAt: D, tabs: CK },
  { id: 'getsugaku', name: '月額変更届', kubun: '該当時', taisho: '社保加入', due: { kind: 'event', text: '変動月から4か月目' }, shift: NONE,
    junbi: '変動後3か月の報酬', dashisaki: '年金事務所へ。電子申請か郵送', links: [], note: '固定給が変わり、3か月平均で2等級以上ずれたとき。', checkedAt: D, tabs: CK },
  // 既存データにだけある項目（詳細欄は未入力）
  { id: 'kintai', name: '勤怠締め・給与計算・振込', kubun: '必須', taisho: '全社', due: { kind: 'event', text: '給与日の前' }, shift: NONE, junbi: '', dashisaki: '', links: [], checkedAt: D, tabs: CK },
  { id: 'getsuji', name: '月次締め（記帳・通帳照合・請求書発行・経費精算）', kubun: '任意', taisho: '全社', due: { kind: 'event', text: '月初〜10日ごろ' }, shift: NONE, junbi: '', dashisaki: '', links: [], checkedAt: D, tabs: C0 },
  { id: 'yojitsu', name: '予算と実績の比較', kubun: '任意', taisho: '全社', due: { kind: 'event', text: '月次締めの後' }, shift: NONE, junbi: '', dashisaki: '', links: [], checkedAt: D, tabs: C0 },

  // ───── 毎年同じ時期 ─────
  { id: 'gensen-tokurei-2', name: '源泉所得税の納付（特例・7〜12月分）', kubun: '該当時', taisho: '全社', due: { kind: 'fixed', month: 1, day: 20 }, shift: KOK,
    junbi: '7〜12月の源泉税額（年調の過不足反映後）', dashisaki: 'e-Tax か金融機関', links: [L.n2505], showWhen: ['tokurei'], checkedAt: D, tabs: CK },
  { id: 'hotei-chosho', name: '法定調書合計表・源泉徴収票・報酬の支払調書', kubun: '必須', taisho: '全社', due: { kind: 'fixed', month: 1, day: 31 }, shift: KOK,
    junbi: '年調後の源泉徴収票、報酬・料金の支払実績', dashisaki: '税務署へ。e-Tax か書面（枚数が多いと電子提出が義務）', links: [L.hotei], checkedAt: D, tabs: CKN },
  { id: 'kyuyo-hokokusho', name: '給与支払報告書', kubun: '必須', taisho: '全社', due: { kind: 'fixed', month: 1, day: 31 }, shift: NXT,
    junbi: '源泉徴収票と同じ内容、総括表', dashisaki: '1/1時点の住所地の市区町村へ。eLTAXなら源泉徴収票と一緒に出せる', links: [L.eltax], checkedAt: D, tabs: CKN },
  { id: 'shokyaku', name: '償却資産申告', kubun: '該当時', taisho: '該当時', condition: '事業用の償却資産あり', due: { kind: 'fixed', month: 1, day: 31 }, shift: NXT,
    junbi: '固定資産台帳（1/1時点）', dashisaki: '資産のある市区町村へ。eLTAXか郵送', links: [L.shokyaku], showWhen: ['shokyaku'], checkedAt: D, tabs: CKN },
  { id: 'roho-ennou-3', name: '労働保険料の延納 第3期', kubun: '該当時', taisho: '従業員あり', due: { kind: 'fixed', month: 1, day: 31 }, shift: NXT,
    junbi: '年度更新時の納付書', dashisaki: '金融機関か電子納付', links: [L.koshin], hideWhen: ['yakuin_only'], note: '延納している場合。', checkedAt: D, tabs: CK },
  { id: 'kenpo-ryoritsu', name: '健康保険・介護保険の料率改定の確認', kubun: '任意', taisho: '社保加入', due: { kind: 'event', text: '3月中', month: 3 }, shift: NONE,
    junbi: '協会けんぽ等の新料率', dashisaki: '給与ソフトに反映', links: [], note: '協会けんぽは例年3月分（4月納付）から。', checkedAt: D, tabs: CKN },
  { id: 'koyo-ryoritsu', name: '雇用保険料率の改定の確認', kubun: '任意', taisho: '従業員あり', due: { kind: 'event', text: '4月', month: 4 }, shift: NONE,
    junbi: '新料率', dashisaki: '給与ソフトに反映', links: [], hideWhen: ['yakuin_only'], checkedAt: D, tabs: CKN },
  { id: 'juminzei-tsuchi', name: '住民税の特別徴収税額決定通知書が届く', kubun: '必須', taisho: '全社', due: { kind: 'fixed', month: 5, day: 31 }, shift: NONE,
    junbi: '届いた通知書（従業員用は本人へ）', dashisaki: '受け取って給与ソフトに反映', links: [], note: '5月31日までに届く。6月給与から新税額。', checkedAt: D, tabs: CKN },
  { id: 'jidosha-zei', name: '自動車税（種別割）・軽自動車税の納付', kubun: '該当時', taisho: '該当時', condition: '社用車あり', due: { kind: 'event', text: '5/31が多い', month: 5 }, shift: NONE,
    junbi: '納税通知書', dashisaki: '金融機関・スマホ決済など。期限は自治体で確認', links: [], showWhen: ['car'], checkedAt: D, tabs: CKN },
  { id: 'juminzei-kirikae', name: '住民税を新しい税額に切り替え', kubun: '必須', taisho: '全社', due: { kind: 'event', text: '6月の給与', month: 6 }, shift: NONE,
    junbi: '決定通知書', dashisaki: '給与計算で反映', links: [], checkedAt: D, tabs: CKN },
  { id: 'juminzei-tokurei-1', name: '住民税の納入（特例・12〜5月分）', kubun: '該当時', taisho: '全社', due: { kind: 'fixed', month: 6, day: 10 }, shift: NXT,
    junbi: '納入書', dashisaki: 'eLTAXの共通納税か金融機関', links: [L.eltax], showWhen: ['tokurei'], checkedAt: D, tabs: CK },
  { id: 'roho-koshin', name: '労働保険の年度更新（申告・納付）／延納 第1期', kubun: '必須', taisho: '従業員あり', due: { kind: 'fixedRange', from: [6, 1], to: [7, 10] }, shift: NXT,
    junbi: '労働局から届く申告書、前年4月〜3月の賃金総額', dashisaki: '労基署・労働局・金融機関へ。電子申請（e-Gov）も可', links: [L.koshin], hideWhen: ['yakuin_only'], checkedAt: D, tabs: CKN },
  { id: 'santei', name: '算定基礎届', kubun: '必須', taisho: '社保加入', due: { kind: 'fixedRange', from: [7, 1], to: [7, 10] }, shift: NXT,
    junbi: '4〜6月に払った報酬', dashisaki: '年金事務所へ。電子申請か郵送', links: [L.santei], note: '9月分から標準報酬が改定される。', checkedAt: D, tabs: CKN },
  { id: 'gensen-tokurei-1', name: '源泉所得税の納付（特例・1〜6月分）', kubun: '該当時', taisho: '全社', due: { kind: 'fixed', month: 7, day: 10 }, shift: KOK,
    junbi: '1〜6月の源泉税額', dashisaki: 'e-Tax か金融機関', links: [L.n2505], showWhen: ['tokurei'], checkedAt: D, tabs: CK },
  { id: 'shaho-kirikae', name: '算定基礎届による新しい社会保険料に切り替え', kubun: '必須', taisho: '社保加入', due: { kind: 'event', text: '9月分の給与', month: 9 }, shift: NONE,
    junbi: '年金事務所からの決定通知書', dashisaki: '給与計算で反映', links: [], note: '9月分（10月納付）から。', checkedAt: D, tabs: CK },
  { id: 'roho-ennou-2', name: '労働保険料の延納 第2期', kubun: '該当時', taisho: '従業員あり', due: { kind: 'fixed', month: 10, day: 31 }, shift: NXT,
    junbi: '納付書', dashisaki: '金融機関か電子納付', links: [L.koshin], hideWhen: ['yakuin_only'], checkedAt: D, tabs: CK },
  { id: 'saichin', name: '最低賃金の改定の確認', kubun: '任意', taisho: '従業員あり', due: { kind: 'event', text: '10月ごろ', month: 10 }, shift: NONE,
    junbi: '都道府県の新しい最低賃金', dashisaki: '社内で確認', links: [], hideWhen: ['yakuin_only'], checkedAt: D, tabs: CKN },
  { id: 'nenmatsu-junbi', name: '年末調整の準備（各申告書の回収）', kubun: '必須', taisho: '全社', due: { kind: 'event', text: '11月中', month: 11 }, shift: NONE,
    junbi: '扶養控除等（翌年分も）・保険料控除・基礎控除等の申告書', dashisaki: '本人から回収', links: [], checkedAt: D, tabs: CKN },
  { id: 'nenmatsu', name: '年末調整', kubun: '必須', taisho: '全社', due: { kind: 'event', text: '12月の最後の給与', month: 12 }, shift: NONE,
    junbi: '回収した申告書、1年分の給与と源泉税', dashisaki: '給与計算で精算（12月か翌1月の給与で）', links: [], checkedAt: D, tabs: CKN },
  { id: 'juminzei-tokurei-2', name: '住民税の納入（特例・6〜11月分）', kubun: '該当時', taisho: '全社', due: { kind: 'fixed', month: 12, day: 10 }, shift: NXT,
    junbi: '納入書', dashisaki: 'eLTAXの共通納税か金融機関', links: [L.eltax], showWhen: ['tokurei'], checkedAt: D, tabs: CK },

  // ───── 決算月で動くもの（M＝決算月） ─────
  { id: 'yosan', name: '翌期の予算・事業計画', kubun: '任意', taisho: '全社', due: { kind: 'event', text: 'M−1〜M（期末の1〜2か月前）', offsetMonths: -1 }, shift: NONE,
    junbi: '今期の見込み', dashisaki: '社内', links: [], checkedAt: D, tabs: C0 },
  { id: 'kessan-shoyo', name: '決算賞与の支給額を通知（M+1末までに支払）', kubun: '該当時', taisho: '全社', due: { kind: 'relative', offsetMonths: 0, day: '末' }, shift: NONE,
    junbi: '対象者と金額', dashisaki: '社内（通知の記録を残す）', links: [], checkedAt: D, tabs: C0 },
  { id: 'enchou-shinsei', name: '申告期限の延長特例の申請・届出（初めて使う年だけ）', kubun: '該当時', taisho: '全社', due: { kind: 'relative', offsetMonths: 0, day: '末' }, shift: KOK,
    junbi: '定款（総会が2か月以内に開けない定め）', dashisaki: '税務署へ。e-Tax か書面', links: [L.n5211],
    note: '消費税の延長と、法人住民税・事業税の延長は、別の届出が必要です。期限は各公式ページで確認してください。', checkedAt: D, tabs: C0 },
  { id: 'kimatsu', name: '期末日：棚卸・現金・預金残高の確認', kubun: '必須', taisho: '全社', due: { kind: 'relative', offsetMonths: 0, day: '末' }, shift: NONE,
    junbi: '在庫、通帳、残高証明', dashisaki: '社内', links: [], checkedAt: D, tabs: C0 },
  { id: 'kessan-seiri', name: '決算整理・計算書類と申告書の作成', kubun: '必須', taisho: '全社', due: { kind: 'event', text: 'M+1〜M+2', offsetMonths: 1 }, shift: NONE,
    junbi: '1年分の帳簿、証憑', dashisaki: '社内・会計事務所', links: [], checkedAt: D, tabs: C0 },
  { id: 'sokai', name: '定時株主総会', kubun: '必須', taisho: '株式会社', due: { kind: 'event', text: 'M+2〜M+3（延長ありはM+3）', offsetMonths: 2 }, shift: NONE,
    junbi: '計算書類、議事録', dashisaki: '社内（議事録を保存）', links: [], checkedAt: D, tabs: C0 },
  { id: 'shinkoku', name: '法人税・地方法人税・法人住民税・事業税・消費税の確定申告と納付', kubun: '必須', taisho: '全社', due: { kind: 'relative', offsetMonths: 2, day: '末' }, shift: KOK,
    junbi: '決算書、申告書、勘定科目内訳明細書、法人事業概況説明書', dashisaki: '国税は税務署へe-Tax、地方税は都道府県・市町村へeLTAX。納付は電子納付か金融機関', links: [L.hojin, L.n5211, L.eltax],
    hideWhen: ['enchou'], checkedAt: D, tabs: C0 },
  { id: 'shinkoku-enchou', name: '上の申告（延長特例あり）', kubun: '該当時', taisho: '全社', due: { kind: 'relative', offsetMonths: 3, day: '末' }, shift: KOK,
    junbi: '同上', dashisaki: '同上。納付はM+2末までに見込みで済ませるのが一般的（遅れると利子税）', links: [L.hojin, L.n5211],
    showWhen: ['enchou'], note: '消費税と地方税は、別の届出をしていなければ延長されません。', checkedAt: D, tabs: C0 },
  { id: 'kessan-koukoku', name: '決算公告', kubun: '必須', taisho: '株式会社', due: { kind: 'event', text: '総会後すぐ', offsetMonths: 2 }, shift: NONE,
    junbi: '貸借対照表（要旨）', dashisaki: '定款で決めた方法（官報・電子公告など）', links: [], checkedAt: D, tabs: C0 },
  { id: 'yakuin-touki', name: '役員変更登記', kubun: '該当時', taisho: '株式会社', condition: '任期満了・重任・退任', due: { kind: 'event', text: '総会から2週間以内', offsetMonths: 2 }, shift: NONE,
    junbi: '総会議事録、就任承諾書', dashisaki: '法務局へ。オンライン申請か書面', links: [], checkedAt: D, tabs: C0 },
  { id: 'yakuin-hoshu', name: '役員報酬の改定（定期同額給与）', kubun: '該当時', taisho: '全社', due: { kind: 'relative', offsetMonths: 3, day: '末' }, shift: NONE,
    junbi: '総会か取締役会の決議', dashisaki: '社内（議事録）', links: [], note: '期首から3か月以内。', checkedAt: D, tabs: C0 },
  { id: 'jizen-kakutei', name: '事前確定届出給与の届出', kubun: '該当時', taisho: '全社', due: { kind: 'relative', offsetMonths: 4, day: '末' }, shift: KOK,
    junbi: '支給日と金額を決めた議事録', dashisaki: '税務署へ。e-Tax か書面', links: [], note: '総会決議から1か月か、M+4末の早い方。', checkedAt: D, tabs: C0 },
  { id: 'shohi-chukan3-1', name: '消費税の中間申告・納付（年3回の1回目）', kubun: '該当時', taisho: '全社', condition: '前期の消費税額400万円超', due: { kind: 'relative', offsetMonths: 5, day: '末' }, shift: KOK,
    junbi: '税務署から届く中間申告書', dashisaki: 'e-Tax か書面、納付は電子納付か金融機関', links: [L.n6609], showWhen: ['chukan3'], checkedAt: D, tabs: C0 },
  { id: 'chukan', name: '法人税・消費税の中間申告と納付', kubun: '該当時', taisho: '全社', condition: '法人税は前期税額20万円超、消費税は48万円超', due: { kind: 'relative', offsetMonths: 8, day: '末' }, shift: KOK,
    junbi: '前期の税額（予定申告）か仮決算', dashisaki: '同上。地方税もeLTAX', links: [L.n6609, L.hojin, L.eltax], note: '消費税は、前期48万円超で年1回、400万円超で年3回の2回目。', checkedAt: D, tabs: C0 },
  { id: 'shohi-chukan3-3', name: '消費税の中間申告・納付（年3回の3回目）', kubun: '該当時', taisho: '全社', condition: '前期の消費税額400万円超', due: { kind: 'relative', offsetMonths: 11, day: '末' }, shift: KOK,
    junbi: '中間申告書', dashisaki: '同上', links: [L.n6609], showWhen: ['chukan3'], checkedAt: D, tabs: C0 },
  { id: 'jouki-shisan', name: '上半期の試算・納税額の見込み', kubun: '任意', taisho: '全社', due: { kind: 'event', text: '期首から6か月目', offsetMonths: 6 }, shift: NONE, junbi: '', dashisaki: '', links: [], checkedAt: D, tabs: C0 },

  // ───── NPO法人（既存データ） ─────
  { id: 'npo-sokai', name: '通常総会で事業報告・決算を承認', kubun: '必須', taisho: 'NPO法人', due: { kind: 'event', text: '定款で決めた時期', offsetMonths: 2 }, shift: NONE, junbi: '', dashisaki: '', links: [], showWhen: ['npo'], checkedAt: D, tabs: C0 },
  { id: 'npo-hokoku', name: '事業報告書等の提出', kubun: '必須', taisho: 'NPO法人', due: { kind: 'relative', offsetMonths: 3, day: '末' }, shift: NXT,
    junbi: '事業報告書、活動計算書、貸借対照表、財産目録、役員名簿', dashisaki: '所轄庁へ', links: [], showWhen: ['npo'],
    note: '期首から3か月以内。年間役員名簿・社員10人以上の名簿も。活動がない年も提出。', checkedAt: D, tabs: C0 },
  { id: 'npo-koukoku', name: '貸借対照表の公告', kubun: '必須', taisho: 'NPO法人', due: { kind: 'event', text: '作成後すぐ', offsetMonths: 3 }, shift: NONE,
    junbi: '', dashisaki: '定款で決めた方法（官報・新聞・HP/NPOポータル・掲示）', links: [], showWhen: ['npo'], checkedAt: D, tabs: C0 },
  { id: 'npo-yakuin-henko', name: '役員変更届を所轄庁へ', kubun: '該当時', taisho: 'NPO法人', due: { kind: 'event', text: '役員が変わったとき（遅滞なく）' }, shift: NONE,
    junbi: '', dashisaki: '所轄庁へ', links: [], showWhen: ['npo'], note: '重任も届出が必要。', checkedAt: D, tabs: C0 },
  { id: 'npo-touki', name: '理事の変更登記', kubun: '該当時', taisho: 'NPO法人', due: { kind: 'event', text: '代表理事が変わったとき（2週間以内）' }, shift: NONE,
    junbi: '', dashisaki: '法務局へ', links: [], showWhen: ['npo'], checkedAt: D, tabs: C0 },
  { id: 'npo-kaisen', name: '役員改選の準備', kubun: '任意', taisho: 'NPO法人', due: { kind: 'event', text: '任期満了の前' }, shift: NONE,
    junbi: '', dashisaki: '', links: [], showWhen: ['npo'], note: '任期は2年以内で定款で定める。', checkedAt: D, tabs: C0 },
  { id: 'npo-kintowari', name: '法人住民税均等割の減免申請', kubun: '該当時', taisho: 'NPO法人', condition: '収益事業がない場合', due: { kind: 'event', text: '例年春ごろ', month: 4 }, shift: NONE,
    junbi: '', dashisaki: '自治体へ。期限は自治体で確認', links: [], showWhen: ['npo'], checkedAt: D, tabs: C0 },

  // ───── 個人事業主（国税庁・自治体の公式ページで2026-12-22に確認） ─────
  { id: 'kojin-kakutei', name: '所得税の確定申告・納付', kubun: '必須', taisho: '個人事業主', due: { kind: 'fixed', month: 3, day: 15 }, shift: KOK,
    junbi: '', dashisaki: '税務署へ。e-Tax（青色65万円控除は電子申告など）', links: [L.kigen], checkedAt: D, tabs: KN },
  { id: 'kojin-shohi', name: '消費税の確定申告・納付', kubun: '該当時', taisho: '個人事業主', due: { kind: 'fixed', month: 3, day: 31 }, shift: KOK,
    junbi: '', dashisaki: '税務署へ。e-Tax', links: [L.kigen], showWhen: ['kazei'], checkedAt: D, tabs: KN },
  { id: 'kojin-furikae', name: '振替納税の引落し（所得税・消費税）', kubun: '該当時', taisho: '個人事業主', due: { kind: 'event', text: '4月中旬〜下旬（日付は毎年、国税庁が公表）', month: 4 }, shift: NONE,
    junbi: '', dashisaki: '口座振替', links: [L.kigen], checkedAt: D, tabs: KN },
  { id: 'kojin-yotei-1', name: '予定納税 第1期', kubun: '該当時', taisho: '個人事業主', condition: '前年の納税額が15万円以上', due: { kind: 'fixed', month: 7, day: 31 }, shift: KOK,
    junbi: '', dashisaki: '金融機関・e-Tax', links: [L.kigen], checkedAt: D, tabs: KN },
  { id: 'kojin-yotei-2', name: '予定納税 第2期', kubun: '該当時', taisho: '個人事業主', condition: '前年の納税額が15万円以上', due: { kind: 'fixed', month: 11, day: 30 }, shift: KOK,
    junbi: '', dashisaki: '同上', links: [L.kigen], checkedAt: D, tabs: KN },
  { id: 'kojin-juminzei', name: '住民税（普通徴収）の納付', kubun: '必須', taisho: '個人事業主', due: { kind: 'event', text: '6・8・10月と翌年1月（市区町村で異なる）', month: 6 }, shift: NONE,
    junbi: '', dashisaki: '市区町村の納付書', links: [], checkedAt: D, tabs: KN },
  { id: 'kojin-jigyozei', name: '個人事業税の納付', kubun: '該当時', taisho: '個人事業主', due: { kind: 'event', text: '8月・11月（都道府県で異なる）', month: 8 }, shift: NONE,
    junbi: '', dashisaki: '都道府県の納税通知書', links: [], checkedAt: D, tabs: KN },
  { id: 'kojin-aoiro', name: '青色申告承認申請（新しく始めた年など）', kubun: '該当時', taisho: '個人事業主', due: { kind: 'event', text: '開業から2か月以内か、その年の3/15' }, shift: NONE,
    junbi: '', dashisaki: '税務署へ。e-Tax', links: [L.kigen], checkedAt: D, tabs: KN },
];

export const npoNotes: string[] = [
  'NPO法人の資産の総額の変更登記は2018年10月1日から不要（組合等登記令の改正）',
  '法人税はNPOの場合、収益事業がある場合のみ',
];
