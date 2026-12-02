// サイト全体で使う会社情報。ここを直すとサイト全体に反映されます。
export const SITE = {
  name: '株式会社SCO',
  url: 'https://sakuma-cpaoffice.com',
  description:
    '神奈川県逗子市の株式会社SCO。会計コンサルティングと税務。考えや気づきをノートとして公開しています。',
  ceo: '佐久間 哲',
  location: '神奈川県逗子市',
  founded: '2019年11月',
  businesses: ['会計コンサルティング', '税務'],
  // ノートの発信者の既定値（記事ごとに frontmatter の author で上書き可）
  defaultAuthor: '株式会社SCO',
} as const;

export const NAV = [
  { href: '/about', label: '会社概要' },
  { href: '/services', label: '事業内容' },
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
