import rss from '@astrojs/rss';
import { getPublishedNotes } from '../lib-notes';
import { SITE } from '../site';

export async function GET(context) {
  const notes = await getPublishedNotes();
  return rss({
    title: `${SITE.name} ノート`,
    description: '考えや気づきをメモのように書きためています。',
    site: context.site,
    items: notes.map((n) => ({
      title: n.data.title,
      pubDate: n.data.date,
      description: n.data.description,
      link: `/notes/${n.id}`,
    })),
    customData: '<language>ja</language>',
  });
}
