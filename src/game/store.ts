import { useSyncExternalStore } from 'react'
import type { Grid, GunDef, ItemInstance, AttSlot } from './types'
import type { MapId } from './world'

// 引擎 → UI 的共享状态
export interface UIState {
  phase: 'menu' | 'playing' | 'dead' | 'extracted'
  hp: number
  maxHp: number
  gun: GunDef | null
  gunRarity: string
  mag: number
  reloading: boolean
  gunAtts: { scope: ItemInstance | null; muzzle: ItemInstance | null; mag: ItemInstance | null; stock: ItemInstance | null; grip: ItemInstance | null; laser: ItemInstance | null }  // 当前武器配件
  kills: number
  prompt: string          // 交互提示
  searching: number       // 0-1 搜索进度，-1 无
  extractProgress: number // 0-1 撤离进度
  backpack: Grid | null
  safebox: Grid | null
  lootGrid: Grid | null   // 当前打开的容器
  lootTitle: string
  invOpen: boolean
  hitMarker: number       // 命中反馈时间戳
  damageFlash: number
  killFeed: string[]
  raidTime: number        // 秒
  resultValue: number
  resultItems: { name: string; rarity: string; value: number; count: number }[]
  resultOverflow: number
  resultOpen: boolean      // 战报弹窗（对局结束后盖在主页上）
  lastRaidExtracted: boolean
  best: number
  money: number          // 金币（仓库卖物品所得）
  stash: Grid | null
  stashOpen: boolean
  toast: string
  toastRarity: string
  toastTs: number
  mapId: MapId          // 当前选择的地图
  mapOpen: boolean      // 对局内地图查看
  playerX: number
  playerZ: number
  playerYaw: number
  mapMarkers: { x: number; z: number; kind: string; name?: string }[]
  mapExtract: { x: number; z: number }
  mapSize: number
  marketOpen: boolean     // 交易行
  loadoutOpen: boolean    // 战前配装
  carryDefs: string[]     // 选择带入对局的仓库物品 defId
  operator: string        // 当前选择的干员 id
  skillCd: number         // V 技能剩余冷却（秒），0 可用
  skillCdG: number        // G 技能剩余冷却
  skillCdX: number        // X 技能剩余冷却
  skillActive: string     // 激活中的技能 kind（'' 无）
  revealEnemies: { x: number; z: number }[]  // 侦察脉冲：地图上显示的敌人位置
  questOpen: boolean      // 赛季任务面板
  passOpen: boolean       // 赛季通行证面板
  achOpen: boolean        // 成就面板
  skinOpen: boolean       // 皮肤面板
  eventsOpen: boolean     // 活动中心面板
  mixOpen: boolean        // 调酒面板（饮品特调活动）
  reportOpen: boolean     // 开发周报面板
  // ===== 大战场模式（纯枪法：无限复活 · 击杀计分 · 5 分钟） =====
  mode: 'raid' | 'war'  // raid=搜打撤；war=大战场
  warMode: 'tdm' | 'ad' // 大战场子模式：tdm=团队死斗；ad=攻防战
  warScoreUs: number    // 我方比分（团队死斗击杀数 / 攻防已占点数）
  warScoreThem: number  // 敌方比分（团队死斗击杀数）
  warTickets: number    // 攻防战：进攻方剩余兵力值
  warCapIdx: number     // 攻防战：当前目标点 0/1/2（A/B/C）
  warCapProg: number    // 攻防战：当前点占领进度 0-100
  warCapHot: boolean    // 攻防战：当前点正在交火（双方在点内）
  warTime: number       // 大战场剩余秒数
  warRespawn: number    // 阵亡复活倒计时（>0 = 阵亡中）
  warStreak: number     // 当前连杀
  warDeaths: number     // 本局阵亡次数
  warMapId: MapId       // 大战场竞技场选择
  worldMapId: MapId     // 当前已构建世界的地图（大战场时为竞技场）
  vsOpen: boolean         // 联机面板（建房/加入）
  vsRoomUrl: string | null  // URL 带入的房间号（好友分享链接）
  vsSession: import('./net').VsSession | null
  vsEnd: 'win' | 'lose' | null  // 对战结算
  vsOpp: { name: string; hp: number } | null  // HUD 对手血条
  resultQuests: string[]  // 本局完成/解锁的任务提示（战报展示）
  lootReveal: Record<string, number>  // 当前战利品逐格揭示时间戳（>now 表示仍在扫描）
  opXp: Record<string, number>  // 各干员累计经验（技能升级）
  raidLive: { searches: number; doors: number; bossKills: number; scouts: string[] }  // 本局实时计数（任务追踪 HUD）
  questHudHide: boolean  // 任务追踪 HUD 折叠（持久化）
  night: boolean         // 夜战模式（持久化，重建世界生效）
  highRisk: boolean      // 高危禁区模式（持久化，敌人更强、出货更好、撤离更难）
  ammoTier: number       // 当前弹匣子弹等级 1-6
  weight: number         // 当前负重 kg
  weightTier: number     // 0 轻载 1 中载 2 重载 3 超载
  vest: { defId: string; dur: number } | null    // 已装备防弹衣
  helmet: { defId: string; dur: number } | null  // 已装备头盔
  gearDefs: { vest: string | null; helmet: string | null }  // 战前配装选择的护甲 defId（持久化）
  tacticalDef: string | null  // 战前配装选择的战术装备 defId（持久化）
  tacUsed: boolean            // 本局战术装备已使用（消耗品，用掉就没）
  tutorial: boolean      // 新手教学模式
  tutorialStep: number   // 教学步骤 0-4
  missionAccepted: boolean // 专属任务已在任务点接取
  missionTimer: number   // 引爆/坚守倒计时（整秒，-1 表示未在计时）
  missionDone: boolean   // 地图专属任务本局已完成
  campOpen: boolean      // 战役章节面板
  campLevelId: string | null // 即将/正在进行的战役关卡
  campObj: string        // 战役当前目标提示（HUD）
  campResult: { win: boolean; title: string; lines: string[] } | null // 战役结算
  inspectDef: string | null // 正在检视的红色物品 defId
  creator: boolean          // 创作者模式（主菜单作弊码 1117）
  creatorMoneyBackup: number | null  // 进入模式前金币快照，退出还原，不写档
  fishUI: { phase: 'wait' | 'bite'; since: number; dur: number } | null // 垂钓状态（等待/咬钩窗口）
  harpOwned: boolean        // 守夜人口风琴已获得（局内 H 吹奏回血）
  harpCdUntil: number       // 口琴冷却截止（performance.now() 时间轴）
  bossPlay: { tags: number; need: number; extractReady: boolean; carCd: number; tankCd: number } | null // 极星守望·扮演德穆兰局内状态
  hotpotOpen: boolean       // 火锅对决小游戏面板
  ravenOpen: boolean        // 惊喜渡鸦：路灯提交面板
  ravenLamp: { idx: number; left: number } | null  // 当前交互的路灯（剩余蜡烛）
  vehicle: { name: string; icon: string; hp: number; maxHp: number; weapon: string } | null  // 正在驾驶的载具
  warSniper: boolean        // 逐命十字：大战场狙击对抗规则勾选
  warBlade: boolean         // 游刃有余再临：白刃作战勾选（只配匕首）
}

