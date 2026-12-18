// 阿萨拉暖冬节 & 巅峰赛：纵横王权 & 仓库多选出售 —— 专项测试
import { describe, it, expect, beforeAll } from 'vitest'

// Node 测试环境没有 localStorage：补一个内存实现（stash 持久化用）
beforeAll(() => {
  const store = new Map<string, string>()
  ;(globalThis as unknown as { localStorage: object }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)) },
    removeItem: (k: string) => { store.delete(k) },
    clear: () => store.clear(),
  }
})
import { ITEMS } from './data'
import { WINTER_OFFER, WINTER_TRADES, APPLE_IDS, countApple, isApple, WINTER_SHOP } from './winter'
import { pinnacleOpen, pinnacleSeasonActive, pinnacleRank, nextPinnacleRank, PINNACLE_RANKS, PINNACLE_REWARDS, PINNACLE_START, PINNACLE_END } from './pinnacle'
import { makeGrid, autoPlace, findPlaced } from './inventory'
import { makeItem } from './data'
import { sellManyFromStash } from './stash'
import { itemValue } from './types'

describe('阿萨拉暖冬节', () => {
  it('五档平安果与联动手办均已在物品表注册且有官方分组外的合法定义', () => {
    for (const id of [...APPLE_IDS, 'v_soul_sword']) {
      const def = ITEMS[id]
      expect(def, id).toBeTruthy()
      expect(def.kind).toBe('valuable')
      expect(def.baseValue).toBeGreaterThan(0)
    }
    expect(isApple('v_apple_g')).toBe(true)
    expect(isApple('v_soul_sword')).toBe(false)
  })

  it('挂果规则覆盖全部五档平安果，珍品以上有手办惊喜概率', () => {
    for (const id of APPLE_IDS) {
      const rule = WINTER_OFFER[id]
      expect(rule.tokens).toBeGreaterThan(0)
      expect(rule.rarities.length).toBeGreaterThan(0)
    }
    expect(WINTER_OFFER.v_apple_g.soul).toBe(0)
    expect(WINTER_OFFER.v_apple_p.soul).toBeGreaterThan(0)
    expect(WINTER_OFFER.v_apple_asara.soul).toBeGreaterThan(0)
  })

  it('集市兑换链完整：5绿→1蓝、4蓝→1紫、两款极品 1:1 互换（对齐官方）', () => {
    const g2b = WINTER_TRADES.find(t => t.id === 'wt_g2b')!
    expect(g2b.from).toBe('v_apple_g'); expect(g2b.need).toBe(5); expect(g2b.to).toBe('v_apple_b')
    const b2p = WINTER_TRADES.find(t => t.id === 'wt_b2p')!
    expect(b2p.from).toBe('v_apple_b'); expect(b2p.need).toBe(4); expect(b2p.to).toBe('v_apple_p')
    const as2sm = WINTER_TRADES.find(t => t.id === 'wt_as2sm')!
    const sm2as = WINTER_TRADES.find(t => t.id === 'wt_sm2as')!
    expect(as2sm.need).toBe(1); expect(sm2as.need).toBe(1)
    expect(as2sm.from).toBe(sm2as.to); expect(as2sm.to).toBe(sm2as.from)
    for (const t of WINTER_TRADES) {
      expect(isApple(t.from)).toBe(true)
      expect(isApple(t.to)).toBe(true)
    }
  })

  it('countApple 按堆叠数统计', () => {
    const placed = [
      { item: { defId: 'v_apple_g', count: 3 } },
      { item: { defId: 'v_apple_g', count: 2 } },
      { item: { defId: 'v_apple_b', count: 1 } },
    ]
    expect(countApple(placed, 'v_apple_g')).toBe(5)
    expect(countApple(placed, 'v_apple_b')).toBe(1)
    expect(countApple(placed, 'v_apple_p')).toBe(0)
  })

  it('暖冬商店包含官方对齐奖励：暖冬风情涂装 / 挂饰平安果 / 喷漆暖冬 / 物流凭证', () => {
    const ids = WINTER_SHOP.map(i => i.id)
    expect(ids).toContain('wd_skin')
    expect(ids).toContain('wd_charm')
    expect(ids).toContain('wd_spray')
    expect(ids).toContain('wd_logi')
    expect(WINTER_SHOP.find(i => i.id === 'wd_skin')!.payload).toBe('sk_winter_warm')
  })
})

