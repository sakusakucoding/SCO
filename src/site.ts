// サイト全体で使う会社情報。ここを直すとサイト全体に反映されます。
export const SITE = {
  name: '株式会社SCO',
  url: 'https://sakuma-cpaoffice.com',
  description:
    '神奈川県逗子市の株式会社SCO。会計コンサルティング、内部統制の構築、バックオフィスサポート、税務。考えや気づきをノートとして公開しています。',
  ceo: '佐久間 哲',
  location: '神奈川県逗子市',
  founded: '2019年11月',
  youtube: 'https://www.youtube.com/@saku-channel2019',
  services: [
    {
      name: '会計コンサルティング',
      body: '経理・決算の体制づくり、月次数字の見方、予算や資金繰りの整理など、会計の面から経営判断を支援します。',
    },
    {
      name: '内部統制の構築',
      body: '業務の流れの可視化、承認やチェックの仕組み、規程やマニュアルの整備など、ミスや不正を防ぎつつ、無理なく続けられるルールづくりを支援します。',
    },
    {
      name: 'バックオフィスサポート',
      body: '経理を中心に、請求・支払・書類管理など日々の事務作業の整理や効率化をお手伝いします。',
    },
    {
      name: '税務',
      body: '税務に関するご相談や、申告に向けた資料の準備・整理を支援します。',
    },
  ],
  // ノートの発信者の既定値（記事ごとに frontmatter の author で上書き可）
  defaultAuthor: '佐久間 哲',
} as const;

export const BUSINESS_NAMES = SITE.services.map((s) => s.name);

export const NAV = [
  { href: '/about', label: '会社概要' },
  { href: '/services', label: '事業内容' },
  { href: '/akiya', label: '空き家再生' },
  { href: '/schedule', label: '年間スケジュール' },
  { href: '/notes', label: 'ノート' },
  { href: '/contact', label: 'お問い合わせ' },
] as const;

export function formatDate(d: Date): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Tokyo',
  }).format(d);
}