export const uiState: UIState = {
  phase: 'menu', hp: 100, maxHp: 100, gun: null, gunRarity: 'white', mag: 0, reloading: false,
  gunAtts: { scope: null, muzzle: null, mag: null, stock: null, grip: null, laser: null },
  kills: 0, prompt: '', searching: -1, extractProgress: -1,
  backpack: null, safebox: null, lootGrid: null, lootTitle: '', invOpen: false,
  hitMarker: 0, damageFlash: 0, killFeed: [], raidTime: 0,
  resultValue: 0, resultItems: [], resultOverflow: 0, resultOpen: false, lastRaidExtracted: false,
  best: Number(localStorage.getItem('mojin_best') || 0),
  money: Number(localStorage.getItem('mojin_money') || 0),
  stash: null, stashOpen: false,
  toast: '', toastRarity: 'white', toastTs: 0,
  mapId: ((localStorage.getItem('mojin_map') || 'wild') === 'lootpark' ? 'wild' : (localStorage.getItem('mojin_map') as MapId)) || 'wild', // 旧版摸金乐园地图选择迁移为默认图；新版为页面直选容器
  warMapId: (localStorage.getItem('mojin_war_map') as MapId) || 'blocks',
  worldMapId: 'wild' as MapId,
  mapOpen: false, playerX: 0, playerZ: 0, playerYaw: 0,
  mapMarkers: [], mapExtract: { x: 0, z: 0 }, mapSize: 140,
  marketOpen: false, loadoutOpen: false,
  carryDefs: JSON.parse(localStorage.getItem('mojin_loadout') || '[]') as string[],
  operator: localStorage.getItem('mojin_operator') || 'assault',
  skillCd: 0, skillCdG: 0, skillCdX: 0, skillActive: '', revealEnemies: [],
  questOpen: false, passOpen: false, achOpen: false, skinOpen: false, eventsOpen: false, mixOpen: false, reportOpen: false,
  mode: 'raid' as const,
  warMode: (localStorage.getItem('mojin_war_mode') as 'tdm' | 'ad') || 'tdm',
  warScoreUs: 0, warScoreThem: 0, warTickets: 0, warCapIdx: 0, warCapProg: 0, warCapHot: false,
  warTime: 0, warRespawn: 0, warStreak: 0, warDeaths: 0, resultQuests: [], lootReveal: {},
  opXp: JSON.parse(localStorage.getItem('mojin_op_xp') || '{}') as Record<string, number>,
  raidLive: { searches: 0, doors: 0, bossKills: 0, scouts: [] },
  questHudHide: localStorage.getItem('mojin_questhud_hide') === '1',
  night: localStorage.getItem('mojin_night') === '1',
  highRisk: localStorage.getItem('mojin_highrisk') === '1',
  ammoTier: 1, weight: 0, weightTier: 0, vest: null, helmet: null,
  gearDefs: JSON.parse(localStorage.getItem('mojin_gear') || '{"vest":null,"helmet":null}') as { vest: string | null; helmet: string | null },
  tacticalDef: localStorage.getItem('mojin_tactical') || null,
  tacUsed: false,
  tutorial: false, tutorialStep: 0,
  missionAccepted: false, missionTimer: -1, missionDone: false,
  vsOpen: false, vsRoomUrl: null, vsSession: null, vsEnd: null, vsOpp: null,
  campOpen: false, campLevelId: null, campObj: '', campResult: null,
  inspectDef: null,
  creator: false,
  creatorMoneyBackup: null,
  fishUI: null,
  harpOwned: false,
  harpCdUntil: 0,
  bossPlay: null,
  hotpotOpen: false,
  ravenOpen: false, ravenLamp: null,
  vehicle: null,
  warSniper: localStorage.getItem('mojin_war_sniper') === '1',
  warBlade: localStorage.getItem('mojin_war_blade') === '1',
}