describe('巅峰赛：纵横王权', () => {
  it('赛季窗口对齐官方档期 2026-12-11 至 2027-01-11', () => {
    expect(pinnacleSeasonActive(Date.parse('2026-12-11T00:00:00+08:00'))).toBe(true)
    expect(pinnacleSeasonActive(Date.parse('2027-01-11T23:00:00+08:00'))).toBe(true)
    expect(pinnacleSeasonActive(Date.parse('2026-12-10T23:59:59+08:00'))).toBe(false)
    expect(pinnacleSeasonActive(Date.parse('2027-01-12T00:00:00+08:00'))).toBe(false)
    expect(Date.parse(PINNACLE_START)).toBe(Date.parse('2026-12-11T00:00:00+08:00'))
    expect(Date.parse(PINNACLE_END)).toBe(Date.parse('2027-01-11T23:59:59+08:00'))
  })

  it('每日开放时段为北京时间 12:00 至次日 02:00（对齐官方）', () => {
    expect(pinnacleOpen(Date.parse('2026-12-15T12:00:00+08:00'))).toBe(true)  // 正午开门
    expect(pinnacleOpen(Date.parse('2026-12-15T23:30:00+08:00'))).toBe(true)  // 深夜
    expect(pinnacleOpen(Date.parse('2026-12-16T01:59:00+08:00'))).toBe(true)  // 次日凌晨
    expect(pinnacleOpen(Date.parse('2026-12-16T02:00:00+08:00'))).toBe(false) // 两点整关门
    expect(pinnacleOpen(Date.parse('2026-12-15T11:59:00+08:00'))).toBe(false) // 上午未开
    expect(pinnacleOpen(Date.parse('2026-12-05T13:00:00+08:00'))).toBe(false) // 赛季未开始
  })

  it('段位阶梯完整，纵横王权为最高段位（对齐官方）', () => {
    expect(pinnacleRank(0).name).toBe('初露锋芒')
    expect(pinnacleRank(100).name).toBe('巅峰·青铜')
    expect(pinnacleRank(2499).name).toBe('巅峰·钻石')
    expect(pinnacleRank(2500).name).toBe('纵横王权')
    expect(nextPinnacleRank(0)!.name).toBe('巅峰·青铜')
    expect(nextPinnacleRank(9999)).toBeNull()
    // 奖励引用的段位真实存在
    for (const r of PINNACLE_REWARDS) {
      expect(PINNACLE_RANKS.some(x => x.id === r.rankId), r.id).toBe(true)
    }
  })
})

describe('仓库多选批量出售', () => {
  it('卖出指定多件物品并返回件数与总金币', () => {
    const grid = makeGrid(10, 10)
    const a = makeItem('df_15200000124', 1) // 黄金鸟蛋 2888
    const b = makeItem('v_apple_g', 5)      // 200 × 5
    const c = makeItem('v_apple_b', 2)      // 500 × 2（保留不卖）
    autoPlace(grid, a)
    autoPlace(grid, b)
    autoPlace(grid, c)
    const uidA = grid.placed.find(p => p.item.defId === 'df_15200000124')!.item.uid
    const uidB = grid.placed.find(p => p.item.defId === 'v_apple_g')!.item.uid
    const { n, value } = sellManyFromStash(grid, [uidA, uidB, 'nonexistent'])
    expect(n).toBe(2)
    expect(value).toBe(itemValue(ITEMS.df_15200000124) + itemValue(ITEMS.v_apple_g) * 5)
    expect(findPlaced(grid, uidA)).toBeNull()
    expect(findPlaced(grid, uidB)).toBeNull()
    // 未选中的物品仍在仓库
    expect(grid.placed.some(p => p.item.defId === 'v_apple_b')).toBe(true)
  })

  it('空列表不出售任何东西', () => {
    const grid = makeGrid(10, 10)
    autoPlace(grid, makeItem('v_apple_g', 1))
    const { n, value } = sellManyFromStash(grid, [])
    expect(n).toBe(0)
    expect(value).toBe(0)
    expect(grid.placed.length).toBe(1)
  })
})
