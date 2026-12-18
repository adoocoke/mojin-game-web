// ===================== 官方「阿萨拉暖冬节」活动镜像（2026-12-17 更新公告，12/18 开启） =====================
// 官方规则：收集暖冬代币兑换 SR-25/M250/Mini-14/MK47/SG552 冬日外观、挂饰「平安果」、喷漆「暖冬」、物流凭证；
// 平安果树重回烽火地带（除潮汐监狱），将平安果放在树下获得对应品质暖冬物资，累计交互领暖冬代币，
// 概率获得《影之刃零》联动返场手办「魂·仗剑天涯」；击败特殊兵种概率搜到暖冬平安果，暖冬空投仓开出物资与平安果；
// 平安果集市：低品质按比例兑换高品质，「阿萨拉极品平安果」与「极品笑脸平安果」1:1 互换。
// 活动名称、档期与奖励名引用官方公告事实；概率、兑换数值与实现均为本游戏原创。
// 官方预告 12/25 与 1/1 还有后续内容，待官方揭晓后同步（见 BACKLOG）。
import { ITEMS } from './data'
import type { Rarity } from './types'
import type { TrickShopItem } from './trickster'
import { trickActive } from './trickster'

const KEY = 'mojin_winter_v1'

export function winterActive(now = Date.now()): boolean {
  return trickActive('winter', now)
}

// ===================== 存档 =====================
export interface WinterSave {
  tokens: number     // 暖冬代币
  offers: number     // 平安果树累计挂果次数
  claimed: string[]  // 已兑换的限购商品 id
}

function def(): WinterSave {
  return { tokens: 0, offers: 0, claimed: [] }
}

export function loadWinter(): WinterSave {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...def(), ...JSON.parse(raw) }
  } catch { /* 忽略 */ }
  return def()
}

export function saveWinter(s: WinterSave) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* 忽略 */ }
}

export function addWinterTokens(n: number) {
  const s = loadWinter()
  s.tokens += n
  saveWinter(s)
}

// ===================== 平安果（五档品质） =====================
export const APPLE_IDS = ['v_apple_g', 'v_apple_b', 'v_apple_p', 'v_apple_asara', 'v_apple_smile'] as const
export type AppleId = typeof APPLE_IDS[number]

export function isApple(defId: string): defId is AppleId {
  return (APPLE_IDS as readonly string[]).includes(defId)
}

/** 挂平安果规则：按品质回馈对应稀有度的官方收集品 + 暖冬代币；珍品以上有概率额外获得联动返场手办「魂·仗剑天涯」 */
export const WINTER_OFFER: Record<AppleId, { tokens: number; rarities: Rarity[]; soul: number }> = {
  v_apple_g:     { tokens: 1, rarities: ['white', 'green'],  soul: 0 },
  v_apple_b:     { tokens: 2, rarities: ['green', 'blue'],   soul: 0 },
  v_apple_p:     { tokens: 4, rarities: ['blue', 'purple'],  soul: 0.02 },
  v_apple_asara: { tokens: 8, rarities: ['purple', 'cyan'],  soul: 0.04 },
  v_apple_smile: { tokens: 8, rarities: ['purple', 'cyan'],  soul: 0.04 },
}

/** 记录一次挂果：发放暖冬代币并roll手办惊喜；返回本次结果 */
export function recordWinterOffer(appleId: AppleId, rand: () => number = Math.random): { tokens: number; offers: number; soul: boolean } {
  const rule = WINTER_OFFER[appleId]
  const s = loadWinter()
  s.tokens += rule.tokens
  s.offers += 1
  const soul = rule.soul > 0 && rand() < rule.soul
  saveWinter(s)
  return { tokens: rule.tokens, offers: s.offers, soul }
}

// ===================== 平安果集市（低换高 / 极品互换） =====================
export interface WinterTrade {
  id: string
  from: AppleId
  need: number
  to: AppleId
}

export const WINTER_TRADES: WinterTrade[] = [
  { id: 'wt_g2b', from: 'v_apple_g', need: 5, to: 'v_apple_b' },       // 5 普通 → 1 优品
  { id: 'wt_b2p', from: 'v_apple_b', need: 4, to: 'v_apple_p' },       // 4 优品 → 1 珍品
  { id: 'wt_as2sm', from: 'v_apple_asara', need: 1, to: 'v_apple_smile' }, // 官方：阿萨拉极品与极品笑脸 1:1 互换
  { id: 'wt_sm2as', from: 'v_apple_smile', need: 1, to: 'v_apple_asara' },
]

/** 统计一组格子物品里某平安果的总数（placed 列表直接传入，避免引擎依赖） */
export function countApple(placed: { item: { defId: string; count: number } }[], appleId: AppleId): number {
  return placed.filter(p => p.item.defId === appleId).reduce((s, p) => s + p.item.count, 0)
}

// ===================== 暖冬商店（暖冬代币兑换） =====================
// 官方奖励清单：SR-25/M250/Mini-14/MK47/SG552 冬日外观、挂饰「平安果」、喷漆「暖冬」、物流凭证。
// 本游戏五款枪型仅部分存在（等价镜像为全武器通用涂装「暖冬风情」，配色原创）；挂饰/喷漆等价镜像为收藏记录。
export const WINTER_SHOP: TrickShopItem[] = [
  { id: 'wd_skin', icon: '🎄', name: '武器外观「暖冬风情」', cost: 30, kind: 'skin', payload: 'sk_winter_warm',
    desc: '对应官方：SR-25/M250/Mini-14/MK47/SG552 冬日外观（本游戏为全武器通用涂装，配色原创）' },
  { id: 'wd_charm', icon: '🍎', name: '挂饰「平安果」', cost: 8, kind: 'cosmetic', payload: 'cos_charm_apple', desc: '红果金铃挂饰（收藏）' },
  { id: 'wd_spray', icon: '🎨', name: '喷漆「暖冬」', cost: 6, kind: 'cosmetic', payload: 'cos_spray_winter', desc: '暖冬主题喷漆（收藏）' },
  { id: 'wd_logi', icon: '🎟️', name: '物流凭证 ×2', cost: 5, kind: 'gold', payload: -2, repeat: true,
    desc: '对应官方：物流凭证奖励（负数为凭证数，入账时按凭证处理）' },
  { id: 'wd_gold', icon: '💰', name: '5,000 金币', cost: 4, kind: 'gold', payload: 5000, repeat: true, desc: '代币变现' },
]

/** 兑换暖冬商店商品；返回发放内容（由调用方入账），失败返回 null。物流凭证条目的 payload 为 -凭证数 */
export function redeemWinter(id: string): { kind: TrickShopItem['kind'] | 'logi'; payload: string | number; name: string } | null {
  if (!winterActive()) return null
  const item = WINTER_SHOP.find(t => t.id === id)
  if (!item) return null
  const s = loadWinter()
  if (!item.repeat && s.claimed.includes(id)) return null
  if (s.tokens < item.cost) return null
  s.tokens -= item.cost
  if (!item.repeat) s.claimed.push(id)
  saveWinter(s)
  if (item.id === 'wd_logi') return { kind: 'logi', payload: 2, name: item.name }
  return { kind: item.kind, payload: item.payload, name: item.name }
}

/** 苹果名称快捷查询（UI 用） */
export function appleName(id: AppleId): string {
  return ITEMS[id]?.name ?? id
}