type Listener = () => void
const listeners = new Set<Listener>()
let dirty = false
let version = 0

export function notify() {
  if (dirty) return
  dirty = true
  queueMicrotask(() => {
    dirty = false
    version++
    listeners.forEach(l => l())
  })
}

export function useUI(): UIState {
  useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => version,
    () => version,
  )
  return uiState
}

// UI → 引擎 的指令
export interface EngineAPI {
  start: () => void
  pickupFromLoot: (uid: string) => void
  moveItem: (from: 'backpack' | 'loot' | 'safebox', uid: string, to: 'backpack' | 'loot' | 'safebox', x: number, y: number) => boolean
  takeAllLoot: () => void
  equipWeapon: (uid: string) => void
  useItem: (uid: string) => void
  dropItem: (uid: string) => void
  closeLoot: () => void
  toggleInventory: () => void
  restart: () => void
  toMenu: () => void
  closeResult: () => void
  openStash: () => void
  closeStash: () => void
  stashMove: (uid: string, x: number, y: number) => void
  stashClear: () => void
  sellStashItem: (uid: string) => void
  sortStash: () => void
  sellAllValuables: () => void
  sellStashItems: (uids: string[]) => void          // 多选批量出售
  winterOffer: (uid: string) => string | null       // 暖冬节：挂平安果到平安果树
  winterTrade: (id: string) => string | null        // 暖冬节：平安果集市兑换
  claimPinnacle: (id: string) => string | null      // 巅峰赛：领取段位奖励
  claimBossReward: () => void
  toggleQuestHud: () => void
  // 触屏
  mobileMove: (x: number, y: number, sprint: boolean) => void
  mobileLook: (dx: number, dy: number) => void
  mobileFire: (on: boolean) => void
  mobileAdsToggle: () => void
  mobileReload: () => void
  mobileInteract: () => void
  playHarp: () => void
  startBossPlay: () => void
  openHotpot: () => void
  closeHotpot: () => void
  ravenSubmit: (uid: string) => string | null
  closeRaven: () => void
  toggleWarSniper: () => void
  toggleWarBlade: () => void
  mobileSwapWeapon: () => void
  selectMap: (id: MapId) => void
  selectWarMap: (id: MapId) => void
  selectWarMode: (m: 'tdm' | 'ad') => void
  toggleNight: () => void
  toggleHighRisk: () => void
  selectGear: (kind: 'vest' | 'helmet', defId: string | null) => void
  selectTactical: (defId: string | null) => void
  startTutorial: () => void
  toggleMap: () => void
  openMarket: () => void
  closeMarket: () => void
  buyItem: (defId: string) => void
  openLoadout: () => void
  closeLoadout: () => void
  toggleCarry: (defId: string) => void
  selectOperator: (id: string) => void
  useSkill: () => void
  useSkillG: () => void
  useSkillX: () => void
  openQuests: () => void
  closeQuests: () => void
  openVs: () => void
  closeVs: () => void
  openCampaign: () => void
  closeCampaign: () => void
  startCampaign: (levelId: string) => void
  closeCampResult: () => void
  inspectItem: (defId: string) => void
  closeInspect: () => void
  vsExit: () => void   // 对战结算后返回大厅
  openPass: () => void
  closePass: () => void
  claimBp: (lv: number) => void
  claimAllBp: () => void
  openAch: () => void
  closeAch: () => void
  openSkins: () => void
  closeSkins: () => void
  openEvents: () => void
  closeEvents: () => void
  openReports: () => void
  closeReports: () => void
  openMix: () => void
  closeMix: () => void
  openStashItem: (uid: string) => string | null  // 仓库开启活动道具（福袋/曼德尔砖），返回结果文案
  craftJxModel: () => string | null              // 极星守望：碎片组装大红藏品（碎片不足返回 null）
  claimAch: (id: string) => void
  placeOrder: (defId: string) => void
  cancelOrder: (id: string) => void
  claimOrder: (id: string) => void
  attachMod: (uid: string) => void          // 把背包里的配件装到当前武器
  detachMod: (slot: AttSlot) => void  // 卸下当前武器某槽位配件
  enterCreator: () => void
  exitCreator: () => void
  creatorTeleport: (x: number, z: number) => void
  creatorEquipGun: (gunId: string) => void
}

