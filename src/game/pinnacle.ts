// ===================== 官方「巅峰赛：纵横王权」活动镜像（2026-12-10 更新公告，12/11 开战） =====================
// 官方规则：烽火地带排位摸金玩法，2026-12-11 至 2027-01-11，每日 12:00 至次日 02:00 开放；
// 带入装备总价值不超过 250 万哈夫币，头盔/护甲/子弹封顶 5 级，对局零损耗（死亡不掉装备、局内物资带不出），
// 独立段位分与匹配池，最高段位「纵横王权」。
// 本游戏等价镜像：窗口+每日开放时段内，烽火对局零损耗（死亡不再丢失背包物资与穿戴防具），
// 对局结算巅峰分并晋升段位，段位奖励按本游戏经济原创发放。
// 活动名称与档期引用官方公告事实；积分规则、段位阈值与奖励数值均为本游戏原创。

const KEY = 'mojin_pinnacle_v1'

export const PINNACLE_START = '2026-12-11T00:00:00+08:00'
export const PINNACLE_END = '2027-01-11T23:59:59+08:00'

/** 赛季窗口（对齐官方档期） */
export function pinnacleSeasonActive(now = Date.now()): boolean {
  return now >= Date.parse(PINNACLE_START) && now <= Date.parse(PINNACLE_END)
}

/** 每日开放时段：北京时间 12:00 至次日 02:00（对齐官方） */
export function pinnacleOpen(now = Date.now()): boolean {
  if (!pinnacleSeasonActive(now)) return false
  const bjHour = new Date(now + 8 * 3600_000).getUTCHours()
  return bjHour >= 12 || bjHour < 2
}

// ===================== 存档 =====================
export interface PinnacleSave {
  points: number      // 巅峰分
  raids: number       // 巅峰对局数
  extracts: number    // 巅峰成功撤离数
  claimed: string[]   // 已领取的段位奖励 id
}

function def(): PinnacleSave {
  return { points: 0, raids: 0, extracts: 0, claimed: [] }
}

export function loadPinnacle(): PinnacleSave {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...def(), ...JSON.parse(raw) }
  } catch { /* 忽略 */ }
  return def()
}

export function savePinnacle(s: PinnacleSave) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* 忽略 */ }
}

/** 对局结算巅峰分：撤离 = 基础 20 + 带出价值/2000（封顶 50）+ 击杀 ×5（封顶 10 杀）；阵亡 = 参与 5 分 */
export function addPinnaclePoints(extracted: boolean, raidValue: number, kills: number, now = Date.now()): number {
  if (!pinnacleOpen(now)) return 0
  const pts = extracted
    ? 20 + Math.min(50, Math.floor(raidValue / 2000)) + Math.min(10, Math.max(0, kills)) * 5
    : 5
  const s = loadPinnacle()
  s.points += pts
  s.raids += 1
  if (extracted) s.extracts += 1
  savePinnacle(s)
  return pts
}

// ===================== 段位 =====================
export interface PinnacleRank {
  id: string
  name: string
  need: number
  icon: string
}

export const PINNACLE_RANKS: PinnacleRank[] = [
  { id: 'rk_start', name: '初露锋芒', need: 0, icon: '🌱' },
  { id: 'rk_bronze', name: '巅峰·青铜', need: 100, icon: '🥉' },
  { id: 'rk_silver', name: '巅峰·白银', need: 300, icon: '🥈' },
  { id: 'rk_gold', name: '巅峰·黄金', need: 600, icon: '🥇' },
  { id: 'rk_plat', name: '巅峰·铂金', need: 1000, icon: '💠' },
  { id: 'rk_dia', name: '巅峰·钻石', need: 1500, icon: '💎' },
  { id: 'rk_king', name: '纵横王权', need: 2500, icon: '👑' }, // 官方最高段位名
]

export function pinnacleRank(points: number): PinnacleRank {
  let r = PINNACLE_RANKS[0]
  for (const rk of PINNACLE_RANKS) if (points >= rk.need) r = rk
  return r
}

export function nextPinnacleRank(points: number): PinnacleRank | null {
  return PINNACLE_RANKS.find(rk => points < rk.need) ?? null
}

// ===================== 段位奖励（数值原创） =====================
export interface PinnacleReward {
  id: string
  rankId: string
  icon: string
  name: string
  gold?: number
  logi?: number
  cosmetic?: string
}

export const PINNACLE_REWARDS: PinnacleReward[] = [
  { id: 'pn_bronze', rankId: 'rk_bronze', icon: '💰', name: '达成礼', gold: 5000 },
  { id: 'pn_silver', rankId: 'rk_silver', icon: '🎟️', name: '达成礼', logi: 2 },
  { id: 'pn_gold', rankId: 'rk_gold', icon: '💰', name: '达成礼', gold: 12000 },
  { id: 'pn_plat', rankId: 'rk_plat', icon: '🪪', name: '达成礼', cosmetic: 'cos_dogtag_pinnacle' },
  { id: 'pn_dia', rankId: 'rk_dia', icon: '🎨', name: '达成礼', cosmetic: 'cos_spray_pinnacle' },
  { id: 'pn_king', rankId: 'rk_king', icon: '👑', name: '达成礼', gold: 30000, cosmetic: 'cos_avatar_king' },
]

/** 领取段位奖励；返回发放内容（由调用方入账），失败返回 null */
export function claimPinnacleReward(id: string, now = Date.now()): { gold?: number; logi?: number; cosmetic?: string; name: string } | null {
  if (!pinnacleSeasonActive(now)) return null
  const r = PINNACLE_REWARDS.find(x => x.id === id)
  if (!r) return null
  const s = loadPinnacle()
  if (s.claimed.includes(id)) return null
  const rank = PINNACLE_RANKS.find(x => x.id === r.rankId)
  if (!rank || s.points < rank.need) return null
  s.claimed.push(id)
  savePinnacle(s)
  return { gold: r.gold, logi: r.logi, cosmetic: r.cosmetic, name: r.name }
}
