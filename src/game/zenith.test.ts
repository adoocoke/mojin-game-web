import { describe, it, expect, beforeEach, vi } from 'vitest'
import { zenithKillPoints, zenithRaidPoints, trackZenithExtract, loadZenith, ZENITH_TIERS } from './events'

// 固定系统时间到纵横巅峰赛窗口内（2026-12-11 ~ 2027-01-11，避免测试随真实日期过期失效）
vi.useFakeTimers()
vi.setSystemTime(new Date('2026-12-15T12:00:00+08:00'))

// localStorage shim（node 环境）
const store: Record<string, string> = {}
;(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v },
  removeItem: (k: string) => { delete store[k] },
}

beforeEach(() => { for (const k of Object.keys(store)) delete store[k] })

describe('纵横巅峰赛·击杀阶梯分', () => {
  it('前 3 杀各 4 分', () => {
    expect(zenithKillPoints(0)).toBe(0)
    expect(zenithKillPoints(1)).toBe(4)
    expect(zenithKillPoints(3)).toBe(12)
  })
  it('第 4-6 杀各 8 分', () => {
    expect(zenithKillPoints(4)).toBe(20)
    expect(zenithKillPoints(6)).toBe(36)
  })
  it('第 7 杀起各 16 分', () => {
    expect(zenithKillPoints(7)).toBe(52)
    expect(zenithKillPoints(10)).toBe(100)
  })
})

describe('纵横巅峰赛·积分折算与段位晋升', () => {
  it('带出价值每 25,000 金折算 1 分', () => {
    expect(zenithRaidPoints(24999, 0)).toBe(0)
    expect(zenithRaidPoints(25000, 0)).toBe(1)
    expect(zenithRaidPoints(100000, 2)).toBe(4 + 8) // 4 分价值 + 2 杀×4
  })
  it('窗口内撤离累计积分并升段', () => {
    const r1 = trackZenithExtract(250000, 6) // 10 + 36 = 46 分，未达骑士(60)
    expect(r1).not.toBeNull()
    expect(r1!.points).toBe(46)
    expect(r1!.tierUps).toHaveLength(0)
    const r2 = trackZenithExtract(375000, 0) // +15 = 61 分，晋升骑士
    expect(r2!.points).toBe(61)
    expect(r2!.tierUps.map(t => t.name)).toEqual(['骑士'])
    expect(r2!.tierUps[0].coins).toBe(1)
    expect(loadZenith().tier).toBe(1)
  })
  it('高分单局可连跨多段并累计段位奖励币', () => {
    const r = trackZenithExtract(0, 27) // 27 杀：12+24+336=372 → 过骑士/主教(180)
    expect(r!.points).toBe(372)
    expect(r!.tierUps.map(t => t.name)).toEqual(['骑士', '主教'])
    expect(r!.tierUps.reduce((a, t) => a + t.coins, 0)).toBe(3)
  })
  it('段位表五档且分数线递增', () => {
    expect(ZENITH_TIERS.map(t => t.name)).toEqual(['士兵', '骑士', '主教', '堡垒', '纵横王权'])
    for (let i = 1; i < ZENITH_TIERS.length; i++) expect(ZENITH_TIERS[i].need).toBeGreaterThan(ZENITH_TIERS[i - 1].need)
  })
})

describe('纵横巅峰赛·窗口期判定', () => {
  it('窗口外返回 null（2027-01-12 已结束）', () => {
    vi.setSystemTime(new Date('2027-01-12T00:00:00+08:00'))
    expect(trackZenithExtract(999999, 99)).toBeNull()
    vi.setSystemTime(new Date('2026-12-15T12:00:00+08:00'))
  })
})
