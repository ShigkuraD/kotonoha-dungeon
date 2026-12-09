import { TOPICS } from '../data/topics';
import type { Topic, TopicLevel } from '../data/types';

/** お題をランダムに選ぶ。最近出たお題はしばらく出さない */
export class TopicPicker {
  private recent: string[] = [];

  constructor(private readonly rng: () => number = Math.random) {}

  pick(levels: TopicLevel[]): Topic {
    const pool = levels.flatMap((l) => TOPICS[l]);
    if (pool.length === 0) throw new Error('お題がありません');
    const fresh = pool.filter((t) => !this.recent.includes(t.yomi));
    const list = fresh.length > 0 ? fresh : pool;
    const topic = list[Math.floor(this.rng() * list.length)];
    this.recent.push(topic.yomi);
    const keep = Math.min(12, Math.floor(pool.length / 2));
    while (this.recent.length > keep) this.recent.shift();
    return topic;
  }
}
