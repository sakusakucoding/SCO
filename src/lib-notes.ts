import { getCollection } from 'astro:content';

/** 公開済みノートを新しい順に返す（draft: true は除外） */
export async function getPublishedNotes() {
  const notes = await getCollection('notes', ({ data }) => !data.draft);
  return notes.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
