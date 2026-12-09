import { describe, expect, it } from 'vitest';
import { applyGameOver, newPlayer, playerStats } from './player';
import { buyEquipment, buyItem, equip, innPrice, maxBuyable, stayAtInn, useItemOutside } from './town';
import { ARMORS, getEquipment, WEAPONS } from '../data/equipment';
import { getItem, MAX_ITEM_COUNT } from '../data/items';

describe('武器屋・防具屋', () => {
  it('買うとゴールドが減り、すぐ装備されて攻撃力が上がる', () => {
    const p = newPlayer();
    p.gold = 1000;
    const before = playerStats(p).atk;
    expect(buyEquipment(p, 'bronze_dagger')).toBe('ok');
    expect(p.gold).toBe(1000 - getEquipment('bronze_dagger').price);
    expect(p.weaponId).toBe('bronze_dagger');
    expect(playerStats(p).atk).toBe(before - getEquipment('stick').atk + getEquipment('bronze_dagger').atk);
  });

  it('防具を買うと防御力が上がる', () => {
    const p = newPlayer();
    p.gold = 1000;
    const before = playerStats(p).def;
    buyEquipment(p, 'leather_vest');
    expect(playerStats(p).def).toBeGreaterThan(before);
  });

  it('ゴールドが足りないと買えない', () => {
    const p = newPlayer();
    p.gold = 10;
    expect(buyEquipment(p, 'stardust_sword')).toBe('notEnoughGold');
    expect(p.gold).toBe(10);
    expect(p.weaponId).toBe('stick');
  });

  it('持っている装備は無料で装備しなおせる', () => {
    const p = newPlayer();
    p.gold = 1000;
    buyEquipment(p, 'bronze_dagger');
    const gold = p.gold;
    expect(buyEquipment(p, 'stick')).toBe('equipped');
    expect(p.weaponId).toBe('stick');
    expect(p.gold).toBe(gold);
  });

  it('持っていない装備は装備できない', () => {
    expect(() => equip(newPlayer(), 'stardust_sword')).toThrow();
  });

  it('値段が高い装備ほど強い', () => {
    for (const list of [WEAPONS, ARMORS]) {
      for (let i = 1; i < list.length; i++) {
        expect(list[i].price).toBeGreaterThan(list[i - 1].price);
        expect(list[i].atk + list[i].def).toBeGreaterThan(list[i - 1].atk + list[i - 1].def);
      }
    }
  });
});

describe('道具屋', () => {
  it('道具を買うと持ち物に入る', () => {
    const p = newPlayer();
    p.gold = 100;
    expect(buyItem(p, 'magic_water')).toBe('ok');
    expect(p.items.magic_water).toBe(1);
    expect(p.gold).toBe(100 - getItem('magic_water').price);
  });

  it('ゴールドが足りないと買えない', () => {
    const p = newPlayer();
    p.gold = 0;
    expect(buyItem(p, 'herb')).toBe('notEnoughGold');
  });

  it('まとめて買える。足りないときや持ちきれないときは 1 こも買わない', () => {
    const p = newPlayer();
    p.gold = 35;
    p.items = { herb: 3 };
    const price = getItem('herb').price;
    expect(maxBuyable(p, 'herb')).toBe(Math.floor(35 / price));
    expect(buyItem(p, 'herb', 4)).toBe('notEnoughGold');
    expect(p.items.herb).toBe(3);
    expect(buyItem(p, 'herb', 3)).toBe('ok');
    expect(p.items.herb).toBe(6);
    expect(p.gold).toBe(35 - price * 3);

    p.gold = 10000;
    p.items.herb = MAX_ITEM_COUNT - 2;
    expect(maxBuyable(p, 'herb')).toBe(2);
    expect(buyItem(p, 'herb', 3)).toBe('full');
    expect(p.items.herb).toBe(MAX_ITEM_COUNT - 2);
    expect(buyItem(p, 'herb', 2)).toBe('ok');
    expect(maxBuyable(p, 'herb')).toBe(0);
  });

  it('バトルの外で回復アイテムを使える（満タンのときは使わない）', () => {
    const p = newPlayer();
    expect(useItemOutside(p, 'herb')).toBeNull();
    p.hp = 1;
    expect(useItemOutside(p, 'herb')).toEqual({ hp: 39, mp: 0 });
    expect(p.items.herb).toBe(2);
    expect(useItemOutside(p, 'blast_seed')).toBeNull();
  });
});

describe('宿屋', () => {
  it('お金を払ってHP/MPを全回復', () => {
    const p = newPlayer();
    p.hp = 1;
    p.mp = 0;
    p.gold = 100;
    expect(stayAtInn(p)).toBe('ok');
    expect(p.hp).toBe(playerStats(p).maxHp);
    expect(p.mp).toBe(playerStats(p).maxMp);
    expect(p.gold).toBe(100 - innPrice(p));
  });

  it('元気なときやお金が足りないときは泊まらない', () => {
    const p = newPlayer();
    expect(stayAtInn(p)).toBe('alreadyFull');
    p.hp = 1;
    p.gold = 0;
    expect(stayAtInn(p)).toBe('notEnoughGold');
  });
});

describe('ゲームオーバー', () => {
  it('所持金が半分になり、HP/MPは回復する', () => {
    const p = newPlayer();
    p.gold = 101;
    p.hp = 0;
    applyGameOver(p);
    expect(p.gold).toBe(50);
    expect(p.hp).toBe(playerStats(p).maxHp);
  });
});