export const engine: EngineAPI = {
  start: () => {}, vsExit: () => {}, pickupFromLoot: () => {}, moveItem: () => false, takeAllLoot: () => {},
  equipWeapon: () => {}, useItem: () => {}, dropItem: () => {}, closeLoot: () => {},
  toggleInventory: () => {}, restart: () => {},
  toMenu: () => {}, closeResult: () => {}, openStash: () => {}, closeStash: () => {}, stashMove: () => {}, stashClear: () => {}, sellStashItem: () => {}, sortStash: () => {}, sellAllValuables: () => {}, sellStashItems: () => {}, winterOffer: () => null, winterTrade: () => null, claimPinnacle: () => null, claimBossReward: () => {}, toggleQuestHud: () => {},
  mobileMove: () => {}, mobileLook: () => {}, mobileFire: () => {},
  mobileAdsToggle: () => {}, mobileReload: () => {}, mobileInteract: () => {}, mobileSwapWeapon: () => {}, playHarp: () => {}, startBossPlay: () => {}, openHotpot: () => {}, closeHotpot: () => {}, ravenSubmit: () => null, closeRaven: () => {}, toggleWarSniper: () => {}, toggleWarBlade: () => {},
  selectMap: (id) => {
    if (uiState.phase !== 'menu') return
    localStorage.setItem('mojin_map', id)
    uiState.mapId = id
    notify()
  },
  selectWarMap: (id) => {
    if (uiState.phase !== 'menu') return
    localStorage.setItem('mojin_war_map', id)
    uiState.warMapId = id
    notify()
  },
  selectWarMode: (m) => {
    if (uiState.phase !== 'menu') return
    localStorage.setItem('mojin_war_mode', m)
    uiState.warMode = m
    notify()
  },
  toggleMap: () => { uiState.mapOpen = !uiState.mapOpen; notify() },
  toggleNight: () => {
    if (uiState.phase !== 'menu') return
    uiState.night = !uiState.night
    localStorage.setItem('mojin_night', uiState.night ? '1' : '0')
    notify()
  },
  toggleHighRisk: () => {
    if (uiState.phase !== 'menu') return
    uiState.highRisk = !uiState.highRisk
    localStorage.setItem('mojin_highrisk', uiState.highRisk ? '1' : '0')
    notify()
  },
  openMarket: () => {}, closeMarket: () => {}, buyItem: () => {},
  openLoadout: () => {}, closeLoadout: () => {},
  toggleCarry: (defId) => {
    const i = uiState.carryDefs.indexOf(defId)
    if (i >= 0) uiState.carryDefs.splice(i, 1)
    else uiState.carryDefs.push(defId)
    localStorage.setItem('mojin_loadout', JSON.stringify(uiState.carryDefs))
    notify()
  },
  selectOperator: (id) => {
    if (uiState.phase !== 'menu') return
    localStorage.setItem('mojin_operator', id)
    uiState.operator = id
    notify()
  },
  useSkill: () => {}, useSkillG: () => {}, useSkillX: () => {},
  selectGear: (kind, defId) => {
    uiState.gearDefs[kind] = defId
    localStorage.setItem('mojin_gear', JSON.stringify(uiState.gearDefs))
    notify()
  },
  selectTactical: (defId) => {
    uiState.tacticalDef = defId
    if (defId) localStorage.setItem('mojin_tactical', defId)
    else localStorage.removeItem('mojin_tactical')
    notify()
  },
  startTutorial: () => {},
  openQuests: () => { uiState.questOpen = true; notify() },
  closeQuests: () => { uiState.questOpen = false; notify() },
  openVs: () => { uiState.vsOpen = true; notify() },
  closeVs: () => { uiState.vsOpen = false; notify() },
  openCampaign: () => { uiState.campOpen = true; notify() },
  closeCampaign: () => { uiState.campOpen = false; notify() },
  startCampaign: () => {},
  closeCampResult: () => { uiState.campResult = null; uiState.campLevelId = null; notify() },
  inspectItem: (defId) => { uiState.inspectDef = defId; notify() },
  closeInspect: () => { uiState.inspectDef = null; notify() },
  openPass: () => { uiState.passOpen = true; notify() },
  closePass: () => { uiState.passOpen = false; notify() },
  claimBp: () => {}, claimAllBp: () => {},
  openAch: () => { uiState.achOpen = true; notify() },
  closeAch: () => { uiState.achOpen = false; notify() },
  openSkins: () => { uiState.skinOpen = true; notify() },
  closeSkins: () => { uiState.skinOpen = false; notify() },
  openReports: () => { uiState.reportOpen = true; notify() },
  closeReports: () => { uiState.reportOpen = false; notify() },
  openEvents: () => { uiState.eventsOpen = true; notify() },
  closeEvents: () => { uiState.eventsOpen = false; notify() },
  openMix: () => { uiState.mixOpen = true; notify() },
  closeMix: () => { uiState.mixOpen = false; notify() },
  openStashItem: () => null,
  craftJxModel: () => null,
  claimAch: () => {},
  placeOrder: () => {}, cancelOrder: () => {}, claimOrder: () => {},
  attachMod: () => {}, detachMod: () => {},
  enterCreator: () => {}, exitCreator: () => {},
  creatorTeleport: () => {}, creatorEquipGun: () => {},
}
