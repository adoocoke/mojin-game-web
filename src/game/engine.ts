import * as THREE from 'three'
import { buildWorld, buildDeathCrateMesh, spawnAirDrop, type World, type Container, type MapId, type Door, type Hazard } from './world'
import { EnemyManager, type Enemy, type EnemyKind } from './enemies'
import { GUNS, ITEMS, rollLootItem, dfCollectibleIds, ENEMY_LOOT_POOL, LOOT_POOL, WEAPON_LOOT_POOL, NEST_LOOT_POOL, AIR_LOOT_POOL, VAULT_LOOT_POOL, VENDOR_LOOT_POOL, AMMO_BOX_POOL, CARD_POOLS, MARKET_GOODS, makeItem, KNIFE, OPERATORS, BOSS_DROPS, BOSS_DROP_RATE, BOSS_COLLECT_REWARD, loadBossDrops, saveBossDrops, DRINK_MATS, JX_CRAFT, type OpMods } from './data'
import { RARITY_INFO, RARITY_ORDER, itemValue, itemWeight, type GunDef, type Rarity, type AttSlot, type ItemInstance, type ItemDef, type PlacedItem, type DrinkBuff } from './types'
import { makeGrid, autoPlace, removeItem, findPlaced, placeAt, hitTest, defOf } from './inventory'
import { uiState, notify, engine } from './store'
import { sfx } from './audio'
import { loadStash, addToStash, saveStash, clearStash, sellFromStash, saveMoney, sortStash, sellAllValuables, sellManyFromStash } from './stash'
import { winterActive, addWinterTokens, recordWinterOffer, WINTER_OFFER, WINTER_TRADES, countApple, type AppleId } from './winter'
import { pinnacleOpen, addPinnaclePoints, claimPinnacleReward } from './pinnacle'
import { currentEvent, currentSeasonTheme, claimOfficialSkinRewards, activeOfficialLoot, trackJixingExtract, JIXING_GOAL } from './events'
import { claimVoucherRaid } from './vouchers'
import { equippedSkin } from './skins'
import { skinDef, loadSkins, grantSkin } from './skins'
import { loadSeason, recordRaid, safeLv, SAFE_DIMS, SAFE_CELLS, phaseUnlocked, QUESTS } from './quests'
import { SCOUT_SPOTS } from './story'
import { findLevel, chapterOf, loadCampaign, saveCampaign, clearReward, type CampaignLevel } from './campaign'
import { loadOpXp, saveOpXp, opLevel, effSkill, xpForRaid } from './oplevel'
import { MAP_MISSIONS } from './missions'
import { vsClient, type VsSession, type RemoteState } from './net'
import { loadBp, gainBpXp, claimBp as bpClaim, claimable, BP_MAX_LV } from './battlepass'
import { loadStats, recordCareer, loadAchClaimed, saveAchClaimed, ACHIEVEMENTS } from './achievements'
import { placeOrder, cancelOrder, claimOrder, arriveOrders, orderPrice } from './orders'
import { FISH_TASK_KILLS, PAGE_NEED, PURGE_NEED, RAID_CATCH_CAP, RADAR_ZONE, rollFish, loadFishing, saveFishing, loadHarp, saveHarp } from './fishing'
import { loadBossPlay, consumeDirectorCard, recordBossPlayWin, reportDossier, CARD_PRICE, TAGS_NEED, EXTRACT_UNLOCK_SEC } from './bossplay'
import { reportWarGame, warEventActive, markWarLogin, reportWarKill, reportD0Game, reportSupportCall, zhoumoDoubleActive } from './warevents'
import { trickActive, loadTrickster, saveTrickster, rollRavenOutcome, RAVEN_TOKENS, RAVEN_CANDLES, bpRushMul, addLogiVouchers, markGlimmerLogin, markWcLogin, addTrickTokens, COSMETIC_NAMES, reportZmRaid, reportZmPgKill, grantCosmetic } from './trickster'
import { VEHICLES, WAR_VEHICLE_LOADOUT, loadVehicles, saveVehicles, vehicleSkinDef, type VehicleDef } from './vehicles'
import { PARK_CONTAINERS, rollParkLoot, parkJackpot } from './lootpark'

/** 战场景内载具实例 */
interface WarVehicle {
  def: VehicleDef
  group: THREE.Group
  turret: THREE.Group
  rotor: THREE.Mesh | null
  hp: number
  enemy: boolean
  yaw: number          // 车体朝向
  fireT: number        // 上次开火时间戳
  aiT: number          // AI 决策节流
  alt: number          // 直升机高度
}

// 极星守望：下一局以「扮演德穆兰」开局（模块级标记——切换地图会重建引擎实例，实例字段会丢）
let bpPending = false

const EYE = 1.62
const RAID_SECONDS = 600 // 一局 10 分钟

interface Tracer { line: THREE.Line; life: number }
interface Spark { mesh: THREE.Mesh; life: number; vel: THREE.Vector3 }

export class Game {
  private renderer: THREE.WebGLRenderer
  private camera: THREE.PerspectiveCamera
  private world: World
  private enemies: EnemyManager
  private clock = new THREE.Clock()

  // 玩家
  private pos = new THREE.Vector3(0, EYE, -100)
  private yaw = Math.PI   // 面向地图中心
  private pitch = 0
  private hp = 100
  private vy = 0 // 垂直速度（上下楼梯/跌落）
  private keys = new Set<string>()
  private sprinting = false
  private ads = false
  private baseFov = 75

  // 武器（开局只有匕首，捡到枪才能用枪）
  private gunDef: GunDef = KNIFE
  private gunRarity: Rarity = 'white'
  private mag = 0
  private magTier = 1            // 当前弹匣里子弹的等级（1-6）
  private magDmgMul = 1          // 当前弹匣伤害倍率
  private vest: ItemInstance | null = null    // 已装备防弹衣
  private helmet: ItemInstance | null = null  // 已装备头盔
  private dmgNums: { sprite: THREE.Sprite; life: number }[] = []
  private grenades: { mesh: THREE.Mesh; target: THREE.Vector3; t: number; from: THREE.Vector3 }[] = []
  private weightTier = 0         // 0 轻载 1 中载 2 重载 3 超载
  private weightCheckT = 0
  private tutMoveDist = 0
  private tutReloaded = false
  private lastTutPos = new THREE.Vector3()
  private ownedGun: { def: GunDef; rarity: Rarity; atts?: Partial<Record<AttSlot, ItemInstance>> } | null = null // 本局已拾取的枪（按 2 切回）
  private swingT = 0 // 匕首挥砍动画进度
  private reloading = false
  private reloadEnd = 0
  private lastShot = 0
  private firing = false
  private viewmodel!: THREE.Group
  private muzzleFlash!: THREE.PointLight
  private recoilT = 0
  private bobT = 0

  // 摸金
  private backpack = makeGrid(8, 9)
  private safebox = makeGrid(4, 3)
  private activeLoot: Container | null = null
  private searchT = -1
  private searchTarget: Container | null = null
  private extractT = 0
  private padWarnT = 0 // 天台直升机坪超重告警冷却
  private stormOn = false      // 巴克什：沙暴已来袭
  private stormHurtT = 0       // 沙暴掉血音效节流
  // ===== 剧情战役（P3 #23） =====
  private camp: CampaignLevel | null = null
  private campStage = 0        // 0 潜入 1 夺取 2 撤离
  private campObjCrate: Container | null = null
  // ===== 赛季主题（P3 #20） =====
  private theme = currentSeasonTheme()
  private themeActions = 0   // 当季主题行动次数（任务统计）
  private sprayBuffT = 0     // 消毒喷雾免疫剩余
  private drinkBuffs: (DrinkBuff & { until: number })[] = []  // 特调饮品增益（官方饮品特调活动）
  private drunkT = 0           // 醉酒剩余秒数（黑暗特调：视野摇晃+减速）
  /** 饮品增益倍率（叠加所有未过期饮品） */
  private drinkMul(key: 'speed' | 'search' | 'reload') {
    let m = 1
    const now = performance.now()
    for (const b of this.drinkBuffs) { const v = b[key]; if (b.until > now && v != null) m *= v }
    return m
  }
  private convoyAlerted = false // 押运车队已被惊动
  private powerStation: { x: number; z: number; floorY: number; mesh: THREE.Group; on: boolean } | null = null
  // ===== S11 常驻活动：冰湖垂钓 + 守夜人口风琴（长弓溪谷） =====
  private fishSave = loadFishing()
  private harpSave = loadHarp()
  private fishing: { phase: 'wait' | 'bite'; t: number; need: number } | null = null  // 垂钓相位
  private raidCatch = 0        // 本局渔获数（上限 RAID_CATCH_CAP）
  private harpCdUntil = 0      // 口琴冷却截止（performance.now() 时间轴）
  private harpHealT = 0        // 口琴回血剩余时长（秒）
  // ===== 局内随机事件（P3 #21）：开局不预告，局内广播 + 小地图图标 =====
  private raidEvents: { id: 'supplyRain' | 'elitePatrol' | 'gasLeak' | 'convoy'; at: number; fired: boolean }[] = []
  private gasZones: { x: number; z: number; r: number; mesh: THREE.Mesh }[] = []
  private gasHurtT = 0         // 毒气掉血音效节流
  // ===== 联机（组队/对战） =====
  private vs: VsSession | null = null
  private vsSendT = 0
  private vsSinceId = 0
  private vsRemotes = new Map<string, RemoteState>()                       // 所有远程玩家状态
  private vsActors = new Map<string, { mesh: THREE.Group; tag: THREE.Sprite }>() // 远程玩家模型
  private vsDeadNotified = new Set<string>()                               // 组队：已播报过阵亡的玩家
  private vsOver = false
  private kills = 0
  private raidLeft = RAID_SECONDS
  // ===== 大战场模式（纯枪法） =====
  private war = false
  private warLeft = 300       // 剩余时间
  private respawnT = 0        // >0：阵亡等待复活
  private protectT = 0        // 复活无敌
  private warStreak = 0
  private warBestStreak = 0
  private lastHurtT = 0       // 上次受击时间（脱战回血用）
  private warResupplyT = 0    // 弹药补给计时
  // ===== 大战场 v2：队友 / 子模式 =====
  private allies: EnemyManager | null = null      // 己方 AI 队友（蓝色阵营）
  private allyRespawnQ: { t: number; kind: EnemyKind }[] = []  // 队友复活队列
  private warTargetList: { pos: THREE.Vector3; alive: boolean; ally: Enemy }[] = []  // 每帧重建的敌人目标表
  private warMode: 'tdm' | 'ad' = 'tdm'
  private scoreUs = 0          // 团队死斗：我方击杀
  private scoreThem = 0        // 团队死斗：敌方击杀
  private tickets = 0          // 攻防战：进攻方兵力值
  private capIdx = 0           // 攻防战：当前目标点
  private capProg = 0          // 攻防战：当前点进度 0-100
  private capPoints: { pos: THREE.Vector3; label: string; ring: THREE.Mesh; flag: THREE.Mesh; light: THREE.PointLight }[] = []
  private capGroup: THREE.Group | null = null
  private artyStrikes: { x: number; z: number; t: number; ring: THREE.Mesh; friendly?: boolean }[] = []  // 堑壕战：进行中的炮击（friendly=玩家呼叫的空袭，不伤己方）
  private hazardToastT = 0     // 环境伤害提示节流
  private raidDuration = RAID_SECONDS // 本赛季对局时长（秒，可被主题调整）
  private spawnTimer = 6
  private parkRestock = new Map<Container, number>() // 摸金乐园：容器搜完后自动补货倒计时
  // ===== 极星守望·扮演德穆兰 =====
  private bossPlay = false
  private bpCarCd = 0          // 寻敌爆破车冷却
  private bpCarLeft = 0        // 寻敌爆破车剩余（每局 2 辆）
  private bpTankCd = 0         // 脑机遥控战车冷却
  private bpCars: { mesh: THREE.Group; tgt: Enemy | null; speed: number; dmg: number; boomR: number }[] = []
  private bpTags = 0           // 本局已集齐的干员身份牌
  private bpExtractRing: THREE.Mesh | null = null
  private warStrikeCd = 0      // 大战场「空地突袭」空袭冷却
  // ===== 载具系统（大战场） =====
  private vehicles: WarVehicle[] = []        // 友方载具（出生点停放，F 驾驶）
  private enemyVehicles: WarVehicle[] = []   // 敌方载具（AI）
  private vehicle: WarVehicle | null = null  // 玩家正在驾驶的载具
  private vehThrottle = 0
  private vehSpawnT = 12         // 敌方载具增援计时（首波较早制造压力）
  // ===== 官方活动「惊喜渡鸦」：渡鸦路灯 =====
  private ravenLamps: { x: number; z: number; floorY: number; mesh: THREE.Group; lantern: THREE.MeshStandardMaterial; left: number }[] = []
  private ravenActive = false

  // 本局任务统计（赛季任务）
  private raidSearches = 0
  private raidDoors = 0
  private raidBossKills = 0

  // 干员技能
  private opMods: Required<OpMods> = { speed: 1, reload: 1, search: 1, extract: 1, med: 1, maxHp: 0, reduce: 0, luck: 0, seeRange: 1 }
  private skillCdT = 0   // （旧）单技能冷却——保留给扮演德穆兰
  private cds: Record<'v' | 'g' | 'x', number> = { v: 0, g: 0, x: 0 } // V/G/X 三技能冷却（对齐三角洲按键体系）
  private dash: { dx: number; dz: number; speed: number; left: number; stunR: number; stunT: number; aoeDmg: number; aoeR: number; frontReduce: number } | null = null // 位移冲刺（战术滑铲/盾式破障器）
  private shots: { mesh: THREE.Mesh; vx: number; vy: number; vz: number; fuse: number; eff: { type: string; dmg?: number; r?: number; t?: number; stun?: number; heal?: number; dps?: number } }[] = [] // 技能投射物（榴弹/手雷/箭/飞刀/治疗弹）
  private fields: { x: number; z: number; r: number; t: number; dps: number; tick: number; mesh: THREE.Mesh }[] = [] // 电击箭电场
  private overdriveT = 0   // 动力外骨骼剩余
  private overdriveMul = 0.35 // 外骨骼移速加成
  private hunterT = 0      // 猎手时刻剩余
  private shieldT = 0      // 防爆盾剩余
  private shieldReduce = 0 // 防爆盾正面减伤比例
  private armorPower = 0.6 // 重装堡垒减伤比例（armorT 为剩余秒数）
  private skillHotT = 0    // 技能持续回血剩余（决死号令/战地急救）
  private skillHotRate = 0 // 每秒回血量
  private invisT = 0     // 光学迷彩剩余
  // ===== 战术装备（P3 #22）：T 键使用，每局限 1 次 =====
  private droneT = 0     // 侦察无人机剩余
  private tacBrought = false // 本局战术装备已从仓库带入
  private smokes: { x: number; z: number; r: number; t: number; mesh: THREE.Mesh; heal?: number }[] = []
  private mines: { x: number; z: number; floorY: number; mesh: THREE.Mesh }[] = []
  private armorT = 0     // 能量护甲剩余
  private revealT = 0    // 侦察脉冲剩余
  private rallyT = 0     // 战术号令剩余
  private markBonus = 0  // 死亡标记的受伤加深比例
  private charge: { mesh: THREE.Mesh; t: number; dmg: number } | null = null // 已掷出的炸药包
  private torch: THREE.SpotLight | null = null // 夜战手电

  private tracers: Tracer[] = []
  private sparks: Spark[] = []
  private running = false
  private disposed = false
  private snowPts: THREE.Points | null = null   // 飘雪粒子
  private snowVel: Float32Array | null = null
  private radarDish: THREE.Object3D | null = null // 旋转雷达天线
  // ===== 赛季剧情·跑图调查点 =====
  private raidScouts: string[] = []   // 本局已完成交互的调查任务 id
  private scoutSpawns: { questId: string; mesh: THREE.Group; x: number; z: number; floorY?: number }[] = []
  private inLake = false                         // 冰湖减速提示状态
  private inTide = false                         // 天际港涉水提示状态
  private missionAccepted = false   // 已在任务点接取
  private missionStarted = false    // 已安放炸药 / 已启动装置
  private missionTimer = 0          // 引爆/坚守倒计时
  private missionTimerUi = -1       // 节流：上次同步给 UI 的整秒
  private missionWaveSpawned = false // defend 刷怪波次已生成
  private missionDone = false
  private canvas: HTMLCanvasElement
  private lastNotify = 0
  private ac = new AbortController() // 销毁时统一移除输入监听

  // 触屏
  readonly isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0
  private mMove = { x: 0, y: 0 }   // 摇杆 -1~1
  private mSprint = false

  constructor(canvas: HTMLCanvasElement, mapId: MapId = 'wild') {
    this.canvas = canvas
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.setSize(innerWidth, innerHeight)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    // 画质：ACES 电影级色调映射，色彩层次更真实
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.28

    this.camera = new THREE.PerspectiveCamera(this.baseFov, innerWidth / innerHeight, 0.08, 400)
    const themeNight = currentSeasonTheme().mods.night ?? false // 赛季主题：强制夜战
    const park = mapId === 'lootpark' // 摸金乐园：纯爽玩，强制白天且不吃高危修正
    this.world = buildWorld(mapId, park ? false : uiState.night || themeNight, park ? false : uiState.highRisk)
    uiState.worldMapId = this.world.mapId
    // 赛季主题：迷雾（雾浓度倍率）
    const themeFog = currentSeasonTheme().mods.fogMul ?? 1
    if (themeFog !== 1 && this.world.scene.fog) {
      const fg = this.world.scene.fog as THREE.Fog
      fg.near /= themeFog; fg.far /= themeFog
    }
    if ((uiState.night || themeNight) && mapId !== 'lootpark') {
      // 战术手电：挂在相机上的暖色聚光灯
      this.torch = new THREE.SpotLight(0xfff0d0, 3.2, 42, 0.52, 0.45, 1.1)
      this.world.scene.add(this.torch)
      this.world.scene.add(this.torch.target)
    }
    if (themeNight && mapId !== 'lootpark') {
      // 夜战主题：配电室——恢复局部照明
      const ex = this.world.extractPos
      const px = ex.x + 8, pz = ex.z + 4
      const py = 0
      const g = new THREE.Group()
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.5, metalness: 0.5 }))
      body.position.y = 0.8
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff3b30, emissiveIntensity: 1.5 }))
      lamp.position.set(0, 1.75, 0)
      g.add(body, lamp)
      g.position.set(px, py, pz)
      g.traverse(o => { o.castShadow = true })
      this.world.scene.add(g)
      this.powerStation = { x: px, z: pz, floorY: py, mesh: g, on: false }
      this.world.mapMarkers.push({ x: px, z: pz, kind: 'mission', name: '配电室' })
    }
    this.enemies = new EnemyManager(this.world.scene, this.world.colliders)
    uiState.mapMarkers = this.world.mapMarkers
    uiState.mapExtract = { x: this.world.extractPos.x, z: this.world.extractPos.z }
    uiState.mapSize = this.world.size
    uiState.mapOpen = false

    addEventListener('resize', this.onResize)
    document.addEventListener('pointerlockchange', this.onLockChange)
    this.bindInput()
    this.wireAPI()
    this.buildViewmodel()
    this.giveStarterGear()
    this.loop = this.loop.bind(this)
    // 雪地图氛围：飘雪粒子 + 旋转雷达天线
    if (mapId === 'snow') this.initSnow()
    this.world.scene.traverse(o => { if (o.userData.spinRadar) this.radarDish = o })
  }

  /** 初始化飘雪粒子（约 1400 片，围绕相机循环下落） */
  private initSnow() {
    const N = 1400
    const pos = new Float32Array(N * 3)
    this.snowVel = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120
      pos[i * 3 + 1] = Math.random() * 40
      pos[i * 3 + 2] = (Math.random() - 0.5) * 120
      this.snowVel[i] = 3 + Math.random() * 4
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.85, depthWrite: false })
    this.snowPts = new THREE.Points(geo, mat)
    this.snowPts.frustumCulled = false
    this.world.scene.add(this.snowPts)
  }

  // ================= 输入 =================
  private onResize = () => {
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(innerWidth, innerHeight)
  }

  private get locked() { return document.pointerLockElement === this.canvas }

  /** 安全请求指针锁定（冷却期失败会静默，点击画面可重试） */
  private lock() {
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined
      p?.catch?.(() => {})
    } catch { /* 忽略，点击画面可重新锁定 */ }
  }

  private onLockChange = () => {
    if (!this.locked) {
      this.firing = false
      this.keys.clear()
      // 搜索中松开锁不取消搜索状态，由距离判断
    }
  }

  private bindInput() {
    const sig = { signal: this.ac.signal } as AddEventListenerOptions
    this.canvas.addEventListener('click', () => {
      if (!this.isTouch && uiState.phase === 'playing' && !this.locked && !uiState.invOpen) {
        this.lock()
      }
    }, sig)
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return
      const sens = 0.0022 / (this.ads ? Math.sqrt(this.effGun().zoom) : 1)
      this.yaw -= e.movementX * sens
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -1.45, 1.45)
    }, sig)
    document.addEventListener('mousedown', (e) => {
      if (!this.locked) return
      if (e.button === 0) { this.firing = true; this.tryShoot() }
      if (e.button === 2 && !this.gunDef.melee) this.ads = true
    }, sig)
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.firing = false
      if (e.button === 2) this.ads = false
    }, sig)
    document.addEventListener('contextmenu', e => e.preventDefault(), sig)
    document.addEventListener('keydown', (e) => {
      if (uiState.phase !== 'playing') return
      const k = e.key.toLowerCase()
      if (k === 'tab' || k === 'i') { e.preventDefault(); this.toggleInventory(); return }
      if (k === 'm') { uiState.mapOpen = !uiState.mapOpen; notify(); return }
      if (k === 'escape') {
        if (document.pointerLockElement) { try { document.exitPointerLock() } catch { /* 忽略 */ }; return }
        if (uiState.mapOpen) { uiState.mapOpen = false; notify(); return }
        if (uiState.invOpen) { this.closeLoot(); return }
        if (uiState.creator) { engine.exitCreator(); this.toast('🛠️ 已退出创作者模式', 'white'); return }
        return
      }
      if (uiState.ravenOpen) { if (k === 'escape' || k === 'f') this.closeRaven(); return }
      if (uiState.invOpen) { if (k === 'escape') this.closeLoot(); return }
      this.keys.add(k)
      if (k === 'r') this.startReload()
      if (k === 'f') this.tryInteract()
      if (k === 'h') this.playHarmonica()
      if (k === 'q' || k === 'v') this.castSkill('v') // 三角洲键位：V = 战术技（Q 兼容）
      if (k === 'x') this.castSkill('x') // X = 大招
      if (k === 't') this.useTactical()
      if (k === 'g') { if (this.bossPlay) this.useBpTank(); else this.castSkill('g') } // G = 伤害技（扮演德穆兰时为遥控战车）
      if (k === 'b') this.useWarStrike()
      if (k === 'l') { engine.toggleQuestHud(); return }
      if (k === '1') this.equipKnife()
      if (k === '2') this.equipOwnedGun()
      if (k === 'shift') this.sprinting = true
    }, sig)
    document.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase()
      this.keys.delete(k)
      if (k === 'shift') this.sprinting = false
    }, sig)
  }

  // ================= 干员技能 =================
  private currentOp() {
    return OPERATORS.find(o => o.id === uiState.operator) ?? OPERATORS[0]
  }

  private opLv() {
    return opLevel(loadOpXp()[this.currentOp().id] ?? 0)
  }

  private refreshOpMods() {
    const op = this.currentOp()
    const m: Required<OpMods> = { speed: 1, reload: 1, search: 1, extract: 1, med: 1, maxHp: 0, reduce: 0, luck: 0, seeRange: 1 }
    for (const p of op.passives) {
      if (p.mods.speed) m.speed *= p.mods.speed
      if (p.mods.reload) m.reload *= p.mods.reload
      if (p.mods.search) m.search *= p.mods.search
      if (p.mods.extract) m.extract *= p.mods.extract
      if (p.mods.med) m.med *= p.mods.med
      if (p.mods.maxHp) m.maxHp += p.mods.maxHp
      if (p.mods.reduce) m.reduce = Math.min(0.6, m.reduce + p.mods.reduce)
      if (p.mods.luck) m.luck += p.mods.luck
      if (p.mods.seeRange) m.seeRange *= p.mods.seeRange
    }
    this.opMods = m
    uiState.maxHp = 100 + m.maxHp
  }

  /** 极星守望：开始扮演安全总监德穆兰（档案解锁 + 消耗 1 张安全总监工卡） */
  private startBossPlay() {
    const sv = loadBossPlay()
    if (!sv.unlocked) { this.toast('🔒 先在活动页「德穆兰档案」完成 3 条支线，解锁扮演资格', 'red'); return }
    if (sv.cards <= 0) { this.toast(`🪪 没有安全总监工卡——交易行 ${CARD_PRICE.toLocaleString()} 金币/张（限购次数每 21 小时恢复 1 次）`, 'red'); return }
    if (!consumeDirectorCard()) { this.toast('扮演资格校验失败', 'red'); return }
    bpPending = true
    if (uiState.mode !== 'raid' || uiState.mapId !== 'tower') {
      // 切地图会触发 React 重建引擎实例，等重建完成后由新实例开局
      uiState.mode = 'raid'
      uiState.mapId = 'tower'
      setTimeout(() => engine.start(), 150)
    } else {
      this.reset()
    }
    this.toast('🌠 极星守望：你现在就是安全总监德穆兰——哈夫克士兵听命于你（被你攻击的会反目）', 'cyan')
  }

  /** 扮演德穆兰：G = 脑机遥控战车——自动追猎最近敌人并自爆（CD 90s） */
  private useBpTank() {
    if (!this.bossPlay || uiState.phase !== 'playing') return
    if (this.bpTankCd > 0) { this.toast(`战车充能中 ${Math.ceil(this.bpTankCd)}s`, 'white'); return }
    const tank = new THREE.Group()
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x2d3436, metalness: 0.7, roughness: 0.35, emissive: 0x35d0ff, emissiveIntensity: 0.5 }))
    hull.position.y = 0.4
    tank.add(hull)
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.3, 10),
      new THREE.MeshStandardMaterial({ color: 0x22282c, metalness: 0.7, roughness: 0.4 }))
    turret.position.y = 0.75
    tank.add(turret)
    const feet = this.pos.y - EYE
    tank.position.set(this.pos.x, this.groundHeightAt(this.pos.x, this.pos.z, feet) + 0.05, this.pos.z)
    this.world.scene.add(tank)
    this.bpCars.push({ mesh: tank, tgt: null, speed: 9, dmg: 120, boomR: 6 })
    this.bpTankCd = 90
    this.toast('🎮 脑机遥控战车出击！碾碎他们', 'cyan')
    notify()
  }

  /** 大战场「空地突袭」：B = 呼叫空袭（CD 45s，只伤敌军） */
  private useWarStrike() {
    if (!this.war || uiState.phase !== 'playing') return
    if (!warEventActive('kongdi') && !warEventActive('support') && !warEventActive('wenya')) { this.toast('「空地突袭 / 区域策援 / 温压弹」活动不在开放期', 'white'); return }
    if (this.warStrikeCd > 0) { this.toast(`空袭冷却中 ${Math.ceil(this.warStrikeCd)}s`, 'white'); return }
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw)
    for (let i = 0; i < 3; i++) {
      const x = this.pos.x + fx * 25 + (Math.random() - 0.5) * 8
      const z = this.pos.z + fz * 25 + (Math.random() - 0.5) * 8
      const ring = new THREE.Mesh(new THREE.RingGeometry(4.7, 5.4, 26),
        new THREE.MeshBasicMaterial({ color: 0x35d0ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }))
      ring.rotation.x = -Math.PI / 2
      ring.position.set(x, 0.07, z)
      this.world.scene.add(ring)
      this.artyStrikes.push({ x, z, t: 2.4, ring, friendly: true })
    }
    this.warStrikeCd = 45
    if (warEventActive('support')) reportSupportCall() // 周挑战·区域策援：呼叫阵地支援累计
    this.toast('✈️ 空地突袭：空袭已呼叫，注意蓝圈落点！', 'cyan')
    sfx.ui()
    notify()
  }

  /** 扮演德穆兰：局内逐帧——爆破车/战车追猎引爆、身份牌清点、专属撤离点开启 */
  private tickBossPlay(dt: number) {
    // 爆破车 / 遥控战车：锁定最近活敌冲撞引爆
    for (let i = this.bpCars.length - 1; i >= 0; i--) {
      const c = this.bpCars[i]
      if (!c.tgt || c.tgt.dead) {
        let best: Enemy | null = null
        let bd = Infinity
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          const d = e.group.position.distanceTo(c.mesh.position)
          if (d < bd) { bd = d; best = e }
        }
        c.tgt = best
      }
      if (!c.tgt) { this.world.scene.remove(c.mesh); this.bpCars.splice(i, 1); continue }
      const tp = c.tgt.group.position
      const dir = tp.clone().sub(c.mesh.position)
      dir.y = 0
      const dist = dir.length()
      if (dist <= c.boomR) {
        this.spawnSpark(c.mesh.position.clone().setY(0.6), 0xff7a3c)
        sfx.boom()
        for (const e of [...this.enemies.enemies]) {
          if (e.dead) continue
          const de = Math.hypot(e.group.position.x - c.mesh.position.x, e.group.position.z - c.mesh.position.z)
          if (de < c.boomR + 2 && this.enemies.damage(e, c.dmg)) this.onEnemyKilled(e)
        }
        this.world.scene.remove(c.mesh)
        this.bpCars.splice(i, 1)
        continue
      }
      dir.normalize()
      c.mesh.position.add(dir.multiplyScalar(c.speed * dt))
      c.mesh.position.y = this.groundHeightAt(c.mesh.position.x, c.mesh.position.z, c.mesh.position.y) + 0.05
      c.mesh.rotation.y = Math.atan2(dir.x, dir.z)
    }
    // 身份牌清点（背包 + 保险箱）
    let tags = 0
    for (const g of [this.backpack, this.safebox]) for (const p of g.placed) if (p.item.defId === 'v_idtag') tags += p.item.count
    this.bpTags = tags
    // 专属撤离点：开局 15 分钟后在发射区点亮
    const ready = this.raidDuration - this.raidLeft >= EXTRACT_UNLOCK_SEC
    if (ready && !this.bpExtractRing) {
      const ex = -(this.world.size - 14)
      const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 6.2, 28),
        new THREE.MeshBasicMaterial({ color: 0x35d0ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }))
      ring.rotation.x = -Math.PI / 2
      ring.position.set(ex, 0.08, 0)
      this.world.scene.add(ring)
      this.bpExtractRing = ring
      this.world.mapMarkers.push({ x: ex, z: 0, kind: 'mission', name: '🚀发射区撤离' })
      uiState.mapMarkers = this.world.mapMarkers
      this.toast('🚀 发射区专属撤离点已开启！集齐身份牌后前往撤离', 'cyan')
      notify()
    }
    if (this.bpExtractRing) (this.bpExtractRing.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.abs(Math.sin(performance.now() / 300)) * 0.4
    if (uiState.bossPlay) {
      const b = uiState.bossPlay
      const carCd = Math.ceil(this.bpCarCd), tankCd = Math.ceil(this.bpTankCd)
      if (b.tags !== tags || b.extractReady !== ready || b.carCd !== carCd || b.tankCd !== tankCd) {
        uiState.bossPlay = { tags, need: TAGS_NEED, extractReady: ready, carCd, tankCd }
        notify()
      }
    }
  }

  /** 使用战术装备（T）：无人机标记 / 绊雷布置 / 烟雾弹封视线，每局限 1 次 */
  private useTactical() {
    if (this.running === false || uiState.phase !== 'playing') return
    if (this.bossPlay) {
      // 扮演德穆兰：T = 寻敌爆破车（每局 2 辆，CD 60s）——自动追猎最近敌人，近身引爆
      if (this.bpCarCd > 0) { this.toast(`爆破车整备中 ${Math.ceil(this.bpCarCd)}s`, 'white'); return }
      if (this.bpCarLeft <= 0) { this.toast('寻敌爆破车已派完（每局 2 辆）', 'red'); return }
      const car = new THREE.Group()
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.6, roughness: 0.4, emissive: 0xff3b30, emissiveIntensity: 0.6 }))
      body.position.y = 0.24
      car.add(body)
      const feet = this.pos.y - EYE
      car.position.set(this.pos.x, this.groundHeightAt(this.pos.x, this.pos.z, feet) + 0.05, this.pos.z)
      this.world.scene.add(car)
      this.bpCars.push({ mesh: car, tgt: null, speed: 12, dmg: 40, boomR: 2.2 })
      this.bpCarLeft--
      this.bpCarCd = 60
      this.toast(`🚗 寻敌爆破车放出！自动追猎最近的敌人（剩 ${this.bpCarLeft} 辆）`, 'cyan')
      notify()
      return
    }
    const def = uiState.tacticalDef
    if (!def) { this.toast('未携带战术装备——战前配装可选择 1 件（交易行有售）', 'white'); return }
    if (uiState.tacUsed) { this.toast('战术装备已用完（消耗品，每局限用 1 次）', 'white'); return }
    const feet = this.pos.y - EYE
    if (def === 't_drone') {
      this.droneT = 10
      this.toast('🛰️ 侦察无人机升空：30m 内敌人已标记 10 秒（看地图 M）', 'cyan')
    } else if (def === 't_mine') {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 10),
        new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.5, metalness: 0.6, emissive: 0xff3b30, emissiveIntensity: 0.4 }))
      mesh.position.set(this.pos.x, feet + 0.06, this.pos.z)
      this.world.scene.add(mesh)
      this.mines.push({ x: this.pos.x, z: this.pos.z, floorY: feet, mesh })
      this.toast('🪤 绊雷已布置：敌人踩中会爆炸并全图标点', 'cyan')
    } else if (def === 't_smoke') {
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw)
      const sx = this.pos.x + fx * 6, sz = this.pos.z + fz * 6
      const sy = this.groundHeightAt(sx, sz, feet)
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xb8bcc2, transparent: true, opacity: 0.55, depthWrite: false }))
      mesh.position.set(sx, sy + 2.5, sz)
      this.world.scene.add(mesh)
      this.smokes.push({ x: sx, z: sz, r: 6, t: 8, mesh })
      this.toast('💨 烟雾弹引爆：封锁视线 8 秒', 'cyan')
    } else { this.toast('未知的战术装备', 'white'); return }
    uiState.tacUsed = true
    notify()
  }

  private useSkill() {
    // 兼容入口：等同 V 战术技
    this.castSkill('v')
  }

  /** 发射技能投射物（抛物线 + 落地/到时触发） */
  private launchShot(eff: { type: string; dmg?: number; r?: number; t?: number; stun?: number; heal?: number; dps?: number },
    opts: { speed?: number; up?: number; color?: number; size?: number; fuse?: number; spread?: number }) {
    const dir = new THREE.Vector3()
    this.camera.getWorldDirection(dir)
    if (opts.spread) {
      dir.x += (Math.random() - 0.5) * opts.spread
      dir.y += (Math.random() - 0.5) * opts.spread * 0.5
      dir.normalize()
    }
    const color = opts.color ?? 0xffaa33
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(opts.size ?? 0.22, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: color, emissiveIntensity: 1.8 }))
    mesh.position.copy(this.pos).add(dir.clone().multiplyScalar(1.2))
    this.world.scene.add(mesh)
    const sp = opts.speed ?? 18
    this.shots.push({ mesh, vx: dir.x * sp, vy: dir.y * sp + (opts.up ?? 3.5), vz: dir.z * sp, fuse: opts.fuse ?? 0, eff })
  }

  /** 技能烟雾（heal>0 时为治疗雾，泛绿色） */
  private spawnSkillSmoke(x: number, z: number, r: number, t: number, heal: number) {
    const sy = this.groundHeightAt(x, z, this.pos.y - EYE)
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12),
      new THREE.MeshBasicMaterial({ color: heal > 0 ? 0x7ce8a8 : 0xb8bcc2, transparent: true, opacity: 0.55, depthWrite: false }))
    mesh.position.set(x, sy + r * 0.42, z)
    this.world.scene.add(mesh)
    this.smokes.push({ x, z, r, t, mesh, heal })
  }

  /** 范围伤害 + 可选眩晕（技能 AoE 统一入口），返回命中数 */
  private aoeHit(x: number, z: number, r: number, dmg: number, stunT = 0) {
    let hit = 0
    for (const e of this.enemies.enemies) {
      if (e.dead) continue
      if (Math.hypot(e.group.position.x - x, e.group.position.z - z) <= r) {
        if (stunT > 0) e.stunT = Math.max(e.stunT, stunT)
        const killed = this.enemies.damage(e, dmg * (e.markedT > 0 ? 1 + this.markBonus : 1))
        hit++
        if (killed) this.onEnemyKilled(e, 'explosive'); else this.checkBossFrenzy(e)
      }
    }
    return hit
  }

  /** 投射物落地/到时触发效果 */
  private triggerShot(s: { mesh: THREE.Mesh; eff: { type: string; dmg?: number; r?: number; t?: number; stun?: number; heal?: number; dps?: number } }) {
    const p = s.mesh.position
    const eff = s.eff
    switch (eff.type) {
      case 'explode': {
        try { sfx.boom() } catch { /* 忽略 */ }
        const hit = this.aoeHit(p.x, p.z, eff.r ?? 4, (eff.dmg ?? 80) * (this.theme.mods.explosiveMul ?? 1), eff.stun ?? 0)
        this.toast(hit > 0 ? `💥 爆炸命中 ${hit} 个敌人！` : '💥 爆炸落空', hit > 0 ? 'cyan' : 'white')
        this.recoilT = 1
        break
      }
      case 'smoke':
        this.spawnSkillSmoke(p.x, p.z, eff.r ?? 5, eff.t ?? 8, eff.heal ?? 0)
        this.toast(eff.heal ? '🌫️ 疗愈烟幕展开：烟中持续回血' : '🌫️ 烟幕展开：封锁视线', 'cyan')
        break
      case 'recon': {
        this.revealT = Math.max(this.revealT, eff.t ?? 6)
        let n = 0
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          if (Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) <= (eff.r ?? 45)) { e.markedT = Math.max(e.markedT, eff.t ?? 6); n++ }
        }
        this.toast(`🏹 侦察箭脉冲：敌人位置已标记（M），${n} 个目标被锁定`, 'cyan')
        break
      }
      case 'field': {
        const ring = new THREE.Mesh(new THREE.RingGeometry((eff.r ?? 3) - 0.3, eff.r ?? 3, 24),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.7, side: THREE.DoubleSide }))
        ring.rotation.x = -Math.PI / 2
        ring.position.set(p.x, this.groundHeightAt(p.x, p.z, p.y) + 0.12, p.z)
        this.world.scene.add(ring)
        this.fields.push({ x: p.x, z: p.z, r: eff.r ?? 3, t: eff.t ?? 5, dps: eff.dps ?? 14, tick: 0, mesh: ring })
        this.toast('⚡ 电场展开：范围内敌人持续受创', 'cyan')
        break
      }
      case 'blind': {
        let n = 0
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          if (Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) <= (eff.r ?? 4)) { e.stunT = Math.max(e.stunT, eff.t ?? 3); n++ }
        }
        this.toast(n > 0 ? `🔪 命中！${n} 个敌人瘫痪` : '🔪 落点没有敌人', n > 0 ? 'cyan' : 'white')
        break
      }
    }
  }

  /** 干员技能：V 战术技 / G 伤害技 / X 大招（对齐三角洲行动键位手感） */
  private castSkill(slot: 'v' | 'g' | 'x') {
    if (uiState.phase !== 'playing' || this.hp <= 0) return
    if (this.bossPlay) {
      // 扮演德穆兰：V/Q = 威胁显像（G 为遥控战车、T 为爆破车，不在此处理）
      if (slot !== 'v') return
      if (this.skillCdT > 0) { this.toast(`威胁显像冷却中 ${Math.ceil(this.skillCdT)}s`, 'white'); return }
      this.skillCdT = 40
      uiState.skillCd = 40
      this.revealT = 20
      this.rallyT = 20
      this.toast('📡 威胁显像启动：20 秒内敌人全部标记在地图上（M）', 'cyan')
      notify()
      return
    }
    const op = this.currentOp()
    const a = effSkill(op, slot, this.opLv())
    if (this.cds[slot] > 0) { this.toast(`${a.icon} ${a.name} 冷却中 ${Math.ceil(this.cds[slot])}s`, 'white'); return }
    this.cds[slot] = a.cd
    uiState.skillCd = this.cds.v
    uiState.skillCdG = this.cds.g
    uiState.skillCdX = this.cds.x
    uiState.skillActive = a.mech
    const fwd = { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) }
    const keyName = slot === 'v' ? 'V' : slot === 'g' ? 'G' : 'X'
    switch (a.mech) {
      case 'dash': {
        // 位移冲刺：count>0 为持盾冲锋（正面减伤 80%，停止时范围重击+击倒），否则为战术滑铲
        const dist = a.power ?? 8
        const isShieldRush = (a.count ?? 0) > 0
        this.dash = {
          dx: fwd.x, dz: fwd.z, speed: dist / 0.45, left: dist,
          stunR: a.radius ?? 2.5, stunT: a.dur ?? 2.5,
          aoeDmg: a.count ?? 0, aoeR: 5, frontReduce: isShieldRush ? 0.8 : 0,
        }
        this.toast(isShieldRush ? '🛡️ 盾式破障器：冲锋！撞到一切都会停下来重击' : '🛹 战术滑铲：外骨骼全速推进！', 'cyan')
        break
      }
      case 'overdrive':
        this.overdriveT = a.dur ?? 6
        this.overdriveMul = a.power ?? 0.35
        this.toast(`🦿 动力外骨骼超载：${a.dur ?? 6} 秒移速爆发，击杀回血续时`, 'cyan')
        break
      case 'triShot':
        for (let i = 0; i < (a.count ?? 3); i++) {
          this.launchShot({ type: 'explode', dmg: a.power ?? 45, r: a.radius ?? 3 },
            { speed: 19 + i * 2.5, up: 3 + i * 0.8, color: 0xff7a3c, spread: 0.06 })
        }
        this.toast(`💥 三联装手炮：${a.count ?? 3} 枚榴弹出膛！`, 'cyan')
        break
      case 'healDart':
        this.launchShot({ type: 'smoke', r: a.radius ?? 4, t: a.dur ?? 6, heal: a.power ?? 10 }, { speed: 16, color: 0x7ce8a8, size: 0.18 })
        this.toast('🎯 激素弹发射：落点将生成治疗雾', 'cyan')
        break
      case 'healSmoke':
        this.launchShot({ type: 'smoke', r: a.radius ?? 6, t: a.dur ?? 10, heal: a.power ?? 4 }, { speed: 14, color: 0x9adfbc })
        break
      case 'heal': {
        if (this.hp >= uiState.maxHp) {
          this.toast('生命值已满', 'white')
          this.cds[slot] = 5
          uiState.skillCd = this.cds.v; uiState.skillCdG = this.cds.g; uiState.skillCdX = this.cds.x
          break
        }
        this.hp = Math.min(uiState.maxHp, this.hp + (a.power ?? 55))
        uiState.hp = this.hp
        this.skillHotT = 5
        this.skillHotRate = 5
        this.toast(`❤️ 战地急救 +${a.power ?? 55} HP，持续恢复中`, 'green')
        break
      }
      case 'reconArrow':
        this.launchShot({ type: 'recon', t: a.dur ?? 6, r: a.radius ?? 45 }, { speed: 26, up: 2, color: 0x67e8f9, size: 0.15 })
        this.toast('🏹 侦察箭射出：落点将触发脉冲扫描', 'cyan')
        break
      case 'shockArrow':
        this.launchShot({ type: 'field', r: a.radius ?? 3, t: a.dur ?? 5, dps: a.power ?? 14 }, { speed: 24, up: 2, color: 0xfacc15, size: 0.15 })
        this.toast('⚡ 电击箭射出：落点将展开电场', 'cyan')
        break
      case 'reveal':
        this.revealT = a.dur ?? 12
        this.toast('📡 广域骇入启动，敌人位置已标记在地图上（M）', 'cyan')
        break
      case 'shield':
        this.shieldT = a.dur ?? 6
        this.shieldReduce = a.power ?? 0.7
        this.toast(`🛡️ 防爆盾举起：${a.dur ?? 6} 秒正面减伤 ${Math.round((a.power ?? 0.7) * 100)}%`, 'cyan')
        break
      case 'shieldBash': {
        let n = 0
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          const dx = e.group.position.x - this.pos.x, dz = e.group.position.z - this.pos.z
          const dist = Math.hypot(dx, dz)
          if (dist <= (a.radius ?? 3.5) && (dx * fwd.x + dz * fwd.z) / (dist || 1) > 0.5) {
            e.stunT = Math.max(e.stunT, a.dur ?? 1.5)
            e.group.position.x += (dx / (dist || 1)) * 3
            e.group.position.z += (dz / (dist || 1)) * 3
            const killed = this.enemies.damage(e, (a.power ?? 60) * (e.markedT > 0 ? 1 + this.markBonus : 1))
            n++
            if (killed) this.onEnemyKilled(e); else this.checkBossFrenzy(e)
          }
        }
        this.recoilT = 1
        this.toast(n > 0 ? `💢 震荡盾击命中 ${n} 个敌人！` : '💢 盾击挥空', n > 0 ? 'cyan' : 'white')
        break
      }
      case 'armor':
        this.armorT = a.dur ?? 8
        this.armorPower = a.power ?? 0.6
        this.toast(`🏰 重装堡垒启动，${a.dur ?? 8} 秒减伤 ${Math.round((a.power ?? 0.6) * 100)}%`, 'cyan')
        break
      case 'blindKnife':
        this.launchShot({ type: 'blind', r: a.radius ?? 4, t: a.dur ?? 3 }, { speed: 24, up: 2, color: 0xa78bfa, size: 0.14 })
        this.toast('🔪 飞刀掷出！', 'cyan')
        break
      case 'jam': {
        let n = 0
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          if (e.group.position.distanceTo(this.pos) <= (a.radius ?? 20)) { e.markedT = Math.max(e.markedT, a.dur ?? 6); n++ }
        }
        this.markBonus = Math.max(this.markBonus, a.power ?? 0.25)
        this.toast(n > 0 ? `📵 信号扰乱：${n} 个敌人被标记（受伤 +${Math.round((a.power ?? 0.25) * 100)}%）` : '📵 范围内没有敌人', n > 0 ? 'cyan' : 'white')
        break
      }
      case 'invis':
        this.invisT = a.dur ?? 8
        this.toast('👻 光学迷彩启动，敌人看不到你了', 'cyan')
        break
      case 'magnetBomb':
        this.launchShot({ type: 'explode', dmg: a.power ?? 100, r: a.radius ?? 5 }, { speed: 15, fuse: 1.5, color: 0xff5a3c })
        this.toast('🧲 磁吸炸弹掷出：自动吸附最近目标', 'cyan')
        break
      case 'grenade':
        this.launchShot({ type: 'explode', dmg: a.power ?? 85, r: a.radius ?? 4, stun: a.dur ?? 2 }, { speed: 17, fuse: 2, color: 0xffb03c })
        this.toast('🧨 高爆手雷掷出！', 'cyan')
        break
      case 'multiCharge':
        for (let i = 0; i < (a.count ?? 3); i++) {
          this.launchShot({ type: 'explode', dmg: a.power ?? 90, r: a.radius ?? 5 },
            { speed: 13 + i * 2, up: 4 + i, fuse: 1.2 + i * 0.4, color: 0xff5a3c, spread: 0.1 })
        }
        this.toast(`☄️ 连环爆破：${a.count ?? 3} 个炸药包掷出！`, 'red')
        break
      case 'charge':
        this.launchShot({ type: 'explode', dmg: a.power ?? 90, r: a.radius ?? 5 }, { speed: 13, fuse: 1.5, color: 0xff5a3c })
        break
      case 'ringSmoke': {
        const n = 8, rr = a.radius ?? 5.5
        for (let i = 0; i < n; i++) {
          const ang = (Math.PI * 2 * i) / n
          this.spawnSkillSmoke(this.pos.x + Math.cos(ang) * rr, this.pos.z + Math.sin(ang) * rr, 2.4, a.dur ?? 10, 0)
        }
        this.toast('🌀 环形烟幕展开：你在烟芯，外部视野全遮蔽', 'cyan')
        break
      }
      case 'smoke':
        this.launchShot({ type: 'smoke', r: a.radius ?? 6, t: a.dur ?? 10, heal: 0 }, { speed: 14, color: 0xb8bcc2 })
        break
      case 'mark': {
        let n = 0
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          if (e.group.position.distanceTo(this.pos) <= (a.radius ?? 30)) { e.markedT = Math.max(e.markedT, a.dur ?? 8); n++ }
        }
        this.markBonus = Math.max(this.markBonus, a.power ?? 0.35)
        this.toast(n > 0 ? `🔴 死亡标记！${n} 个敌人受伤 +${Math.round((a.power ?? 0.35) * 100)}%` : '🔴 范围内没有敌人', n > 0 ? 'cyan' : 'white')
        break
      }
      case 'rally':
        this.rallyT = a.dur ?? 8
        this.toast('💉 神经振奋剂注入：移速/换弹/射速全面提升', 'cyan')
        break
      case 'stim': {
        this.skillHotT = a.dur ?? 12
        this.skillHotRate = 3
        for (const e of this.enemies.enemies) if (!e.dead) e.markedT = Math.max(e.markedT, a.dur ?? 12)
        this.markBonus = Math.max(this.markBonus, a.power ?? 0.2)
        this.toast('📣 决死号令！全场敌人受伤加深，自身持续恢复', 'cyan')
        break
      }
      case 'hunter': {
        this.hunterT = a.dur ?? 12
        for (const e of this.enemies.enemies) if (!e.dead) e.markedT = Math.max(e.markedT, a.dur ?? 12)
        this.markBonus = Math.max(this.markBonus, a.power ?? 0.25)
        this.toast('🏹 猎手时刻：全场锁定，击杀回血', 'cyan')
        break
      }
      default:
        this.toast(`[${keyName}] ${a.name} 尚未实装`, 'white')
        break
    }
    try { sfx.hit() } catch { /* 忽略 */ }
    notify()
  }

  // ================= 初始装备 =================
  private giveStarterGear(withLoadout = false) {
    autoPlace(this.backpack, makeItem('m_bandage', 2))
    autoPlace(this.backpack, makeItem('m_medkit', 1))
    autoPlace(this.backpack, makeItem('a_ammo', 2))
    // 战前配装选择的护甲/头盔：从仓库取出装备
    if (withLoadout) {
      const stash = loadStash()
      for (const kind of ['vest', 'helmet'] as const) {
        const defId = uiState.gearDefs[kind]
        if (!defId) continue
        const placed = stash.placed.find(p => p.item.defId === defId)
        if (!placed) continue
        const removed = removeItem(stash, placed.item.uid)!
        if (removed.item.dur == null) removed.item.dur = defOf(removed.item).durability ?? 50
        if (kind === 'vest') this.vest = removed.item; else this.helmet = removed.item
      }
      // 战术装备：从仓库取出带入局内（用了就没，未使用则在结算时返还）
      if (uiState.tacticalDef) {
        const placed = stash.placed.find(p => p.item.defId === uiState.tacticalDef)
        if (placed) {
          removeItem(stash, placed.item.uid)
          this.tacBrought = true
        } else {
          uiState.tacticalDef = null // 仓库已没有，清空选择
          localStorage.removeItem('mojin_tactical')
        }
      }
      saveStash(stash)
      uiState.stash = stash
      this.syncGearUI()
    }
    // 战前配装：把在仓库里勾选「携带」的物资移入开局背包（只在真正开局时执行，构造函数里不能搬，否则物品会丢）
    if (withLoadout && uiState.carryDefs.length) {
      const stash = loadStash()
      const remain: string[] = []
      let moved = 0
      for (const defId of uiState.carryDefs) {
        const placed = stash.placed.find(p => p.item.defId === defId)
        if (!placed) continue // 仓库里已经没有了（卖掉/遗失），跳过
        const removed = removeItem(stash, placed.item.uid)!
        if (autoPlace(this.backpack, removed.item)) moved++
        else placeAt(stash, removed.item, placed.x, placed.y) // 背包放不下就留仓库
        remain.push(defId)
      }
      saveStash(stash)
      if (moved > 0) this.toast(`已携带 ${moved} 件仓库物资`, 'cyan')
      // 清理仓库里已不存在的勾选
      uiState.carryDefs = remain
      localStorage.setItem('mojin_loadout', JSON.stringify(remain))
    }
    this.syncGrids()
  }

  // ================= 视角模型 =================
  private buildViewmodel() {
    if (this.viewmodel) this.camera.remove(this.viewmodel)
    const g = new THREE.Group()
    const d = this.gunDef

    if (d.melee) {
      // ===== 匕首模型：刀刃 + 护手 + 握柄 =====
      const knifeSkin = equippedSkin('knife')
      const bladeMat = new THREE.MeshStandardMaterial({ color: knifeSkin?.main ?? 0xc8cfd8, roughness: 0.25, metalness: 0.9,
        emissive: knifeSkin?.emissive ?? 0x000000, emissiveIntensity: knifeSkin?.emissiveIntensity ?? 0 })
      const dark = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.6, metalness: 0.4 })
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, d.barrelLen), bladeMat)
      blade.position.set(0, 0.02, -d.barrelLen / 2 - 0.06)
      g.add(blade)
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 4), bladeMat)
      tip.rotation.x = -Math.PI / 2
      tip.rotation.y = Math.PI / 4
      tip.scale.set(1.1, 1, 2.2)
      tip.position.set(0, 0.02, -d.barrelLen - 0.1)
      g.add(tip)
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.03), dark)
      guard.position.set(0, 0.02, -0.05)
      g.add(guard)
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.16), dark)
      handle.position.set(0, 0, 0.05)
      g.add(handle)
      g.traverse(o => { o.frustumCulled = false })
      this.viewmodel = g
      this.camera.add(this.viewmodel)
      this.world.scene.add(this.camera)
      if (!this.muzzleFlash) {
        this.muzzleFlash = new THREE.PointLight(0xffaa33, 0, 8)
        this.camera.add(this.muzzleFlash)
      }
      this.muzzleFlash.intensity = 0
      this.positionViewmodel(0)
      return
    }

    const main = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.55, metalness: 0.45 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.5, metalness: 0.5 })

    // 枪身
    const body = new THREE.Mesh(new THREE.BoxGeometry(d.bulky, d.bulky * 1.6, d.barrelLen * 0.75), main)
    body.position.set(0, 0, -d.barrelLen * 0.3)
    g.add(body)
    // 枪管
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(d.bulky * 0.35, d.bulky * 0.35, d.barrelLen, 10), dark)
    barrel.rotation.x = Math.PI / 2
    barrel.position.set(0, d.bulky * 0.35, -d.barrelLen * 0.75 - d.barrelLen / 2)
    g.add(barrel)
    // 弹匣
    const magW = d.mag > 50 ? 0.12 : 0.05
    const magM = new THREE.Mesh(new THREE.BoxGeometry(magW, 0.18, 0.09), dark)
    magM.position.set(0, -d.bulky * 1.2, -d.barrelLen * 0.25)
    magM.rotation.x = 0.15
    g.add(magM)
    // 枪托
    const stock = new THREE.Mesh(new THREE.BoxGeometry(d.bulky * 0.8, d.bulky * 1.2, 0.16), main)
    stock.position.set(0, -d.bulky * 0.2, 0.16)
    g.add(stock)
    // 瞄具
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.06), dark)
    sight.position.set(0, d.bulky * 1.1, -d.barrelLen * 0.35)
    g.add(sight)
    if (d.zoom >= 2) {
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10), dark)
      scope.rotation.x = Math.PI / 2
      scope.position.set(0, d.bulky * 1.3, -d.barrelLen * 0.4)
      g.add(scope)
    }
    // 握把
    const grip = new THREE.Mesh(new THREE.BoxGeometry(d.bulky * 0.7, 0.12, 0.05), dark)
    grip.position.set(0, -d.bulky * 1.1, 0.02)
    grip.rotation.x = 0.4
    g.add(grip)

    // 稀有度发光描边（高稀有度枪身泛光）
    const idx = RARITY_ORDER.indexOf(this.gunRarity)
    if (idx >= 2) {
      main.emissive = new THREE.Color(RARITY_INFO[this.gunRarity].color)
      main.emissiveIntensity = 0.08 + idx * 0.04
    }
    // 枪皮：覆盖配色与发光（皮肤优先于稀有度泛光）
    const skin = equippedSkin(d.id)
    if (skin) {
      main.color.setHex(skin.main)
      if (skin.accent) dark.color.setHex(skin.accent)
      if (skin.emissive) {
        main.emissive = new THREE.Color(skin.emissive)
        main.emissiveIntensity = skin.emissiveIntensity ?? 0.3
      }
    }

    g.traverse(o => { o.frustumCulled = false })
    this.viewmodel = g
    this.camera.add(this.viewmodel)
    this.world.scene.add(this.camera)

    if (!this.muzzleFlash) {
      this.muzzleFlash = new THREE.PointLight(0xffaa33, 0, 8)
      this.camera.add(this.muzzleFlash)
    }
    this.muzzleFlash.position.set(0, 0, -d.barrelLen - 0.4)
    this.positionViewmodel(0)
  }

  private positionViewmodel(dt: number) {
    const g = this.viewmodel
    const adsPos = new THREE.Vector3(0, -0.145, -0.35)
    const hipPos = new THREE.Vector3(0.22, -0.2, -0.45)
    const target = this.ads ? adsPos : hipPos
    // 走路摆动
    if ((this.keys.size > 0 || this.mMove.x !== 0 || this.mMove.y !== 0) && !this.ads) {
      this.bobT += dt * (this.sprinting ? 11 : 7)
      target.x += Math.sin(this.bobT) * 0.012
      target.y += Math.abs(Math.cos(this.bobT)) * 0.012
    }
    g.position.lerp(target, Math.min(1, dt * (this.ads ? 14 : 8)))
    // 后坐力恢复
    this.recoilT = Math.max(0, this.recoilT - dt * 6)
    this.swingT = Math.max(0, this.swingT - dt * 3.2)
    const kick = this.recoilT * this.recoilT
    g.position.z += kick * 0.12
    g.rotation.x = kick * 0.35
    // 换弹下沉
    if (this.reloading) {
      const p = 1 - Math.abs((this.reloadEnd - performance.now()) / this.gunDef.reloadTime * 2 - 1)
      g.position.y -= p * 0.22
      g.rotation.x -= p * 0.8
    }
    g.rotation.z = this.ads ? 0 : 0.03
    // 匕首挥砍动画（横斩）
    if (this.swingT > 0) {
      const s = Math.sin((1 - this.swingT) * Math.PI)
      g.rotation.z -= s * 1.0
      g.rotation.x -= s * 0.35
      g.position.x -= s * 0.12
      g.position.y += s * 0.03
    }
  }

  // ================= 射击 =================
  private gunDamageMult() { return 1 + RARITY_ORDER.indexOf(this.gunRarity) * 0.13 }

  private tryShoot() {
    if (this.reloading || uiState.phase !== 'playing' || uiState.invOpen || this.fishing) return
    if (this.vehicle) { this.vehicleFire(); return }
    const now = performance.now()
    if (now - this.lastShot < this.gunDef.fireInterval * (this.rallyT > 0 ? 0.85 : 1)) return
    if (this.gunDef.melee) { this.lastShot = now; this.meleeAttack(); return }
    if (this.mag <= 0) {
      if (uiState.creator) this.mag = this.effGun().mag
      else { this.startReload(); return }
    }
    this.lastShot = now
    if (!uiState.creator) this.mag--
    const eff = this.effGun()
    this.recoilT = Math.min(1, this.recoilT + 0.5)
    this.pitch += eff.recoil * (this.ads ? 0.55 : 1)
    this.yaw += (Math.random() - 0.5) * eff.recoil * 0.4
    this.muzzleFlash.intensity = 3
    sfx.shot(this.gunDef.damage > 60 || this.gunDef.pellets > 1)
    // 枪声惊动附近敌人：警觉/搜索状态机（消音器大幅缩小半径）
    this.enemies.alertAt(this.pos, eff.alert, this.pos.y - EYE)

    const dir = new THREE.Vector3()
    for (let p = 0; p < this.gunDef.pellets; p++) {
      this.camera.getWorldDirection(dir)
      const spread = eff.spread * (this.ads ? 0.35 : eff.hipMul)
      dir.x += (Math.random() - 0.5) * spread * 2
      dir.y += (Math.random() - 0.5) * spread * 2
      dir.z += (Math.random() - 0.5) * spread * 2
      dir.normalize()
      this.firePellet(dir)
    }
    this.syncGunUI()
  }

  /** 匕首挥砍：近距离扇形判定（精确射线可爆头），会被掩体挡住 */
  private meleeAttack() {
    this.swingT = 1
    this.recoilT = Math.min(1, this.recoilT + 0.35)
    sfx.swing()
    const dir = new THREE.Vector3()
    this.camera.getWorldDirection(dir)
    const origin = this.camera.position.clone()
    const range = this.gunDef.range
    // 掩体遮挡
    const rc = new THREE.Raycaster(origin, dir, 0, range)
    const oHits = rc.intersectObjects(this.world.obstacleMeshes, false)
    const oDist = oHits.length ? oHits[0].distance : Infinity

    // 精确射线：瞄得准可爆头
    const eHit = this.enemies.raycast(origin, dir, range)
    if (eHit && eHit.point.distanceTo(origin) < oDist) {
      const dmg = this.gunDef.damage * (eHit.isHead ? this.gunDef.headMult : 1) * (eHit.enemy.markedT > 0 ? 1 + this.markBonus : 1)
      if (eHit.enemy.name.includes('押运护卫')) this.alertAllEnemies() // 袭击押运护卫：惊动全图
      if (this.bossPlay) eHit.enemy.markedT = 3 // 扮演德穆兰：弱点分析——命中目标受伤加深
      const killed = this.enemies.damage(eHit.enemy, dmg)
      if (!killed) this.checkBossFrenzy(eHit.enemy)
      uiState.hitMarker = performance.now()
      sfx.hit()
      this.spawnSpark(eHit.point, 0xff7a5a)
      if (killed) this.onEnemyKilled(eHit.enemy)
      return
    }
    // 命中敌方载具（大战场）
    if (this.enemyVehicles.length) {
      const vHit = this.raycastEnemyVehicles(origin, dir, Math.min(oDist, range))
      if (vHit) {
        this.spawnSpark(vHit.point, 0xffd28a)
        uiState.hitMarker = performance.now()
        sfx.hit()
        this.damageVehicle(vHit.v, this.gunDef.damage, true)
        return
      }
    }
    // 宽容扇形：正前方近距离内的最近敌人（平视也能砍中躯干）
    let best: Enemy | null = null
    let bestAlong = Infinity
    for (const e of this.enemies.enemies) {
      if (e.dead) continue
      const toE = e.group.position.clone()
      toE.y = 1.2
      toE.sub(origin)
      const along = toE.dot(dir)
      if (along < 0 || along > range + 0.4 || along > oDist) continue
      const perp = Math.sqrt(Math.max(0, toE.lengthSq() - along * along))
      if (perp < 0.75 && along < bestAlong) { best = e; bestAlong = along }
    }
    if (best) {
      const dmg = this.gunDef.damage * (best.markedT > 0 ? 1 + this.markBonus : 1)
      if (this.bossPlay) best.markedT = 3 // 扮演德穆兰：弱点分析
      const killed = this.enemies.damage(best, dmg)
      if (!killed) this.checkBossFrenzy(best)
      uiState.hitMarker = performance.now()
      sfx.hit()
      const at = best.group.position.clone(); at.y = 1.3
      this.spawnSpark(at, 0xff7a5a)
      if (killed) this.onEnemyKilled(best)
    } else if (oHits.length) {
      this.spawnSpark(oHits[0].point, 0xcccccc)
    }
  }

  private firePellet(dir: THREE.Vector3) {
    const origin = this.camera.position.clone()
    const range = this.gunDef.range
    // 敌人命中
    const eHit = this.enemies.raycast(origin, dir, range)
    // 障碍命中
    const rc = new THREE.Raycaster(origin, dir, 0, range)
    const oHits = rc.intersectObjects(this.world.obstacleMeshes, false)
    const oDist = oHits.length ? oHits[0].distance : Infinity
    // 联机对战：命中远程玩家判定（多人乱斗：对所有存活对手做射线检测，取最近）
    let vsDist = Infinity
    let vsPoint: THREE.Vector3 | null = null
    let vsTargetId: string | null = null
    let vsTargetMesh: THREE.Group | null = null
    if (this.vs?.mode === 'pvp' && !this.vsOver) {
      for (const [pid, actor] of this.vsActors) {
        const r = this.vsRemotes.get(pid)
        if (!r || r.dead) continue
        const vrc = new THREE.Raycaster(origin, dir, 0, range)
        const vHits = vrc.intersectObject(actor.mesh, true)
        if (vHits.length && vHits[0].distance < vsDist) {
          vsDist = vHits[0].distance; vsPoint = vHits[0].point; vsTargetId = pid; vsTargetMesh = actor.mesh
        }
      }
    }

    let end: THREE.Vector3
    if (vsPoint && vsTargetId && vsTargetMesh && vsDist < oDist && (!eHit || vsDist < eHit.point.distanceTo(origin))) {
      // 命中对手：上报伤害事件（对方客户端扣血）
      end = vsPoint
      const zone = vsPoint.y - vsTargetMesh.position.y > 1.3 ? 'head' : 'body'
      const dmg = this.gunDef.damage * this.gunDamageMult() * this.magDmgMul * (zone === 'head' ? this.gunDef.headMult : 1)
      vsClient.versus.hit.mutate({ roomId: this.vs!.roomId, playerId: this.vs!.playerId, targetId: vsTargetId, dmg }).catch(() => undefined)
      uiState.hitMarker = performance.now()
      if (zone === 'head') sfx.headshot(); else sfx.hit()
      this.spawnSpark(end, 0xffd28a)
      this.spawnDmgNum(end, dmg, zone)
    } else if (eHit && eHit.point.distanceTo(origin) < oDist) {
      end = eHit.point
      const zone = eHit.zone
      const zoneMul = zone === 'head' ? this.gunDef.headMult : zone === 'limb' ? 0.7 : 1
      let dmg = this.gunDef.damage * this.gunDamageMult() * this.magDmgMul * zoneMul * (eHit.enemy.markedT > 0 ? 1 + this.markBonus : 1)
      // 穿透 vs 护甲：弹级低于护甲等级则减半
      const pierced = this.magTier >= eHit.enemy.armorLv
      if (!pierced) dmg *= 0.55
      if (eHit.enemy.name.includes('押运护卫')) this.alertAllEnemies() // 袭击押运护卫：惊动全图
      if (this.bossPlay) eHit.enemy.markedT = 3 // 扮演德穆兰：弱点分析——命中目标受伤加深
      const killed = this.enemies.damage(eHit.enemy, dmg)
      if (!killed) this.checkBossFrenzy(eHit.enemy)
      uiState.hitMarker = performance.now()
      if (zone === 'head') sfx.headshot(); else sfx.hit()
      this.spawnSpark(end, 0xffd28a)
      this.spawnDmgNum(end, dmg, !pierced ? 'block' : zone)
      if (killed) this.onEnemyKilled(eHit.enemy)
    } else if (oHits.length) {
      end = oHits[0].point
      this.spawnSpark(end, 0xcccccc)
    } else {
      end = origin.clone().add(dir.clone().multiplyScalar(range))
    }
    // 曳光
    const muzzleWorld = new THREE.Vector3(0.22, -0.15, -1)
    this.viewmodel.localToWorld(muzzleWorld.set(0, 0, -this.gunDef.barrelLen))
    this.spawnTracer(muzzleWorld, end, 0xffe0a0)
  }

  /** 物品进背包前的钩子：护甲自动换装 */
  private onItemPicked(item: ItemInstance) {
    if (this.tryAutoEquipGear(item)) return true
    return false
  }

  /** 大坝 Boss 铁爪二阶段：半血狂暴——提速提射速，并吹哨召唤两名护卫 */
  private checkBossFrenzy(e: Enemy) {
    if (e.dead || !e.boss || e.frenzied || e.hp > e.maxHp / 2) return
    if (!e.name.includes('铁爪')) return
    e.frenzied = true
    e.speed *= 1.25
    e.fireGap *= 0.8
    sfx.boom()
    this.toast('⚠️ 铁爪被打怒了！吹哨呼叫护卫增援，攻势更猛！', 'red')
    uiState.killFeed = ['👑 铁爪进入狂暴状态，召唤护卫！', ...uiState.killFeed].slice(0, 4)
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * Math.PI * 2
      const p = e.group.position.clone()
      p.x += Math.cos(a) * 5
      p.z += Math.sin(a) * 5
      p.y = this.groundHeightAt(p.x, p.z, e.group.position.y)
      this.enemies.spawn(p, 2, { kind: i === 0 ? 'heavy' : 'scout', name: '铁爪护卫' })
    }
    notify()
  }

  private onEnemyKilled(e: Enemy, cause?: 'explosive') {
    this.kills++
    // 动力外骨骼：击杀回血并续时；猎手时刻：击杀回血
    if (this.overdriveT > 0) { this.overdriveT += 2; this.hp = Math.min(uiState.maxHp, this.hp + 15); uiState.hp = this.hp }
    if (this.hunterT > 0) { this.hp = Math.min(uiState.maxHp, this.hp + 10); uiState.hp = this.hp }
    // 官方 10/22 公告活动：爆炸物击杀计入「黑潮挑战」（全模式等价镜像）
    if (cause === 'explosive' && warEventActive('heichao')) reportWarKill('explosive')
    // 大战场：狂欢加码（近/远程）+ 钢铁洪流（载具击杀）进度
    if (this.war) {
      if (this.vehicle) reportWarKill('vehicle')
      else if (cause !== 'explosive') {
        const gid = this.gunDef.id
        if (['uzi', 'mp5', 'vector', 's12k', 'm870', 'p92', 'deagle', 'knife'].includes(gid)) reportWarKill('close')
        else if (['sks', 'mini14', 'm24', 'awm', 'm700'].includes(gid)) reportWarKill('far')
        if (gid === 'mini14') reportZmPgKill() // 洲末品枪：Mini14 击杀累计（11/7-11/9）
      }
    }
    // 赛季主题任务：爆炸物击杀
    if (cause === 'explosive' && this.theme.quest.tag === 'explosive' && (this.theme.quest.stat ?? 'themeActions') === 'themeActions') this.themeActions++
    // 赛季主题任务：毒雾区域内击杀
    if (this.theme.quest.tag === 'gas' && (this.theme.quest.stat ?? 'themeActions') === 'themeActions'
      && this.gasZones.some(gz => Math.hypot(e.group.position.x - gz.x, e.group.position.z - gz.z) < gz.r)) this.themeActions++
    if (e.boss) { this.raidBossKills++; uiState.raidLive = { ...uiState.raidLive, bossKills: this.raidBossKills } }
    // 德穆兰档案：航天基地击杀/首领支线
    if (this.world.mapId === 'tower') {
      const r1 = reportDossier(1)
      if (r1.done) this.toast('🎯 德穆兰档案「安全总监的铁腕」完成！', 'cyan')
      if (e.boss) {
        const r2 = reportDossier(2)
        if (r2.done) this.toast('👑 德穆兰档案「哈德森的影子」完成！', 'cyan')
        if (r2.unlockedNow) this.toast('🌠 德穆兰档案：扮演资格已解锁！活动页可前往扮演', 'red')
      }
      if (r1.unlockedNow) this.toast('🌠 德穆兰档案：扮演资格已解锁！活动页可前往扮演', 'red')
    }
    uiState.kills = this.kills
    uiState.killFeed = [`击杀 ${e.name}`, ...uiState.killFeed].slice(0, 4)
    // ===== S11 活动：长弓溪谷击杀联动 =====
    if (this.world.mapId === 'snow') {
      // 钓鱼委托：已接未领竿，累计清理湖边敌人
      if (this.fishSave.acc && !this.fishSave.rod && this.fishSave.kills < FISH_TASK_KILLS) {
        this.fishSave.kills++
        saveFishing(this.fishSave)
        if (this.fishSave.kills >= FISH_TASK_KILLS) this.toast('🎣 委托完成！回冰湖钓点领取钓竿', 'cyan')
        else this.toast(`🎣 垂钓委托进度 ${this.fishSave.kills}/${FISH_TASK_KILLS}`, 'white')
      }
      // 口风琴阶段一：击杀 Boss「雪盲」·白狼，夺回头盔
      if (this.harpSave.stage === 1 && !this.harpSave.helmet && e.name.includes('白狼')) {
        this.harpSave.helmet = true
        saveHarp(this.harpSave)
        this.toast('🎵 夺回了佐拉的头盔！回湖畔木屋复命', 'cyan')
      }
      // 口风琴阶段三：雷达站区域肃清（跨局累积）
      if (this.harpSave.stage === 3 && this.harpSave.purge < PURGE_NEED
        && Math.hypot(e.group.position.x - RADAR_ZONE.x, e.group.position.z - RADAR_ZONE.z) < RADAR_ZONE.r) {
        this.harpSave.purge++
        saveHarp(this.harpSave)
        if (this.harpSave.purge >= PURGE_NEED) this.toast('🎵 雷达站已肃清！回湖畔木屋找佐拉', 'cyan')
        else this.toast(`🎵 雷达站肃清 ${this.harpSave.purge}/${PURGE_NEED}`, 'white')
      }
    }
    if (this.war) {
      this.warStreak++
      if (this.warStreak > this.warBestStreak) this.warBestStreak = this.warStreak
      uiState.warStreak = this.warStreak
      this.scoreUs++
      uiState.warScoreUs = this.scoreUs
      if (this.warStreak % 5 === 0) this.toast(`🔥 ${this.warStreak} 连杀！无人能挡！`, 'cyan')
    }
    sfx.kill()
    // 掉落战利品箱（卡其色 GTI 防护箱）
    const dropPos = e.group.position.clone()
    this.enemies.remove(e)
    const m = buildDeathCrateMesh()
    m.position.set(dropPos.x, dropPos.y + 0.35, dropPos.z)
    m.rotation.y = Math.random() * Math.PI * 2
    this.world.scene.add(m)
    const grid = makeGrid(6, 4)
    if (this.bossPlay) autoPlace(grid, makeItem('v_idtag', 1)) // 扮演德穆兰：击杀干员必掉身份牌
    if (e.boss) {
      // 活动「首领悬赏」：击杀 Boss 额外赏金（自动档按强度浮动）
      const curEv = currentEvent().event
      if (curEv?.id === 'bounty') {
        const bounty = Math.round(1500 * (curEv.power ?? 1))
        uiState.money += bounty
        saveMoney(uiState.money)
        this.toast(`首领悬赏！赏金 +${bounty} 金币`, 'cyan')
      }
      // Boss 专属掉落（低爆率 12%）：掉入战利品箱，需搜出并带出才算收藏
      const drop = BOSS_DROPS.find(d => e.name.includes(d.boss))
      if (drop && Math.random() < BOSS_DROP_RATE) {
        if (autoPlace(grid, makeItem(drop.defId, 1))) {
          this.toast(`👑 Boss 专属掉落：${ITEMS[drop.defId].name}！`, 'red')
          sfx.kill()
        }
      }
      // 官方活动「红运福袋」：Boss 盒子概率产出
      if (activeOfficialLoot().has('luckybag') && Math.random() < 0.5) {
        if (autoPlace(grid, makeItem('ev_luckybag', 1))) this.toast('🧧 Boss 盒子产出：红运福袋！带出到仓库开启', 'red')
      }
      // Boss 战利品：顶级货（必含一把枪）
      autoPlace(grid, rollLootItem(WEAPON_LOOT_POOL, 1.2))
      const n = 3 + Math.floor(Math.random() * 2)
      for (let i = 0; i < n; i++) autoPlace(grid, rollLootItem(LOOT_POOL, 1.8))
    } else if (e.name.includes('精英巡逻兵')) {
      // 精英巡逻队：掉军用物资（航空箱池）
      const nItems = 2 + Math.floor(Math.random() * 2)
      for (let i = 0; i < nItems; i++) autoPlace(grid, rollLootItem(AIR_LOOT_POOL, 0.8))
    } else {
      const nItems = 1 + Math.floor(Math.random() * 3)
      for (let i = 0; i < nItems; i++) {
        const item = rollLootItem(ENEMY_LOOT_POOL, currentEvent().event?.id === 'elite' ? 0.6 : 0.15)
        autoPlace(grid, item)
      }
    }
    // 官方活动「阿萨拉暖冬节」：击败任意阵营特殊兵种有概率搜到暖冬平安果（对应官方）
    if (winterActive() && (e.boss || e.name.includes('精英') || e.name.includes('队长')) && Math.random() < 0.3) {
      autoPlace(grid, makeItem(Math.random() < 0.2 ? 'v_apple_b' : 'v_apple_g', 1))
    }
    this.world.containers.push({
      id: `drop${Date.now()}${Math.random()}`, mesh: m, pos: new THREE.Vector3(dropPos.x, dropPos.y + 0.5, dropPos.z),
      grid, searched: true, title: e.boss ? `${e.name}的战利品` : '战利品', luck: 0, enemyDrop: true,
      tag: e.name.includes('精英巡逻兵') ? 'eliteDrop' : undefined,
    })
  }

  private startReload() {
    if (this.gunDef.melee || this.reloading || this.mag >= this.gunDef.mag) return
    this.reloading = true
    this.reloadEnd = performance.now() + this.effGun().reloadTime * this.opMods.reload * (this.rallyT > 0 ? 0.7 : 1) * (this.weightTier === 3 ? 1.3 : 1) * this.drinkMul('reload')
    sfx.reload()
    uiState.reloading = true
    notify()
  }

  // ================= 子弹等级 =================
  /** 背包里最高级的子弹 */
  private bestAmmo(): { placed: PlacedItem; def: ItemDef } | null {
    let best: { placed: PlacedItem; def: ItemDef } | null = null
    for (const g of [this.backpack, this.safebox]) {
      for (const p of g.placed) {
        const def = defOf(p.item)
        if (def.kind !== 'ammo') continue
        if (!best || (def.pen ?? 1) > (best.def.pen ?? 1)) best = { placed: p, def }
      }
    }
    return best
  }

  /** 换弹完成：消耗 1 发最高级子弹（代表一个弹匣），没有则用免费 1 级弹 */
  private consumeAmmo() {
    const ammo = this.bestAmmo()
    if (ammo) {
      ammo.placed.item.count -= 1
      if (ammo.placed.item.count <= 0) {
        const g = this.backpack.placed.includes(ammo.placed) ? this.backpack : this.safebox
        removeItem(g, ammo.placed.item.uid)
      }
      this.magTier = ammo.def.pen ?? 1
      this.magDmgMul = ammo.def.dmgMul ?? 1
      if (this.magTier >= 4) this.toast(`装填 ${ammo.def.name}`, ammo.def.rarity)
    } else {
      this.magTier = 1
      this.magDmgMul = 1
    }
    uiState.ammoTier = this.magTier
    notify()
  }

  // ================= 伤害数字 =================
  private spawnDmgNum(at: THREE.Vector3, dmg: number, kind: 'head' | 'body' | 'limb' | 'block') {
    const colors = { head: '#ff3b30', body: '#ffffff', limb: '#9ca3af', block: '#60a5fa' }
    const canvas = document.createElement('canvas')
    canvas.width = 128; canvas.height = 48
    const ctx = canvas.getContext('2d')!
    ctx.font = 'bold 30px sans-serif'
    ctx.textAlign = 'center'
    ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 5
    const text = kind === 'block' ? `未穿透 ${Math.round(dmg)}` : `${Math.round(dmg)}`
    ctx.strokeText(text, 64, 34)
    ctx.fillStyle = colors[kind]
    ctx.fillText(text, 64, 34)
    const tex = new THREE.CanvasTexture(canvas)
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }))
    sprite.scale.set(1.2, 0.45, 1)
    sprite.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.35, 0))
    this.world.scene.add(sprite)
    this.dmgNums.push({ sprite, life: 0.7 })
  }

  // ================= 护甲 UI =================
  private syncGearUI() {
    uiState.vest = this.vest ? { defId: this.vest.defId, dur: this.vest.dur ?? 0 } : null
    uiState.helmet = this.helmet ? { defId: this.helmet.defId, dur: this.helmet.dur ?? 0 } : null
    notify()
  }

  /** 局内拾取护甲/头盔：空槽或更高级时自动装备 */
  private tryAutoEquipGear(item: ItemInstance): boolean {
    const def = defOf(item)
    if (def.kind !== 'vest' && def.kind !== 'helmet') return false
    if (item.dur == null) item.dur = def.durability ?? 50
    const cur = def.kind === 'vest' ? this.vest : this.helmet
    const curLv = cur ? (defOf(cur).armorLv ?? 0) : 0
    if ((def.armorLv ?? 0) > curLv) {
      if (cur) {
        // 换下的旧甲放回背包，放不下就放弃自动换装
        if (!autoPlace(def.kind === 'vest' ? this.backpack : this.backpack, cur)) return false
      }
      if (def.kind === 'vest') this.vest = item; else this.helmet = item
      this.toast(`${def.icon} 已装备 ${def.name}（${def.armorLv} 级）`, def.rarity)
      this.syncGearUI()
      return true
    }
    return false
  }

  // ================= 负重系统 =================
  private carriedWeight(): number {
    let w = 0
    for (const g of [this.backpack, this.safebox]) {
      for (const p of g.placed) w += itemWeight(defOf(p.item)) * p.item.count
    }
    for (const gear of [this.vest, this.helmet]) if (gear) w += itemWeight(defOf(gear))
    return w
  }

  private refreshWeight(dt: number) {
    this.weightCheckT -= dt
    if (this.weightCheckT > 0) return
    this.weightCheckT = 0.5
    const w = this.carriedWeight()
    const tier = w >= 26 ? 3 : w >= 18 ? 2 : w >= 10 ? 1 : 0
    if (tier !== this.weightTier) {
      this.weightTier = tier
      const tips = ['', '🎒 中载：行动自如', '🎒 重载：移速 -15%，冲刺减弱', '🎒 超载！无法冲刺，换弹变慢，脚步更重']
      if (tier >= 2) this.toast(tips[tier], tier === 3 ? 'red' : 'white')
    }
    uiState.weight = Math.round(w * 10) / 10
    uiState.weightTier = tier
  }

  /** 负重修正：移速倍率 / 可否冲刺 / 换弹倍率 */
  private weightSpeedMul(): number { return [1, 1, 0.85, 0.7][this.weightTier] }

  // ================= 特效 =================
  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color: number) {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to])
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 })
    const line = new THREE.Line(geo, mat)
    this.world.scene.add(line)
    this.tracers.push({ line, life: 0.08 })
  }

  private spawnSpark(at: THREE.Vector3, color: number) {
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.04, 0.04),
        new THREE.MeshBasicMaterial({ color })
      )
      m.position.copy(at)
      const vel = new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3)
      this.world.scene.add(m)
      this.sparks.push({ mesh: m, life: 0.4, vel })
    }
  }

  // ================= 摸金交互 =================
  private nearestContainer(): Container | null {
    let best: Container | null = null
    let bestD = 3.6
    for (const c of this.world.containers) {
      if (c.hidden) continue // 任务奖励箱：目标完成前不可交互
      const d = c.pos.distanceTo(this.pos)
      if (d < bestD) { bestD = d; best = c }
    }
    return best
  }

  /** 距任务点（水平距离 + 楼层匹配） */
  private missionNear(p: { x: number; z: number; floorY?: number }, r: number) {
    const feet = this.pos.y - EYE
    if (Math.abs(feet - (p.floorY ?? 0)) > 1.4) return false
    return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < r
  }

  /** 赛季剧情·跑图调查点：为当前地图上「已解锁且未完成」的调查任务生成发光标记 */
  private setupScoutSpots() {
    // 清掉上一局的标记
    for (const s of this.scoutSpawns) this.world.scene.remove(s.mesh)
    this.scoutSpawns = []
    this.world.mapMarkers = this.world.mapMarkers.filter(m => !(m.name ?? '').startsWith('❗'))
    uiState.mapMarkers = this.world.mapMarkers

    const season = loadSeason()
    for (const spot of SCOUT_SPOTS) {
      if (spot.mapId !== this.world.mapId) continue
      const q = QUESTS.find(x => x.id === spot.questId)
      if (!q || season.done[q.id] || !phaseUnlocked(season, q.phase)) continue
      const y = spot.floorY ?? this.groundHeightAt(spot.x, spot.z, 0)
      const g = new THREE.Group()
      // 光柱
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.7, 6, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffc14d, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))
      pillar.position.y = 3
      // 顶部旋转菱形
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42),
        new THREE.MeshStandardMaterial({ color: 0xffc14d, emissive: 0xff9a1f, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.4 }))
      gem.position.y = 1.6
      gem.userData.spinScout = true
      g.add(pillar, gem)
      g.position.set(spot.x, y, spot.z)
      this.world.scene.add(g)
      this.scoutSpawns.push({ questId: spot.questId, mesh: g, x: spot.x, z: spot.z, floorY: spot.floorY })
      this.world.mapMarkers.push({ x: spot.x, z: spot.z, kind: 'mission', name: `❗${spot.spotName}` })
    }
    uiState.mapMarkers = this.world.mapMarkers
  }

  private tryInteract() {
    if (this.activeLoot || uiState.ravenOpen) return
    if (this.war && this.vehicleInteract()) return
    // ============ S11 活动：冰湖垂钓 + 守夜人口风琴（长弓溪谷） ============
    if (this.world.mapId === 'snow' && this.world.activity) {
      const act = this.world.activity
      if (act.fishSpots.some(s => Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < 2.8)) { this.interactFishSpot(); return }
      if (Math.hypot(act.hut.x - this.pos.x, act.hut.z - this.pos.z) < 3.2) { this.interactHut(); return }
      if (this.harpSave.stage === 2) {
        for (let i = 0; i < act.pages.length; i++) {
          const pg = act.pages[i]
          if (!pg.mesh.visible) continue
          if (Math.hypot(pg.x - this.pos.x, pg.z - this.pos.z) < 2.4) {
            pg.mesh.visible = false
            if (!this.harpSave.pageIds.includes(i)) this.harpSave.pageIds.push(i)
            this.harpSave.pages = this.harpSave.pageIds.length
            saveHarp(this.harpSave)
            sfx.search()
            if (this.harpSave.pages >= PAGE_NEED) this.toast('🎵 乐谱残页集齐了！回湖畔木屋找佐拉', 'cyan')
            else this.toast(`🎵 拾取乐谱残页（${this.harpSave.pages}/${PAGE_NEED}）`, 'white')
            notify()
            return
          }
        }
      }
    }
    // ============ 官方活动「惊喜渡鸦」：路灯提交 ============
    if (this.ravenActive) {
      const feetY = this.pos.y - EYE
      for (let i = 0; i < this.ravenLamps.length; i++) {
        const l = this.ravenLamps[i]
        if (l.left <= 0) continue
        if (Math.abs(l.floorY - feetY) > 2.5) continue
        if (Math.hypot(l.x - this.pos.x, l.z - this.pos.z) < 2.6) {
          uiState.ravenLamp = { idx: i, left: l.left }
          uiState.ravenOpen = true
          try { document.exitPointerLock() } catch { /* 忽略 */ }
          sfx.search()
          notify()
          return
        }
      }
    }
    // ============ 停电夜主题：配电室恢复照明 ============
    if (this.powerStation && !this.powerStation.on && this.missionNear({ x: this.powerStation.x, z: this.powerStation.z, floorY: this.powerStation.floorY }, 2.6)) {
      this.powerStation.on = true
      const lampMesh = this.powerStation.mesh.children[1] as THREE.Mesh
      (lampMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x2ad66a)
      // 恢复局部照明：全场灯光增强 + 雾距拉远
      this.world.scene.traverse(o => {
        const l = o as THREE.Light
        if (l.isLight) l.intensity *= 3
      })
      const fog = this.world.scene.fog as THREE.Fog | null
      if (fog) { fog.near = Math.max(fog.near, 30); fog.far = Math.max(fog.far, 160) }
      if (this.theme.quest.tag === 'power' && (this.theme.quest.stat ?? 'themeActions') === 'themeActions') this.themeActions++ // 赛季主题任务：合闸送电
      this.toast('💡 配电室已启动！局部照明恢复', 'green')
      sfx.extract()
      notify()
      return
    }
    // ============ 赛季剧情·跑图调查点：抵达现场按 F 调查 ============
    for (let i = 0; i < this.scoutSpawns.length; i++) {
      const s = this.scoutSpawns[i]
      if (this.raidScouts.includes(s.questId)) continue
      if (!this.missionNear({ x: s.x, z: s.z, floorY: s.floorY }, 2.8)) continue
      const spot = SCOUT_SPOTS.find(x => x.questId === s.questId)
      const q = QUESTS.find(x => x.id === s.questId)
      this.raidScouts.push(s.questId)
      if (this.world.mapId === 'tower') {
        const r0 = reportDossier(0)
        if (r0.done) this.toast('🔍 德穆兰档案「星轨偏移」完成！', 'cyan')
        if (r0.unlockedNow) this.toast('🌠 德穆兰档案：扮演资格已解锁！活动页可前往扮演', 'red')
      }
      this.world.scene.remove(s.mesh)
      this.world.mapMarkers = this.world.mapMarkers.filter(m => m.name !== `❗${spot?.spotName ?? ''}`)
      uiState.mapMarkers = this.world.mapMarkers
      uiState.raidLive = { ...uiState.raidLive, scouts: [...this.raidScouts] }
      this.toast(spot?.foundText ?? '调查完成', 'cyan')
      if (q) this.toast(`📕 剧情任务「${q.name}」进度已记录，成功撤离后结算`, 'green')
      sfx.extract()
      notify()
      return
    }
    // ============ 局内专属任务：接取 / 安放炸药 / 启动装置 ============
    const mm = MAP_MISSIONS[this.world.mapId]
    if (mm && !this.missionDone) {
      if (!this.missionAccepted && this.missionNear(mm.acceptPos, 2.6)) {
        this.missionAccepted = true
        uiState.missionAccepted = true
        this.toast(`🎯 已接取任务「${mm.name}」：${mm.desc}`, 'cyan')
        sfx.extract()
        notify()
        return
      }
      if (mm.type !== 'lamps' && this.missionAccepted && !this.missionStarted && this.missionNear(mm.objPos, 2.8)) {
        this.missionStarted = true
        this.missionTimer = mm.holdTime
        if (mm.type === 'breach') {
          this.toast('🧨 炸药已安放，撤离到安全距离！', 'red')
          sfx.reload()
        } else {
          this.toast(`📶 装置已启动，坚守 ${mm.holdTime} 秒！`, 'cyan')
          sfx.extract()
        }
        notify()
        return
      }
      // 长明灯任务：逐一点亮灯座，四座全亮则石门开启
      if (mm.type === 'lamps' && this.missionAccepted && this.world.lampStands) {
        for (const s of this.world.lampStands) {
          if (s.lit) continue
          if (!this.missionNear({ x: s.x, z: s.z, floorY: s.floorY }, 2.2)) continue
          s.lit = true
          s.flame.visible = true
          s.light.intensity = 26
          sfx.search()
          const litN = this.world.lampStands.filter(t => t.lit).length
          if (litN >= this.world.lampStands.length) {
            this.missionDone = true
            uiState.missionDone = true
            uiState.missionTimer = -1
            for (const b of this.world.missionGuides) this.world.scene.remove(b)
            for (const c of this.world.containers) {
              if (!c.hidden) continue
              c.hidden = false
              c.mesh.visible = true
            }
            const w = this.world.missionWall
            if (w) {
              for (const m of w.meshes) this.world.scene.remove(m)
              const ci = this.world.colliders.indexOf(w.aabb)
              if (ci >= 0) this.world.colliders.splice(ci, 1)
            }
            sfx.boom()
            this.recoilT = 1 // 屏幕震动
            this.toast(`🏺 四座长明灯全部点亮，法老墓室的石门轰然开启！成功撤离后 +${mm.reward} 金币`, 'cyan')
          } else {
            this.toast(`🔥 长明灯已点亮（${litN}/${this.world.lampStands.length}）`, 'cyan')
          }
          notify()
          return
        }
      }
    }
    // 附近的锁门优先：刷卡开门
    const feet = this.pos.y - EYE
    for (const d of this.world.doors) {
      if (d.open || !d.lockedBy) continue
      if (Math.abs(feet - d.base) > 2.4) continue
      if (Math.hypot(d.x - this.pos.x, d.z - this.pos.z) < 2.6) {
        if (this.hasCard(d.lockedBy)) {
          d.open = true
          this.raidDoors++
          uiState.raidLive = { ...uiState.raidLive, doors: this.raidDoors }
          sfx.search()
          uiState.toast = `刷${d.lockedName}开门`
          uiState.toastRarity = 'cyan'
          uiState.toastTs = performance.now()
        } else {
          uiState.toast = `需要【${d.lockedName}】——容器里能找到房卡`
          uiState.toastRarity = 'red'
          uiState.toastTs = performance.now()
        }
        notify()
        return
      }
    }
    const c = this.nearestContainer()
    if (!c) return
    if (c.title === '售货机' && !c.searched) {
      if (uiState.money < 300) { this.toast('余额不足——售货机每次 300 金币', 'red'); return }
      uiState.money -= 300
      saveMoney(uiState.money)
      this.toast('🥤 投币 300 金币，售货机出货中……', 'cyan')
    }
    if (c.searched) { this.openLoot(c); return }
    // 开始搜索
    this.searchTarget = c
    this.searchT = 0
    sfx.search()
  }

  /** 冰湖钓点交互：无竿接委托/领竿；有竿抛竿/提竿 */
  private interactFishSpot() {
    if (!this.fishSave.rod) {
      if (!this.fishSave.acc) {
        this.fishSave.acc = true
        this.fishSave.kills = 0
        saveFishing(this.fishSave)
        this.toast(`🎣 接下委托：清理湖边敌人 ${FISH_TASK_KILLS} 个，回来领钓竿`, 'cyan')
      } else if (this.fishSave.kills >= FISH_TASK_KILLS) {
        this.fishSave.rod = true
        saveFishing(this.fishSave)
        sfx.search()
        this.toast('🎣 领到了冰钓竿！在钓点按 F 抛竿垂钓', 'cyan')
      } else {
        this.toast(`🎣 委托进行中：清理湖边敌人 ${this.fishSave.kills}/${FISH_TASK_KILLS}`, 'white')
      }
      notify()
      return
    }
    if (!this.fishing) {
      if (this.raidCatch >= RAID_CATCH_CAP) { this.toast(`🎣 本局渔获已达上限（${RAID_CATCH_CAP}），下局再来`, 'white'); return }
      this.fishing = { phase: 'wait', t: 0, need: 1.8 + Math.random() * 2.8 }
      uiState.fishUI = { phase: 'wait', since: performance.now(), dur: this.fishing.need }
      sfx.castLine()
      notify()
      return
    }
    if (this.fishing.phase === 'bite') {
      const defId = rollFish()
      const item = makeItem(defId, 1)
      if (autoPlace(this.backpack, item)) {
        this.raidCatch++
        this.fishSave.total++
        this.fishSave.dex[defId] = (this.fishSave.dex[defId] || 0) + 1
        saveFishing(this.fishSave)
        this.fishing = null
        uiState.fishUI = null
        const rarity = ITEMS[defId].rarity
        const rare = rarity === 'red' ? 'red' : rarity === 'cyan' || rarity === 'purple' ? 'cyan' : 'white'
        this.toast(`🎣 钓到【${ITEMS[defId].name}】！已放入背包`, rare)
        sfx.catchFish()
        this.syncGrids()
      } else {
        this.fishing = null
        uiState.fishUI = null
        this.toast('🎣 背包满了，鱼儿挣脱溜走了……', 'red')
      }
      notify()
    }
  }

  /** 守夜人木屋交互：佐拉的三段任务链 */
  private interactHut() {
    const s = this.harpSave
    if (s.stage === 0) {
      s.stage = 1
      saveHarp(s)
      this.toast('🎵 佐拉：白狼抢走了我的头盔……帮我夺回来（猎杀Boss「雪盲」·白狼）', 'cyan')
    } else if (s.stage === 1) {
      if (s.helmet) {
        s.stage = 2
        saveHarp(s)
        this.syncPagesVisible()
        this.toast(`🎵 佐拉：乐谱被风撕碎了……帮我找回 ${PAGE_NEED} 张残页（跟着雪原上的金光）`, 'cyan')
      } else {
        this.toast('🎵 佐拉：头盔还在白狼那儿……它常在雷达站南面的雪原游荡', 'white')
      }
    } else if (s.stage === 2) {
      if (s.pages >= PAGE_NEED) {
        s.stage = 3
        saveHarp(s)
        this.toast(`🎵 佐拉：最后一件事——肃清雷达站的武装分子（${PURGE_NEED} 个）`, 'cyan')
      } else {
        this.toast(`🎵 佐拉：残页还没找齐（${s.pages}/${PAGE_NEED}）……跟着金光找`, 'white')
      }
    } else if (s.stage === 3) {
      if (s.purge >= PURGE_NEED) {
        s.stage = 4
        saveHarp(s)
        const stash = loadStash()
        addToStash(stash, [makeItem('v_harmonica', 1)])
        uiState.stash = stash
        uiState.harpOwned = true
        sfx.harmonica()
        this.toast('🎵 佐拉把口风琴交给了你——红色藏品已入仓库，局内按 H 吹奏回血', 'red')
      } else {
        this.toast(`🎵 佐拉：雷达站还没肃清（${s.purge}/${PURGE_NEED}）……小心行事`, 'white')
      }
    } else {
      this.toast('🎵 佐拉：琴声能抚平伤口……累了就回来坐坐', 'white')
    }
    notify()
  }

  /** 同步乐谱残页可见性：阶段二且未拾取的才显示 */
  private syncPagesVisible() {
    const act = this.world.activity
    if (!act) return
    act.pages.forEach((pg, i) => { pg.mesh.visible = this.harpSave.stage === 2 && !this.harpSave.pageIds.includes(i) })
  }

  /** 吹奏口风琴：6 秒缓慢回血（每秒 3 点），冷却 90 秒 */
  private playHarmonica() {
    if (this.harpSave.stage < 4 || uiState.phase !== 'playing') return
    const now = performance.now()
    if (now < this.harpCdUntil) { this.toast(`🎵 口琴冷却中……${Math.ceil((this.harpCdUntil - now) / 1000)}s`, 'white'); return }
    this.harpCdUntil = now + 90_000
    this.harpHealT = 6
    uiState.harpCdUntil = this.harpCdUntil
    sfx.harmonica()
    this.toast('🎵 吹起守夜人的小调……生命缓缓恢复', 'cyan')
    notify()
  }

  // 逐格揭示：各稀有度扫描时长（毫秒），越稀有转得越久
  private static REVEAL_SPIN: Record<string, number> = { white: 250, green: 400, blue: 650, purple: 950, cyan: 1300, red: 1700 }
  private revealAnnounced = new Set<string>()

  private openLoot(c: Container) {
    this.activeLoot = c
    // 首次打开：按格子顺序（从上到下、从左到右）排揭示时间表
    if (!c.reveal) {
      c.reveal = {}
      const sorted = [...c.grid.placed].sort((a, b) => a.y - b.y || a.x - b.x)
      let t = Date.now() + 300
      for (const p of sorted) {
        t += Game.REVEAL_SPIN[p.item.rarity] ?? 500
        c.reveal[p.item.uid] = t
      }
    }
    this.revealAnnounced.clear()
    uiState.lootGrid = c.grid
    uiState.lootTitle = c.title
    uiState.lootReveal = c.reveal
    uiState.invOpen = true
    try { document.exitPointerLock() } catch { /* 忽略 */ }
    this.syncGrids()
  }

  /** 某件战利品是否已揭示 */
  private lootRevealed(uid: string): boolean {
    const t = this.activeLoot?.reveal?.[uid]
    return !t || t <= Date.now()
  }

  private fillContainer(c: Container) {
    // ===== 摸金乐园：官方容器品类池独立分支（不吃常规地图池/高危修正，物资池随官方公告维护） =====
    if (this.world.mapId === 'lootpark') {
      const def = PARK_CONTAINERS.find(d => d.title === c.title)
      if (!def) return
      const loot = rollParkLoot(def)
      for (const item of loot) {
        if (!autoPlace(c.grid, item)) continue
        const jackpot = parkJackpot(item)
        if (jackpot === 'red') {
          this.toast(`🔴 大红出货！${ITEMS[item.defId].name}`, 'red')
          uiState.killFeed = [`🔴 摸出大红：${ITEMS[item.defId].name}`, ...uiState.killFeed].slice(0, 4)
        } else if (jackpot === 'cyan') {
          this.toast(`🟡 大金出货！${ITEMS[item.defId].name}`, 'cyan')
        }
      }
      c.searched = true
      c.reveal = undefined
      this.raidSearches++
      uiState.raidLive = { ...uiState.raidLive, searches: this.raidSearches }
      this.parkRestock.set(c, 8)
      return
    }
    // 活动「狂欢爆率」：所有容器 luck +0.5；「百鸟朝凤」：鸟窝 luck +1.2（黄金鸟蛋概率大增）
    // 自动生成的活动带 power 强度倍率
    const cur = currentEvent().event
    const ev = cur?.id
    const pw = cur?.power ?? 1
    let luck = c.luck + (ev === 'lucky' ? 0.5 * pw : 0) + this.opMods.luck + (uiState.night ? 0.15 : 0) // 夜莺「幸运星」/ 夜战加成
    if (uiState.highRisk) luck += 0.8 // 高危禁区：出货品级整体升一档
    luck += this.theme.mods.luck ?? 0 // 赛季主题：全局爆率修正
    if (c.tag === 'infected') {
      luck += 2 // 感染容器：出货率翻倍
      if (this.sprayBuffT > 0) {
        this.toast('🧴 消毒喷雾起效：免受感染', 'green')
      } else if (uiState.creator) {
        this.toast('🛠️ 创作者模式：感染容器无伤害', 'white')
      } else {
        this.hp -= 12
        uiState.hp = this.hp
        uiState.damageFlash = 1
        sfx.hurt()
        this.toast('☣️ 这个容器被感染了！开箱 -12 HP（消毒喷雾可免疫）', 'red')
        if (this.hp <= 0) { if (this.onPlayerDeath()) return; this.hp = 0; uiState.hp = 0; notify(); this.endRaid(false); return }
      }
    }
    for (const gz of this.gasZones) { if (Math.hypot(c.pos.x - gz.x, c.pos.z - gz.z) < gz.r) { luck += 2; break } } // 毒气区：出货率 ×2
    // 高塔电闸箱：搜它合上电闸，货运电梯启动（全图广播）
    if (c.tag === 'lift_switch' && this.world.lift && !this.world.lift.active) {
      this.world.lift.active = true
      sfx.extract()
      this.toast('🔌 电闸合上！货运电梯启动——全图广播：天台直升机坪撤离点开放（超重拒飞）', 'cyan')
      uiState.killFeed = ['🔌 电闸合上了——高塔货运电梯开始运行！', ...uiState.killFeed].slice(0, 4)
    }
    if (c.title === '鸟窝' && ev === 'nests') luck += 1.2 * pw
    const n = c.title === '保险箱' ? 3 + Math.floor(Math.random() * 3)
      : c.title === '保险柜' ? 2 + Math.floor(Math.random() * 2)   // 高价值低数量
      : c.title === '军用保险库' ? 3 + Math.floor(Math.random() * 2) // 高危专属：量大质优
      : c.title === '售货机' ? 1 + Math.floor(Math.random() * 2)
      : c.title === '弹药箱' ? 2 + Math.floor(Math.random() * 2)   // 子弹 2-3 组
      : 2 + Math.floor(Math.random() * 3)
    const pool = c.title === '武器箱' ? WEAPON_LOOT_POOL : c.title === '鸟窝' ? NEST_LOOT_POOL : c.title === '航空箱' ? AIR_LOOT_POOL
      : c.title === '军用押运车' ? AIR_LOOT_POOL // 武装押运：军用物资
      : c.title === '保险柜' || c.title === '军用保险库' ? VAULT_LOOT_POOL : c.title === '售货机' ? VENDOR_LOOT_POOL : c.title === '弹药箱' ? AMMO_BOX_POOL : LOOT_POOL // 枪只在武器箱/航空箱出，黄金鸟蛋只在鸟窝出
    const redBoost = uiState.highRisk ? 2 : 1 // 高危禁区：红色权重翻倍
    for (let i = 0; i < n; i++) {
      const item = rollLootItem(pool, luck, redBoost)
      autoPlace(c.grid, item)
    }
    // 赛季主题任务统计：按任务标签计数（'*' = 任意战利品容器；售货机/电闸箱/剧情目标不算）
    const qt = this.theme.quest.tag
    if ((this.theme.quest.stat ?? 'themeActions') === 'themeActions' && c.title !== '售货机'
      && c.tag !== 'lift_switch' && c.tag !== 'campObj' && (qt === '*' || c.tag === qt)) this.themeActions++
    if (c.tag === 'convoy') this.alertAllEnemies() // 劫车：军用物资到手，但惊动全图
    if (c.tag === 'campObj' && this.camp && this.campStage === 1) {
      this.campStage = 2
      uiState.campObj = this.camp.stageText[2]
      // 夺取目标：真实品级变卖物，玩家拿出来、撤离成功就进仓库
      autoPlace(c.grid, makeItem(this.camp.targetItem, 1))
      this.toast(`${this.camp.stageText[2]}（夺取目标：${ITEMS[this.camp.targetItem].name}）`, 'cyan')
      sfx.extract()
    }
    // 任何容器都有机会出本图房卡（活动「门禁解禁」掉率翻倍以上，自动档按强度浮动）
    const cardChance = this.world.mapId === 'desert' ? 0.17 : 0.09 // 巴克什房卡更好出（陵寝双门双卡）
    if (Math.random() < (ev === 'cards' ? cardChance + 0.13 * pw : cardChance)) autoPlace(c.grid, rollLootItem(CARD_POOLS[this.world.mapId], luck))
    // 官方活动道具掉落注入（窗口期内全程生效，不随活动轮换）
    const evLoot = activeOfficialLoot()
    if (evLoot.size > 0 && c.title !== '售货机' && c.tag !== 'lift_switch' && c.tag !== 'campObj') {
      if (evLoot.has('drinkMat') && Math.random() < 0.15) autoPlace(c.grid, makeItem(DRINK_MATS[Math.floor(Math.random() * DRINK_MATS.length)], 1))
      if (evLoot.has('luckybag') && Math.random() < 0.1) autoPlace(c.grid, makeItem('ev_luckybag', 1))
      if (evLoot.has('mandelbrick') && Math.random() < 0.04) autoPlace(c.grid, makeItem('ev_mandelbrick', 1))
      // 官方活动「大红砖返场」：全图容器概率刷出大红砖（与曼德尔砖独立刷新、互不冲突）
      if (evLoot.has('bigredbrick') && Math.random() < 0.05) autoPlace(c.grid, makeItem('ev_bigredbrick', 1))
      if (evLoot.has('huaxiaodie') && c.title === '鸟窝' && Math.random() < 0.3) autoPlace(c.grid, makeItem('v_butterfly', 1)) // 花小蝶返场：鸟窝概率掉落
      if (trickActive('landeng') && (c.title === '高级旅行箱' || c.title === '收纳盒') && Math.random() < 0.12) autoPlace(c.grid, makeItem('v_landeng', 1)) // 兰小登返场：野外物资箱概率掉落
      // 官方活动「极星守望」：容器概率产出可组装收集品碎片（德小兰 / 灰鲭鲨）
      if (evLoot.has('jixing') && Math.random() < 0.05) autoPlace(c.grid, makeItem(Math.random() < 0.5 ? 'ev_jx_doll' : 'ev_jx_shark', 1))
      // 官方活动「哈夫克军工配件」：武器箱小概率产出 M700 专属 HVK 配件（对应官方：大武器箱小概率产出）
      if (evLoot.has('hvk') && c.title === '武器箱' && Math.random() < 0.1) autoPlace(c.grid, makeItem(Math.random() < 0.5 ? 'at_hvk_body' : 'at_hvk_gas', 1))
      // 官方活动「影之刃零联动」：烽火地带鸟窝概率掉落联动限定收藏品（对应官方：鸟窝掉落联动限定收藏品）
      if (evLoot.has('yzbl') && c.title === '鸟窝' && Math.random() < 0.28) autoPlace(c.grid, makeItem(Math.random() < 0.35 ? 'v_yzbl_lion' : 'v_yzbl_coin', 1))
      // 官方活动「巴克什阵营对抗」：巴克什容器小概率产出两大阵营顶级信物（对应官方：完成阵营专属行动获三级信物）
      if (evLoot.has('faction') && this.world.mapId === 'desert' && Math.random() < 0.015) autoPlace(c.grid, makeItem(Math.random() < 0.5 ? 'v_charm_asara' : 'v_charm_havk', 1))
      // 官方活动「图灵砖·微光换新」：S12 新版图灵砖全图小概率产出（旧版图灵砖停产，存货仍可开启）
      if (evLoot.has('turing2') && Math.random() < 0.03) autoPlace(c.grid, makeItem('ev_turingbrick2', 1))
      // 官方活动「烽火寻宝」：高级旅行箱/收纳盒概率出「佐小娅」，全图容器低概率出隐藏款「炫彩佐小娅」，航空箱概率出「荣耀WIN2」手机藏品
      if (evLoot.has('xbyhunt')) {
        if ((c.title === '高级旅行箱' || c.title === '收纳盒') && Math.random() < 0.12) autoPlace(c.grid, makeItem('v_zuoxiaoya', 1))
        if (Math.random() < 0.006) autoPlace(c.grid, makeItem('v_zuoxiaoya_dazzle', 1))
        if (c.title === '航空箱' && Math.random() < 0.06) autoPlace(c.grid, makeItem('v_honor_win2', 1))
      }
      // 官方活动「烽火世界杯·赛事中心」：全图容器概率掉落「赛事补给包」，低概率掉落收藏代币「精锐制式装备券」（对应官方：赛事中心任务/助威奖励含补给包与装备券）
      if (evLoot.has('dfi2026')) {
        // 「烽火世界杯·登录助威」（官方 11/19 公告，11/20-11/26）：窗口期掉落加码
        const wcBoost = Date.now() >= Date.parse('2026-11-20T00:00:00+08:00') && Date.now() <= Date.parse('2026-11-26T23:59:59+08:00')
        if (Math.random() < (wcBoost ? 0.09 : 0.05)) autoPlace(c.grid, makeItem('ev_dfi_pack', 1))
        if (Math.random() < (wcBoost ? 0.035 : 0.02)) autoPlace(c.grid, makeItem('v_dfi_ticket', 1))
      }
      // 官方活动「甄选加码·升级」（11/19 公告，11/20-11/26）：武器箱概率产出「随机武器补给包」（对应官方：新增随机武器补给包，可开出 40 种不同改装风格的枪械）
      if (evLoot.has('zhenxuan') && c.title === '武器箱' && Math.random() < 0.22) autoPlace(c.grid, makeItem('ev_randwpn_pack', 1))
      // 官方活动「阿萨拉暖冬节」：全图容器概率开出平安果（普通/优品/珍品三档；极品由集市兑换获得）
      if (evLoot.has('winter')) {
        const ar = Math.random()
        if (ar < 0.09) autoPlace(c.grid, makeItem('v_apple_g', 1))
        else if (ar < 0.125) autoPlace(c.grid, makeItem('v_apple_b', 1))
        else if (ar < 0.14) autoPlace(c.grid, makeItem('v_apple_p', 1))
      }
    }
    // 官方活动「空投夺宝」：夺宝空投开出捣蛋代币，概率掉落炫彩花小蝶
    if (c.tag === 'airdrop' && trickActive('airdrop')) {
      addTrickTokens(2)
      this.toast('🎃 夺宝空投：捣蛋代币 +2', 'cyan')
      if (Math.random() < 0.3) autoPlace(c.grid, makeItem('v_butterfly_dazzle', 1)) // 炫彩花小蝶
    }
    // 官方活动「阿萨拉暖冬节」：暖冬空投仓开出惊喜物资与平安果，附暖冬代币（对应官方：打开暖冬空投仓可获取惊喜物资和平安果）
    if (c.tag === 'airdrop' && winterActive()) {
      autoPlace(c.grid, makeItem(Math.random() < 0.22 ? 'v_apple_b' : 'v_apple_g', 1))
      if (Math.random() < 0.1) autoPlace(c.grid, makeItem('v_apple_p', 1))
      addWinterTokens(2)
      this.toast('🍎 暖冬空投：暖冬代币 +2', 'cyan')
    }
    if (c.title !== '售货机') c.searched = true // 售货机可反复投币
    this.raidSearches++ // 赛季任务统计
    uiState.raidLive = { ...uiState.raidLive, searches: this.raidSearches }
    // 地图专属任务改为任务点接取制（见 tryInteract / tick 中的 mission* 逻辑）
  }

  // ================= 引擎 API =================
  private wireAPI() {
    engine.start = () => this.reset()
    engine.restart = () => this.reset()
    engine.startTutorial = () => {
      uiState.tutorial = true
      uiState.tutorialStep = 0
      uiState.mapId = 'wild'
      localStorage.setItem('mojin_map', 'wild')
      engine.start()
    }

    engine.startCampaign = (levelId) => {
      const lv = findLevel(levelId)
      if (!lv || uiState.phase !== 'menu') return
      uiState.campOpen = false
      uiState.campLevelId = levelId
      uiState.resultOpen = false
      uiState.campResult = null
      localStorage.setItem('mojin_map', lv.mapId)
      uiState.mapId = lv.mapId
      notify()
      // 等地图重建完成后开局
      setTimeout(() => engine.start(), 600)
    }

    engine.vsExit = () => {
      const s = uiState.vsSession
      if (s) vsClient.versus.leave.mutate({ roomId: s.roomId, playerId: s.playerId }).catch(() => undefined)
      uiState.vsSession = null
      uiState.vsEnd = null
      uiState.vsOpp = null
      this.vs = null
      engine.toMenu()
    }

    engine.toMenu = () => {
      try { sfx.windStop() } catch { /* 忽略 */ }
      this.running = false
      this.firing = false
      this.activeLoot = null
      uiState.invOpen = false
      uiState.lootGrid = null
      try { document.exitPointerLock() } catch { /* 忽略 */ }
      uiState.stash = loadStash()
      uiState.phase = 'menu'
      notify()
    }
    engine.closeResult = () => { uiState.resultOpen = false; notify() }
    engine.openStash = () => { uiState.stash = loadStash(); uiState.stashOpen = true; notify() }
    engine.closeStash = () => { uiState.stashOpen = false; notify() }
    engine.stashMove = (uid, x, y) => {
      const stash = uiState.stash
      if (!stash) return
      const placed = findPlaced(stash, uid)
      if (!placed) return
      if (placeAt(stash, placed.item, x, y)) { saveStash(stash); sfx.ui() }
      notify()
    }
    engine.stashClear = () => { uiState.stash = clearStash(); sfx.ui(); notify() }
    engine.sortStash = () => {
      if (!uiState.stash) return
      uiState.stash = sortStash(uiState.stash)
      sfx.ui(); this.toast('🧹 仓库已按品级整理', 'cyan'); notify()
    }
    engine.sellAllValuables = () => {
      if (!uiState.stash) return
      const { n, value } = sellAllValuables(uiState.stash)
      if (n === 0) { this.toast('仓库里没有变卖物', 'white'); return }
      const mult = currentEvent().event?.id === 'goldrush' ? 2 : trickActive('flash') ? 1.25 : 1 // 官方「限时闪购」：出售价 +25%（11/7-11/12）
      uiState.money += value * mult
      saveMoney(uiState.money)
      sfx.sell()
      this.toast(`💰 批量出售 ${n} 件变卖物 +${(value * mult).toLocaleString()} 金币`, 'cyan')
      uiState.stash = { ...uiState.stash }
      notify()
    }
    engine.sellStashItems = (uids) => {
      if (!uiState.stash || !uids.length) return
      const { n, value } = sellManyFromStash(uiState.stash, uids)
      if (n === 0) { this.toast('选中的物品已不在仓库', 'white'); return }
      const mult = currentEvent().event?.id === 'goldrush' ? 2 : trickActive('flash') ? 1.25 : 1 // 「金市上涨」双倍 / 官方「限时闪购」+25%
      uiState.money += value * mult
      saveMoney(uiState.money)
      sfx.sell()
      this.toast(`💰 出售 ${n} 件物品 +${(value * mult).toLocaleString()} 金币${mult > 1 ? `（${mult === 2 ? '金市上涨双倍' : '限时闪购 +25%'}）` : ''}`, 'cyan')
      uiState.stash = { ...uiState.stash }
      notify()
    }
    // ===== 官方活动「阿萨拉暖冬节」：平安果树许愿（挂果回赠暖冬物资 + 暖冬代币） =====
    engine.winterOffer = (uid) => {
      if (!uiState.stash) uiState.stash = loadStash()
      if (!winterActive()) return '暖冬节不在活动窗口内'
      const placed = findPlaced(uiState.stash, uid)
      if (!placed) return null
      const appleId = placed.item.defId as AppleId
      const rule = WINTER_OFFER[appleId]
      if (!rule) return null
      removeItem(uiState.stash, uid)
      saveStash(uiState.stash)
      // 回赠：按平安果品质给出对应稀有度的官方收集品
      const pool = dfCollectibleIds({ rarities: rule.rarities })
      const rewardId = pool[Math.floor(Math.random() * pool.length)]
      const ov = addToStash(uiState.stash, [makeItem(rewardId, 1)])
      const w = recordWinterOffer(appleId)
      let msg = `🍎 平安果树下许愿成功：回赠「${ITEMS[rewardId].name}」+ 暖冬代币 ×${rule.tokens}`
      if (w.soul) {
        addToStash(uiState.stash, [makeItem('v_soul_sword', 1)])
        msg += '　🎊 额外惊喜：《影之刃零》联动返场手办「魂·仗剑天涯」！'
      }
      if (ov > 0) msg += '（仓库已满，回赠未能放入）'
      uiState.stash = { ...uiState.stash }
      sfx.extract()
      notify()
      return msg
    }
    // ===== 官方活动「阿萨拉暖冬节」：平安果集市（低换高 / 极品 1:1 互换） =====
    engine.winterTrade = (id) => {
      if (!uiState.stash) uiState.stash = loadStash()
      if (!winterActive()) return '暖冬节不在活动窗口内'
      const t = WINTER_TRADES.find(x => x.id === id)
      if (!t) return null
      if (countApple(uiState.stash.placed, t.from) < t.need) return `平安果不足：需要 ${t.need} 个「${ITEMS[t.from].name}」`
      let left = t.need
      for (const p of [...uiState.stash.placed]) {
        if (left <= 0) break
        if (p.item.defId !== t.from) continue
        const take = Math.min(p.item.count, left)
        p.item.count -= take
        left -= take
        if (p.item.count <= 0) removeItem(uiState.stash, p.item.uid)
      }
      const ov = addToStash(uiState.stash, [makeItem(t.to, 1)])
      uiState.stash = { ...uiState.stash }
      sfx.ui()
      notify()
      return `🍏 集市兑换成功：${t.need} ×「${ITEMS[t.from].name}」→「${ITEMS[t.to].name}」${ov > 0 ? '（仓库已满，未能放入）' : ''}`
    }
    // ===== 官方「巅峰赛：纵横王权」：领取段位奖励 =====
    engine.claimPinnacle = (id) => {
      const r = claimPinnacleReward(id)
      if (!r) return null
      if (r.gold) { uiState.money += r.gold; saveMoney(uiState.money) }
      if (r.logi) addLogiVouchers(r.logi)
      if (r.cosmetic) grantCosmetic(r.cosmetic)
      sfx.sell()
      notify()
      return r.name
    }
    engine.toggleQuestHud = () => {
      uiState.questHudHide = !uiState.questHudHide
      try { localStorage.setItem('mojin_questhud_hide', uiState.questHudHide ? '1' : '0') } catch { /* 忽略 */ }
      sfx.ui(); notify()
    }
    engine.claimBossReward = () => {
      const got = loadBossDrops()
      if (!BOSS_DROPS.every(d => got[d.defId])) { this.toast('还没有集齐 4 件 Boss 专属战利品', 'white'); return }
      if (localStorage.getItem('mojin_boss_claim') === '1') { this.toast('奖励已领取过', 'white'); return }
      try { localStorage.setItem('mojin_boss_claim', '1') } catch { /* 忽略 */ }
      uiState.money += BOSS_COLLECT_REWARD
      saveMoney(uiState.money)
      sfx.extract()
      this.toast(`🏆 Boss 图鉴集齐！奖励 +${BOSS_COLLECT_REWARD.toLocaleString()} 金币`, 'cyan')
      notify()
    }
    // ===== 交易行 =====
    engine.openMarket = () => { uiState.marketOpen = true; notify() }
    engine.closeMarket = () => { uiState.marketOpen = false; notify() }
    engine.buyItem = (defId) => {
      const good = MARKET_GOODS.flatMap(c => c.goods).find(g => g.defId === defId)
      if (!good) return
      const def = ITEMS[defId]
      // 活动「军火倾销」：交易行半价
      const price = currentEvent().event?.id === 'gunsale' ? Math.round(good.price / 2) : good.price
      if (!uiState.creator && uiState.money < price) { this.toast('金币不足！', 'red'); return }
      const stash = loadStash()
      if (!autoPlace(stash, makeItem(defId, 1))) { this.toast('仓库已满，放不下！', 'red'); return }
      saveStash(stash)
      if (!uiState.creator) {
        uiState.money -= price
        saveMoney(uiState.money)
      }
      uiState.stash = stash // 仓库面板若开着则同步
      sfx.sell()
      this.toast(`已购入 ${def.name}（存入仓库）`, def.rarity)
      notify()
    }
    // ===== 战前配装 =====
    engine.openLoadout = () => { uiState.stash = loadStash(); uiState.loadoutOpen = true; notify() }
    engine.closeLoadout = () => { uiState.loadoutOpen = false; notify() }
    // ===== 赛季通行证 =====
    engine.claimBp = (lv) => {
      const bp = loadBp()
      const r = bpClaim(bp, lv)
      if (!r) return
      uiState.money += r.money
      saveMoney(uiState.money)
      sfx.sell()
      this.toast(`通行证 Lv.${lv}：+${r.money.toLocaleString()} 金币${r.itemName ? ` + ${r.itemName}` : ''}${r.overflow ? '（仓库已满，物资未发放）' : ''}`, 'purple')
      uiState.stash = loadStash()
      notify()
    }
    engine.claimAllBp = () => {
      const bp = loadBp()
      const list = claimable(bp)
      let moneySum = 0
      for (const lv of list) {
        const r = bpClaim(bp, lv)
        if (r) moneySum += r.money
      }
      if (moneySum > 0) {
        uiState.money += moneySum
        saveMoney(uiState.money)
        sfx.sell()
        this.toast(`已领取 ${list.length} 级通行证奖励，共 +${moneySum.toLocaleString()} 金币`, 'purple')
      }
      uiState.stash = loadStash()
      notify()
    }
    // ===== 成就 =====
    engine.claimAch = (id) => {
      const ach = ACHIEVEMENTS.find(a => a.id === id)
      if (!ach) return
      const claimed = loadAchClaimed()
      if (claimed.includes(id)) return
      if (loadStats()[ach.stat] < ach.target) { this.toast('成就尚未达成', 'red'); return }
      claimed.push(id)
      saveAchClaimed(claimed)
      uiState.money += ach.reward
      saveMoney(uiState.money)
      sfx.sell()
      this.toast(`成就「${ach.name}」+${ach.reward.toLocaleString()} 金币`, 'green')
      notify()
    }
    // ===== 求购单 =====
    engine.placeOrder = (defId) => {
      const price = orderPrice(defId)
      if (price == null) { this.toast('该物品不支持求购', 'red'); return }
      if (!uiState.creator && uiState.money < price) { this.toast('金币不足！', 'red'); return }
      const err = placeOrder(defId)
      if (err) { this.toast(err, 'red'); return }
      if (!uiState.creator) {
        uiState.money -= price
        saveMoney(uiState.money)
      }
      sfx.sell()
      this.toast(`已挂求购单：${ITEMS[defId].name}（${price.toLocaleString()} 金币），完成对局后可能到货`, 'cyan')
      notify()
    }
    engine.cancelOrder = (id) => {
      const refund = cancelOrder(id)
      if (refund > 0) {
        uiState.money += refund
        saveMoney(uiState.money)
        this.toast(`已取消求购单，返还 ${refund.toLocaleString()} 金币`, 'white')
      }
      notify()
    }
    engine.claimOrder = (id) => {
      if (!claimOrder(id)) { this.toast('仓库已满，放不下！', 'red'); return }
      sfx.sell()
      this.toast('求购物品已入仓库', 'cyan')
      uiState.stash = loadStash()
      notify()
    }
    engine.sellStashItem = (uid) => {
      if (!uiState.stash) return
      const gained = sellFromStash(uiState.stash, uid)
      if (gained == null) return
      // 活动「金市上涨」：双倍金币；官方「限时闪购」：+25%
      const mult = currentEvent().event?.id === 'goldrush' ? 2 : trickActive('flash') ? 1.25 : 1
      uiState.money += gained * mult
      saveMoney(uiState.money)
      sfx.sell()
      if (mult > 1) this.toast(`金市上涨！双倍金币 +${(gained * mult).toLocaleString()}`, 'cyan')
      notify()
    }
    engine.openStashItem = (uid) => {
      if (!uiState.stash) return null
      const placed = findPlaced(uiState.stash, uid)
      if (!placed) return null
      const def = defOf(placed.item)
      if (!def.openable) return null
      removeItem(uiState.stash, uid)
      let msg = ''
      if (def.openable === 'luckybag') {
        // 红运福袋：金币 5,000-18,000 或随机物资（对应官方：哈夫币/制式券/制造材料）
        if (Math.random() < 0.65) {
          const gold = 5000 + Math.floor(Math.random() * 13001)
          uiState.money += gold
          saveMoney(uiState.money)
          msg = `🧧 红运福袋开出 ${gold.toLocaleString()} 金币！`
        } else {
          const it = rollLootItem(LOOT_POOL, 1.5)
          if (autoPlace(uiState.stash, it)) {
            msg = `🧧 红运福袋开出「${ITEMS[it.defId].name}」！`
          } else {
            const gold = itemValue(defOf(it), it.rarity) * it.count
            uiState.money += gold
            saveMoney(uiState.money)
            msg = `🧧 开出「${ITEMS[it.defId].name}」，仓库已满折现 +${gold.toLocaleString()} 金币`
          }
        }
      } else if (def.openable === 'hongyun') {
        // 红运补给包：金币 4,000-12,000 或随机物资（官方「红运当头」对局奖励，11/7-11/9）
        if (Math.random() < 0.6) {
          const gold = 4000 + Math.floor(Math.random() * 8001)
          uiState.money += gold
          saveMoney(uiState.money)
          msg = `🧰 红运补给包开出 ${gold.toLocaleString()} 金币！`
        } else {
          const it = rollLootItem(LOOT_POOL, 1.3)
          if (autoPlace(uiState.stash, it)) {
            msg = `🧰 红运补给包开出「${ITEMS[it.defId].name}」！`
          } else {
            const gold = itemValue(defOf(it), it.rarity) * it.count
            uiState.money += gold
            saveMoney(uiState.money)
            msg = `🧰 开出「${ITEMS[it.defId].name}」，仓库已满折现 +${gold.toLocaleString()} 金币`
          }
        }
      } else if (def.openable === 'warpack') {
        // 洲末畅玩自选包：金币或哈夫克军工配件
        if (Math.random() < 0.5) {
          const gold = 6000 + Math.floor(Math.random() * 6001)
          uiState.money += gold
          saveMoney(uiState.money)
          msg = `📦 畅玩自选包开出 ${gold.toLocaleString()} 金币！`
        } else {
          const at = Math.random() < 0.5 ? 'at_hvk_body' : 'at_hvk_gas'
          if (autoPlace(uiState.stash, makeItem(at, 1))) {
            msg = `📦 畅玩自选包开出配件「${ITEMS[at].name}」！`
          } else {
            uiState.money += 8000
            saveMoney(uiState.money)
            msg = '📦 仓库已满，自选包折现 +8,000 金币'
          }
        }
      } else if (def.openable === 'hotpotbundle') {
        // 猛火强攻捆绑包：限定皮肤 + 30,000 金币
        const fresh = grantSkin(loadSkins(), 'sk_hotpot')
        uiState.money += 30000
        saveMoney(uiState.money)
        msg = fresh ? '🔥 猛火强攻捆绑包：获得限定皮肤「猛火强攻」+ 30,000 金币！' : '🔥 猛火强攻捆绑包：+30,000 金币（皮肤已拥有）'
      } else if (def.openable === 'turingbrick') {
        // 图灵砖：开出典藏挂饰（等价镜像为收藏外观）或金币（对应官方：图灵砖开典藏挂饰）
        const COS_POOL = ['cos_charm_trickster', 'cos_dogtag_raven', 'cos_avatar_trick', 'cos_spray_gaga']
        const ts = loadTrickster()
        const fresh = COS_POOL.filter(c => !ts.cosmetics.includes(c))
        if (fresh.length && Math.random() < 0.45) {
          const pick = fresh[Math.floor(Math.random() * fresh.length)]
          ts.cosmetics.push(pick)
          saveTrickster(ts)
          msg = `🧩 图灵砖开出典藏挂饰「${COSMETIC_NAMES[pick]}」！（已入收藏）`
        } else {
          const gold = 8000 + Math.floor(Math.random() * 7001)
          uiState.money += gold
          saveMoney(uiState.money)
          msg = `🧩 图灵砖开出 ${gold.toLocaleString()} 金币！`
        }
      } else if (def.openable === 'actionbox') {
        // 行动补给箱：图灵砖或赛季军功卡（等价镜像为金币）（对应官方：行动补给箱抽图灵砖/赛季军功卡）
        if (Math.random() < 0.4) {
          if (autoPlace(uiState.stash, makeItem('ev_turingbrick', 1))) {
            msg = '🎁 行动补给箱开出「图灵砖」×1！'
          } else {
            uiState.money += 16000
            saveMoney(uiState.money)
            msg = '🎁 开出「图灵砖」，仓库已满折现 +16,000 金币'
          }
        } else {
          const gold = 5000 + Math.floor(Math.random() * 5001)
          uiState.money += gold
          saveMoney(uiState.money)
          msg = `🎁 行动补给箱开出赛季军功卡，兑换 +${gold.toLocaleString()} 金币！`
        }
      } else if (def.openable === 'bigredbrick') {
        // 大红砖：破译开启，保底红色物资；30% 概率升级为往季炫彩超稀藏（对应官方：保底出红、概率摸中炫彩麦小蛋/炫彩克小圈/炫彩兰小登）
        const DAZZLE = ['v_egg_dazzle', 'v_circle_dazzle', 'v_landeng_dazzle']
        const dazzle = Math.random() < 0.3
        const pickId = dazzle
          ? DAZZLE[Math.floor(Math.random() * DAZZLE.length)]
          : (() => {
              const reds = Object.values(ITEMS).filter(d => d.rarity === 'red' && d.kind === 'valuable' && !d.openable && !DAZZLE.includes(d.id))
              return reds[Math.floor(Math.random() * reds.length)].id
            })()
        const pickDef = ITEMS[pickId]
        if (autoPlace(uiState.stash, makeItem(pickId, 1))) {
          msg = dazzle ? `🧱 大红砖破译完成：炫彩超稀藏「${pickDef.name}」！` : `🧱 大红砖破译完成：「${pickDef.name}」！`
        } else {
          uiState.money += pickDef.baseValue
          saveMoney(uiState.money)
          msg = `🧱 破译出「${pickDef.name}」，仓库已满折现 +${pickDef.baseValue.toLocaleString()} 金币`
        }
      } else if (def.openable === 'dfipack') {
        // 赛事补给包：精锐制式装备券 / 金币 / 随机物资（对应官方：赛事补给包含精锐制式装备券等奖励）
        const roll = Math.random()
        if (roll < 0.3) {
          if (autoPlace(uiState.stash, makeItem('v_dfi_ticket', 1))) {
            msg = '🎖️ 赛事补给包开出「精锐制式装备券」×1！'
          } else {
            uiState.money += 4200
            saveMoney(uiState.money)
            msg = '🎖️ 开出「精锐制式装备券」，仓库已满折现 +4,200 金币'
          }
        } else if (roll < 0.7) {
          const gold = 5000 + Math.floor(Math.random() * 7001)
          uiState.money += gold
          saveMoney(uiState.money)
          msg = `🎖️ 赛事补给包开出 ${gold.toLocaleString()} 金币！`
        } else {
          const it = rollLootItem(LOOT_POOL, 1.4)
          if (autoPlace(uiState.stash, it)) {
            msg = `🎖️ 赛事补给包开出「${ITEMS[it.defId].name}」！`
          } else {
            const gold = itemValue(defOf(it), it.rarity) * it.count
            uiState.money += gold
            saveMoney(uiState.money)
            msg = `🎖️ 开出「${ITEMS[it.defId].name}」，仓库已满折现 +${gold.toLocaleString()} 金币`
          }
        }
      } else if (def.openable === 'randwpn') {
        // 随机武器补给包：随机开出一把整枪（对应官方：甄选加码新增随机武器补给包，可开出 40 种不同改装风格的枪械；本游戏等价镜像为随机整枪）
        const GUNS = Object.values(ITEMS).filter(d => d.kind === 'weapon')
        const pick = GUNS[Math.floor(Math.random() * GUNS.length)]
        if (autoPlace(uiState.stash, makeItem(pick.id, 1))) {
          msg = `🧰 随机武器补给包开出整枪「${pick.name}」！`
        } else {
          const gold = pick.baseValue * 3
          uiState.money += gold
          saveMoney(uiState.money)
          msg = `🧰 开出「${pick.name}」，仓库已满折现 +${gold.toLocaleString()} 金币`
        }
      } else {
        // 猩红曼德尔砖：破译开启，保底红色物资
        const reds = Object.values(ITEMS).filter(d => d.rarity === 'red' && d.kind === 'valuable' && !d.openable)
        const pick = reds[Math.floor(Math.random() * reds.length)]
        if (autoPlace(uiState.stash, makeItem(pick.id, 1))) {
          msg = `🧱 曼德尔砖破译完成：「${pick.name}」！`
        } else {
          uiState.money += pick.baseValue
          saveMoney(uiState.money)
          msg = `🧱 破译出「${pick.name}」，仓库已满折现 +${pick.baseValue.toLocaleString()} 金币`
        }
      }
      saveStash(uiState.stash)
      sfx.extract()
      notify()
      return msg
    }
    // 官方活动「极星守望」：碎片组装——德小兰碎片×3 + 灰鲭鲨碎片×3 → 大红藏品「灰鲭鲨·德小兰」（对应官方可组装收集品）
    engine.craftJxModel = () => {
      if (!uiState.stash) return null
      const stash = uiState.stash
      const countOf = (defId: string) => stash.placed.filter(p => p.item.defId === defId).reduce((s, p) => s + p.item.count, 0)
      if (countOf(JX_CRAFT.doll) < JX_CRAFT.need || countOf(JX_CRAFT.shark) < JX_CRAFT.need) return null
      const consume = (defId: string, n: number) => {
        for (const p of [...stash.placed]) {
          if (n <= 0) break
          if (p.item.defId !== defId) continue
          const take = Math.min(n, p.item.count)
          p.item.count -= take
          n -= take
          if (p.item.count <= 0) removeItem(stash, p.item.uid)
        }
      }
      consume(JX_CRAFT.doll, JX_CRAFT.need)
      consume(JX_CRAFT.shark, JX_CRAFT.need)
      let msg = ''
      if (autoPlace(stash, makeItem(JX_CRAFT.out, 1))) {
        msg = `🔧 组装完成：大红藏品「${ITEMS[JX_CRAFT.out].name}」！`
      } else {
        uiState.money += ITEMS[JX_CRAFT.out].baseValue
        saveMoney(uiState.money)
        msg = `🔧 组装完成「${ITEMS[JX_CRAFT.out].name}」，仓库已满折现 +${ITEMS[JX_CRAFT.out].baseValue.toLocaleString()} 金币`
      }
      saveStash(stash)
      sfx.extract()
      notify()
      return msg
    }
    engine.pickupFromLoot = (uid) => {
      if (!this.activeLoot) return
      if (!this.lootRevealed(uid)) return // 还在扫描，不能拿
      const placed = findPlaced(this.activeLoot.grid, uid)
      if (!placed) return
      const def = defOf(placed.item)
      const removed = removeItem(this.activeLoot.grid, uid)!
      if (this.onItemPicked(removed.item)) { sfx.pickup(RARITY_ORDER.indexOf(removed.item.rarity)); this.syncGrids(); return }
      if (!autoPlace(this.backpack, removed.item)) {
        // 背包满，放回
        placeAt(this.activeLoot.grid, removed.item, placed.x, placed.y)
        this.toast('背包已满！', 'red')
        return
      }
      sfx.pickup(RARITY_ORDER.indexOf(removed.item.rarity))
      this.toast(`获得 ${def.name}`, removed.item.rarity)
      this.syncGrids()
    }
    engine.takeAllLoot = () => {
      if (!this.activeLoot) return
      // 全部拿取：立即揭示所有格子
      if (this.activeLoot.reveal) {
        for (const uid of Object.keys(this.activeLoot.reveal)) this.activeLoot.reveal[uid] = 0
        uiState.lootReveal = this.activeLoot.reveal
      }
      const items = [...this.activeLoot.grid.placed]
      for (const p of items) {
        const removed = removeItem(this.activeLoot.grid, p.item.uid)!
        if (this.onItemPicked(removed.item)) continue
        if (!autoPlace(this.backpack, removed.item)) {
          placeAt(this.activeLoot.grid, removed.item, p.x, p.y)
          this.toast('背包已满！', 'red')
          break
        }
      }
      sfx.pickup(1)
      this.syncGrids()
    }
    engine.moveItem = (from, uid, to, x, y) => {
      const grids = { backpack: this.backpack, loot: this.activeLoot?.grid ?? null, safebox: this.safebox }
      const src = grids[from]; const dst = grids[to]
      if (!src || !dst) return false
      if (from === 'loot' && !this.lootRevealed(uid)) return false // 扫描中的物品不能拖动
      const placed = findPlaced(src, uid)
      if (!placed) return false
      // 堆叠合并
      const target = hitTest(dst, x, y)
      const def = defOf(placed.item)
      if (target && def.stack && target.item.defId === placed.item.defId && target.item.rarity === placed.item.rarity && target.item.uid !== uid) {
        const add = Math.min(def.stack - target.item.count, placed.item.count)
        if (add > 0) {
          target.item.count += add
          placed.item.count -= add
          if (placed.item.count <= 0) removeItem(src, uid)
          sfx.ui()
          this.syncGrids()
          return true
        }
      }
      if (from === to) {
        if (!placeAt(src, placed.item, x, y)) { this.syncGrids(); return false }
      } else {
        const old = { x: placed.x, y: placed.y }
        removeItem(src, uid)
        if (!placeAt(dst, placed.item, x, y)) {
          placeAt(src, placed.item, old.x, old.y)
          this.syncGrids()
          return false
        }
      }
      sfx.ui()
      this.syncGrids()
      return true
    }
    engine.equipWeapon = (uid) => {
      const placed = findPlaced(this.backpack, uid)
      if (!placed) return
      const def = defOf(placed.item)
      if (def.kind !== 'weapon' || !def.gunId) return
      removeItem(this.backpack, uid)
      if (!this.gunDef.melee) {
        // 把当前枪放回背包（匕首是永久装备，不占格子）；配件跟着枪走
        const currentItemId = Object.keys(ITEMS).find(k => ITEMS[k].gunId === this.gunDef.id)!
        const oldItem = makeItem(currentItemId, 1)
        if (this.ownedGun?.atts) oldItem.atts = this.ownedGun.atts
        if (!autoPlace(this.backpack, oldItem)) {
          // 放不下，撤销
          autoPlace(this.backpack, placed.item)
          this.toast('背包空间不足，无法换枪', 'red')
          this.syncGrids()
          return
        }
      }
      this.gunDef = GUNS[def.gunId]
      this.gunRarity = placed.item.rarity
      this.ownedGun = { def: this.gunDef, rarity: this.gunRarity, atts: placed.item.atts }
      this.mag = this.effGun().mag
      this.reloading = false
      this.ads = false
      this.buildViewmodel()
      sfx.pickup(2)
      this.toast(`装备 ${RARITY_INFO[this.gunRarity].name}·${this.gunDef.name}`, this.gunRarity)
      this.syncGunUI()
      this.syncGrids()
    }
    engine.useItem = (uid) => {
      const placed = findPlaced(this.backpack, uid)
      if (!placed) return
      const def = defOf(placed.item)
      if (placed.item.defId === 'm_spray') {
        // 消毒喷雾：60 秒免疫感染容器伤害
        this.sprayBuffT = 60
        placed.item.count--
        if (placed.item.count <= 0) removeItem(this.backpack, uid)
        sfx.pickup(0)
        this.toast('🧴 消毒喷雾：60 秒内开启感染容器不扣血', 'green')
        this.syncGrids()
      } else if (def.drink) {
        // 特调饮品：饮用获得限时增益；黑暗特调 → 醉酒
        const d = def.drink
        placed.item.count--
        if (placed.item.count <= 0) removeItem(this.backpack, uid)
        sfx.pickup(0)
        if (d.drunk) {
          this.drunkT = d.dur
          this.toast(`🤢 黑暗特调下肚……天旋地转 ${d.dur} 秒（打嗝 + 视野眩晕）`, 'red')
        } else {
          this.drinkBuffs.push({ ...d, until: performance.now() + d.dur * 1000 })
          const parts: string[] = []
          if (d.hot) parts.push(`持续回血 ${d.dur} 秒`)
          if (d.speed && d.speed !== 1) parts.push(`移速${d.speed > 1 ? '+' : ''}${Math.round((d.speed - 1) * 100)}%`)
          if (d.search) parts.push(`搜索+${Math.round((d.search - 1) * 100)}%`)
          if (d.reload && d.reload !== 1) parts.push(`换弹${d.reload < 1 ? '加快' : '减慢'} ${Math.abs(Math.round((1 - d.reload) * 100))}%`)
          this.toast(`🍹 饮下「${def.name}」：${parts.join(' · ')}`, 'green')
        }
        this.syncGrids()
      } else if (def.kind === 'med' && def.heal) {
        if (this.hp >= uiState.maxHp) { this.toast('生命值已满', 'white'); return }
        // 活动「战地医疗」：回复量 +50%（自动档按强度浮动）
        const medEv = currentEvent().event
        const heal = Math.round(def.heal * (medEv?.id === 'medic' ? 1 + 0.5 * (medEv.power ?? 1) : 1) * this.opMods.med)
        this.hp = Math.min(uiState.maxHp, this.hp + heal)
        placed.item.count--
        if (placed.item.count <= 0) removeItem(this.backpack, uid)
        sfx.pickup(0)
        this.toast(`恢复 ${heal} 生命`, 'green')
        uiState.hp = this.hp
        this.syncGrids()
      } else if (def.kind === 'weapon') {
        engine.equipWeapon(uid)
      }
    }
    engine.dropItem = (uid) => {
      removeItem(this.backpack, uid)
      sfx.ui()
      this.syncGrids()
    }
    engine.closeLoot = () => this.closeLoot()
    engine.toggleInventory = () => this.toggleInventory()
    // 触屏输入
    engine.mobileMove = (x, y, sprint) => { this.mMove.x = x; this.mMove.y = y; this.mSprint = sprint }
    engine.mobileLook = (dx, dy) => {
      const sens = 0.0042 / (this.ads ? Math.sqrt(this.effGun().zoom) : 1)
      this.yaw -= dx * sens
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.45, 1.45)
    }
    engine.mobileFire = (on) => { this.firing = on; if (on) this.tryShoot() }
    engine.mobileAdsToggle = () => { if (!this.gunDef.melee) this.ads = !this.ads }
    engine.mobileReload = () => this.startReload()
    engine.useSkill = () => this.useSkill()
    engine.useSkillG = () => this.castSkill('g')
    engine.useSkillX = () => this.castSkill('x')
    engine.startBossPlay = () => this.startBossPlay()
    engine.openHotpot = () => { uiState.hotpotOpen = true; notify() }
    engine.closeHotpot = () => { uiState.hotpotOpen = false; notify() }
    engine.ravenSubmit = (uid: string) => this.ravenSubmit(uid)
    engine.closeRaven = () => this.closeRaven()
    engine.toggleWarSniper = () => {
      uiState.warSniper = !uiState.warSniper
      try { localStorage.setItem('mojin_war_sniper', uiState.warSniper ? '1' : '0') } catch { /* 忽略 */ }
      sfx.ui(); notify()
    }
    engine.toggleWarBlade = () => {
      uiState.warBlade = !uiState.warBlade
      try { localStorage.setItem('mojin_war_blade', uiState.warBlade ? '1' : '0') } catch { /* 忽略 */ }
      notify()
    }
    // 武器配件：安装 / 卸下
    engine.attachMod = (uid) => {
      if (this.gunDef.melee || !this.ownedGun || this.ownedGun.def !== this.gunDef) {
        this.toast('先装备一把枪，再安装配件', 'red'); return
      }
      const placed = findPlaced(this.backpack, uid)
      if (!placed) return
      const def = defOf(placed.item)
      if (def.kind !== 'attachment' || !def.slot) return
      // 专属配件（如哈夫克军工 M700 限定）：当前枪械不符则拒绝安装
      if (def.guns && !def.guns.includes(this.gunDef.id)) {
        this.toast(`${def.name} 仅适配：${def.guns.map(id => GUNS[id]?.name ?? id).join(' / ')}`, 'red')
        return
      }
      removeItem(this.backpack, uid)
      this.ownedGun.atts = this.ownedGun.atts ?? {}
      const old = this.ownedGun.atts[def.slot]
      if (old) {
        // 槽位已有配件：换回背包
        if (!autoPlace(this.backpack, old)) {
          placeAt(this.backpack, placed.item, placed.x, placed.y)
          this.toast('背包已满，无法替换配件', 'red')
          this.syncGrids()
          return
        }
      }
      this.ownedGun.atts[def.slot] = placed.item
      // 弹匣配件影响当前弹容量
      const eff = this.effGun()
      this.mag = Math.min(this.mag, eff.mag)
      sfx.ui()
      this.toast(`安装 ${def.name}`, def.rarity)
      this.syncGunUI()
      this.syncGrids()
    }
    engine.detachMod = (slot) => {
      if (!this.ownedGun?.atts?.[slot]) return
      const att = this.ownedGun.atts[slot]!
      if (!autoPlace(this.backpack, att)) { this.toast('背包已满！', 'red'); return }
      delete this.ownedGun.atts[slot]
      // 卸下扩容弹匣：当前弹药超出的部分退还
      const eff = this.effGun()
      if (this.mag > eff.mag) this.mag = eff.mag
      sfx.ui()
      this.toast(`卸下 ${defOf(att).name}`, 'white')
      this.syncGunUI()
      this.syncGrids()
    }
    engine.mobileInteract = () => this.tryInteract()
    engine.playHarp = () => this.playHarmonica()
    engine.mobileSwapWeapon = () => { this.gunDef.melee ? this.equipOwnedGun() : this.equipKnife() }

    engine.enterCreator = () => {
      if (uiState.creator) return
      uiState.creator = true
      uiState.creatorMoneyBackup = uiState.money
      uiState.money = 999999
      this.grantCreatorLoadout()
      this.toast('🛠️ 创作者模式已开启 · Esc 退出 · 开地图点击瞬移', 'cyan')
      notify()
    }
    engine.exitCreator = () => {
      if (!uiState.creator) return
      uiState.creator = false
      if (uiState.creatorMoneyBackup != null) {
        uiState.money = uiState.creatorMoneyBackup
        uiState.creatorMoneyBackup = null
      }
      notify()
    }
    engine.creatorTeleport = (x, z) => {
      if (!uiState.creator || uiState.phase !== 'playing') return
      const y = this.groundHeightAt(x, z, 40)
      this.pos.set(x, y + EYE, z)
      uiState.playerX = x
      uiState.playerZ = z
      this.toast(`🛠️ 瞬移 (${x.toFixed(0)}, ${z.toFixed(0)})`, 'cyan')
      notify()
    }
    engine.creatorEquipGun = (gunId) => {
      if (!uiState.creator) return
      const g = GUNS[gunId]
      if (!g || g.melee) return
      this.gunDef = g
      this.gunRarity = 'red'
      this.ownedGun = { def: g, rarity: 'red' }
      this.mag = this.effGun().mag
      this.reloading = false
      this.ads = false
      this.buildViewmodel()
      this.syncGunUI()
      this.toast(`🛠️ 装备 ${g.name}`, 'red')
      notify()
    }
  }

  private grantCreatorLoadout() {
    if (!uiState.creator) return
    for (const def of Object.values(ITEMS)) {
      if (def.kind !== 'weapon' || !def.gunId) continue
      const already = this.backpack.placed.some(p => p.item.defId === def.id)
      if (!already) autoPlace(this.backpack, makeItem(def.id, 1))
    }
    const first = Object.values(GUNS).find(g => !g.melee)
    if (first && (this.gunDef.melee || !this.ownedGun)) {
      this.gunDef = first
      this.gunRarity = 'red'
      this.ownedGun = { def: first, rarity: 'red' }
      this.mag = this.effGun().mag
      this.reloading = false
      this.ads = false
      try { this.buildViewmodel() } catch { /* 菜单阶段可能尚未建视模 */ }
      this.syncGunUI()
    }
    try { this.syncGrids() } catch { /* 忽略 */ }
  }

  // ================= 武器配件 =================
  /** 当前枪生效的配件（刀/非 ownedGun 时为空） */
  private curAtts(): Partial<Record<AttSlot, ItemInstance>> {
    if (this.gunDef.melee || !this.ownedGun || this.ownedGun.def !== this.gunDef) return {}
    return this.ownedGun.atts ?? {}
  }

  /** 配件修正后的枪械属性 */
  private effGun() {
    const a = this.curAtts()
    const g = this.gunDef
    const has = (id: string) => Object.values(a).some(x => x?.defId === id)
    return {
      spread: g.spread * (has('at_rdot') ? 0.8 : 1) * (has('at_scope4') ? 0.7 : 1) * (has('at_comp') ? 0.85 : 1)
        * (has('at_stock_s') ? 0.92 : 1) * (has('at_grip_l') ? 0.9 : 1) * (has('at_grip_v') ? 1.04 : 1)
        * (has('at_hvk_body') ? 0.88 : 1) * (has('at_hvk_gas') ? 0.92 : 1),
      zoom: has('at_scope4') ? 4 : g.zoom * (has('at_rdot') ? 1.35 : 1),
      recoil: g.recoil * (has('at_comp') ? 0.7 : 1) * (has('at_stock_s') ? 0.75 : 1) * (has('at_stock_l') ? 1.06 : 1)
        * (has('at_grip_v') ? 0.82 : 1) * (has('at_grip_l') ? 1.06 : 1) * (has('at_hvk_gas') ? 0.82 : 1),
      reloadTime: g.reloadTime * (has('at_qmag') ? 0.7 : 1) * (has('at_stock_l') ? 0.88 : 1) * (has('at_hvk_body') ? 0.85 : 1),
      mag: Math.round(g.mag * (has('at_emag') ? 1.5 : 1)),
      alert: (has('at_supp') ? 12 : 42) + (has('at_laser') ? 8 : 0) + (has('at_laser_r') ? 14 : 0), // 枪声惊动敌人的半径
      hipMul: has('at_laser_r') ? 0.55 : has('at_laser') ? 0.7 : 1, // 腰射散布修正（镭射加成，但会暴露）
    }
  }

  private equipKnife() {
    if (this.gunDef.melee) return
    this.gunDef = KNIFE
    this.gunRarity = 'white'
    this.reloading = false
    this.ads = false
    this.buildViewmodel()
    sfx.ui()
    this.toast('切换 战术匕首', 'white')
    this.syncGunUI()
  }

  /** 轮换武器（按 2 / 手机切换钮）：刀 → 最近用的枪 → 背包里的枪（依次轮换）→ 回刀 */
  private equipOwnedGun() {
    const bagGuns = this.backpack.placed.filter(p => {
      const d = defOf(p.item)
      return d.kind === 'weapon' && !!d.gunId
    })
    if (this.gunDef.melee) {
      // 持刀：优先回到最近用的枪；没有就从背包自动装备第一把
      if (this.ownedGun) {
        this.gunDef = this.ownedGun.def
        this.gunRarity = this.ownedGun.rarity
        this.mag = this.effGun().mag
        this.reloading = false
        this.buildViewmodel()
        sfx.ui()
        this.toast(`切换 ${RARITY_INFO[this.gunRarity].name}·${this.gunDef.name}`, this.gunRarity)
        this.syncGunUI()
        return
      }
      if (bagGuns.length) { engine.equipWeapon(bagGuns[0].item.uid); return }
      this.toast('还没有枪——去找棕色武器箱！', 'red')
      return
    }
    // 持枪：背包里还有枪就换下一把（当前枪自动放回背包），否则切回刀
    if (bagGuns.length) { engine.equipWeapon(bagGuns[0].item.uid); return }
    this.equipKnife()
  }

  private toggleInventory() {
    if (uiState.invOpen) this.closeLoot()
    else {
      uiState.invOpen = true
      uiState.lootGrid = null
      uiState.lootTitle = ''
      try { document.exitPointerLock() } catch { /* 忽略 */ }
      notify()
    }
  }

  private closeLoot() {
    this.activeLoot = null
    uiState.invOpen = false
    uiState.lootGrid = null
    uiState.lootReveal = {}
    notify()
    if (!this.isTouch && uiState.phase === 'playing') this.lock()
  }

  private toast(text: string, rarity: Rarity) {
    uiState.toast = text
    uiState.toastRarity = rarity
    uiState.toastTs = performance.now()
    notify()
  }

  private syncGrids() {
    uiState.backpack = this.backpack
    uiState.safebox = this.safebox
    if (this.activeLoot) uiState.lootGrid = this.activeLoot.grid
    notify()
  }

  private syncGunUI() {
    // HUD 弹容量显示配件修正后的值（如 45/45）
    uiState.gun = this.gunDef.melee ? this.gunDef : { ...this.gunDef, mag: this.effGun().mag }
    uiState.gunRarity = this.gunRarity
    uiState.mag = this.mag
    uiState.ammoTier = this.magTier
    uiState.reloading = this.reloading
    // 同步当前武器配件到 UI
    const a = this.curAtts()
    uiState.gunAtts = { scope: a.scope ?? null, muzzle: a.muzzle ?? null, mag: a.mag ?? null, stock: a.stock ?? null, grip: a.grip ?? null, laser: a.laser ?? null }
    notify()
  }

  // ================= 对局流程 =================
  private startRaid() {
    uiState.phase = 'playing'
    notify()
    this.running = true
    this.lock()
    if (this.world.mapId === 'snow') { try { sfx.windStart() } catch { /* 忽略 */ } }
  }

  private reset() {
    // 重置所有状态
    this.enemies.clear()
    this.refreshOpMods()
    this.hp = uiState.maxHp
    this.skillCdT = 0
    this.cds = { v: 0, g: 0, x: 0 }
    this.dash = null
    for (const s of this.shots) this.world.scene.remove(s.mesh)
    this.shots = []
    for (const f of this.fields) this.world.scene.remove(f.mesh)
    this.fields = []
    this.overdriveT = 0
    this.hunterT = 0
    this.shieldT = 0
    this.skillHotT = 0
    this.invisT = 0
    this.droneT = 0
    this.smokes = []
    this.mines = []
    uiState.tacUsed = false
    this.tacBrought = false
    this.rallyT = 0
    this.markBonus = 0
    if (this.charge) { this.world.scene.remove(this.charge.mesh); this.charge = null }
    this.armorT = 0
    this.revealT = 0
    uiState.skillCd = 0
    uiState.skillCdG = 0
    uiState.skillCdX = 0
    uiState.skillActive = ''
    uiState.revealEnemies = []
    this.kills = 0
    // ===== S11 活动局重置：重读存档、清局内状态 =====
    this.fishSave = loadFishing()
    this.harpSave = loadHarp()
    this.fishing = null
    this.raidCatch = 0
    this.harpCdUntil = 0
    this.harpHealT = 0
    uiState.fishUI = null
    uiState.harpOwned = this.harpSave.stage >= 4
    uiState.harpCdUntil = 0
    this.pos.set(this.world.playerSpawn.x, this.world.playerSpawn.y + EYE, this.world.playerSpawn.z)
    this.vy = 0
    this.yaw = this.world.playerYaw; this.pitch = 0
    // ===== 联机：自定义房间出生 + 建所有远程玩家模型 =====
    this.vs = uiState.vsSession
    this.vsSendT = 0; this.vsSinceId = 0; this.vsOver = false
    this.vsRemotes.clear(); this.vsDeadNotified.clear()
    uiState.vsEnd = null; uiState.vsOpp = null
    for (const [, actor] of this.vsActors) { this.world.scene.remove(actor.mesh); this.world.scene.remove(actor.tag) }
    this.vsActors.clear()
    if (this.vs) {
      const members = this.vs.players.length ? this.vs.players : [{ id: this.vs.playerId, name: '我' }]
      const myIdx = Math.max(0, members.findIndex(p => p.id === this.vs!.playerId))
      if (this.vs.mode === 'pvp') {
        // 乱斗：沿圆周均匀散开出生，面朝中心
        const n = Math.max(2, members.length)
        const ang = (myIdx / n) * Math.PI * 2
        this.pos.set(Math.sin(ang) * 112, EYE, Math.cos(ang) * 112)
        this.yaw = ang + Math.PI
      } else {
        // 组队：同点集结，依次错开
        this.pos.set(this.world.playerSpawn.x + (myIdx % 3) * 2.5, this.world.playerSpawn.y + EYE, this.world.playerSpawn.z + Math.floor(myIdx / 3) * 2.5)
      }
      const COLORS = [0xd84a3a, 0x3a8ad8, 0xd8a03a, 0x9a3ad8, 0x3ad8a0, 0xd83a8a]
      for (const m of members) {
        if (m.id === this.vs.playerId) continue
        const idx = members.indexOf(m)
        const color = this.vs.mode === 'pvp' ? COLORS[idx % COLORS.length] : 0x3ad86a
        const mesh = this.buildVsSoldier(color)
        this.world.scene.add(mesh)
        const tag = this.makeVsName(m.name, this.vs.mode === 'pvp' ? '#ff6a5a' : '#5aff8a')
        this.world.scene.add(tag)
        this.vsActors.set(m.id, { mesh, tag })
      }
    }
    this.raidDuration = Math.round(RAID_SECONDS * (this.theme.mods.raidTimeMul ?? 1)) // 赛季主题：对局时长倍率
    this.raidLeft = this.raidDuration
    this.extractT = 0
    this.stormOn = false
    this.stormHurtT = 0
    this.spawnTimer = 6
    this.parkRestock.clear()
    this.backpack = makeGrid(8, 9)
    // 保险箱格数由赛季任务进度决定（2 格 → 4 格 → 9 格 → 12 格）
    const lv = safeLv(loadSeason())
    this.safebox = makeGrid(...SAFE_DIMS[lv])
    this.raidSearches = 0
    this.raidDoors = 0
    this.raidScouts = []
    uiState.raidLive = { searches: 0, doors: 0, bossKills: 0, scouts: [] }
    this.setupScoutSpots()
    this.missionAccepted = false
    this.missionStarted = false
    this.missionTimer = 0
    this.missionTimerUi = -1
    this.missionWaveSpawned = false
    this.missionDone = false
    uiState.missionAccepted = false
    uiState.missionTimer = -1
    uiState.missionDone = false
    this.raidBossKills = 0
    // 开局只有匕首
    this.gunDef = KNIFE
    this.gunRarity = 'white'
    this.mag = 0
    this.magTier = 1
    this.magDmgMul = 1
    this.vest = null
    this.helmet = null
    this.weightTier = 0
    this.grenades = []
    this.artyStrikes = []
    this.hazardToastT = 0
    this.dmgNums = []
    uiState.vest = null
    uiState.helmet = null
    uiState.weight = 0
    uiState.weightTier = 0
    this.ownedGun = null
    this.ads = false
    this.swingT = 0
    this.buildViewmodel()
    this.giveStarterGear(true)
    // 重建世界容器状态
    for (const c of this.world.containers) {
      if (c.enemyDrop) { this.world.scene.remove(c.mesh) }
      else { c.searched = false; c.grid = makeGrid(6, 4) }
    }
    this.world.containers = this.world.containers.filter(c => !c.enemyDrop)
    // ===== 赛季主题（P3 #20） =====
    this.theme = currentSeasonTheme()
    this.themeActions = 0
    this.sprayBuffT = 0
    this.drinkBuffs = []
    this.drunkT = 0
    this.convoyAlerted = false
    // 赛季主题：容器感染（出货率翻倍但开箱扣血，概率由主题定义）
    const infectP = this.theme.mods.infect ?? 0
    for (const c of this.world.containers) {
      const old = c.mesh.getObjectByName('infectedMark')
      if (old) c.mesh.remove(old)
      c.tag = undefined
      if (infectP > 0 && !this.camp && !c.enemyDrop && c.title !== '售货机' && Math.random() < infectP) {
        c.tag = 'infected'
        const spore = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6),
          new THREE.MeshStandardMaterial({ color: 0x3fae2a, emissive: 0x2a8a1a, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }))
        spore.name = 'infectedMark'
        spore.position.y = 1.6
        c.mesh.add(spore)
      }
    }
    // ===== 大战场模式初始化（教学/战役/联机不启用） =====
    this.war = uiState.mode === 'war' && !uiState.tutorial && !uiState.campLevelId && !this.vs
    this.warLeft = 300; this.respawnT = 0; this.protectT = 0
    this.warStreak = 0; this.warBestStreak = 0; this.warResupplyT = 0; this.lastHurtT = 0
    this.warMode = uiState.warMode
    this.scoreUs = 0; this.scoreThem = 0
    this.tickets = this.warMode === 'ad' ? 75 : 0
    this.capIdx = 0; this.capProg = 0
    this.allyRespawnQ = []
    uiState.warTime = 300; uiState.warRespawn = 0; uiState.warStreak = 0; uiState.warDeaths = 0
    uiState.warScoreUs = 0; uiState.warScoreThem = 0
    uiState.warTickets = this.tickets; uiState.warCapIdx = 0; uiState.warCapProg = 0; uiState.warCapHot = false
    this.vehicle = null
    this.vehicles = []
    this.enemyVehicles = []
    this.vehThrottle = 0
    this.vehSpawnT = 12
    uiState.vehicle = null
    uiState.ravenOpen = false; uiState.ravenLamp = null
    this.setupRavenLamps()
    this.setupAirdropTreasure()
    markGlimmerLogin() // 微光时刻将至：开局即记当日登录
    markWcLogin() // 烽火世界杯·竞猜助威：开局即记当日登录（11/12-11/29）
    if (this.war) {
      markWarLogin()
      this.buildCapturePoints()
      this.spawnAllies()
      this.spawnWarVehicles()
    }
    // 大战场：纯枪法模式，新手无枪则系统配发一把步枪
    if (this.war && uiState.warBlade && warEventActive('blade') && this.gunDef.melee && !this.ownedGun
      && !this.backpack.placed.some(p => defOf(p.item).kind === 'weapon' && !!defOf(p.item).gunId)) {
      // 官方活动「游刃有余再临」：白刃作战——开局只配匕首（11/7-11/12）
      this.toast('🔪 白刃作战：本局仅配发匕首，近身决胜负！', 'cyan')
    } else if (this.war && this.gunDef.melee && !this.ownedGun
      && !this.backpack.placed.some(p => defOf(p.item).kind === 'weapon' && !!defOf(p.item).gunId)) {
      autoPlace(this.backpack, makeItem(uiState.warSniper ? 'w_m700' : 'w_m4a1', 1))
      autoPlace(this.backpack, makeItem('a_ammo', 3))
      const g = GUNS[uiState.warSniper ? 'm700' : 'm4a1'] // 逐命十字：狙击对抗规则
      if (g) {
        this.gunDef = g
        this.gunRarity = 'purple'
        this.ownedGun = { def: g, rarity: 'purple', atts: {} }
        this.mag = this.effGun().mag
        this.reloading = false
        this.ads = false
        try { this.buildViewmodel() } catch { /* 忽略 */ }
        this.syncGunUI()
      }
      this.toast(uiState.warSniper ? '🎁 逐命十字：配发 M700 狙击枪 + 弹药' : '🎁 大战场配发：M4A1 突击步枪 + 弹药', 'cyan')
      try { this.syncGrids() } catch { /* 忽略 */ }
    }
    // ===== 极星守望·扮演德穆兰：安全总监配装 =====
    this.bossPlay = bpPending
    bpPending = false
    this.bpCarCd = 0; this.bpCarLeft = 2; this.bpTankCd = 0; this.warStrikeCd = 0
    this.bpCars = []
    this.bpTags = 0
    this.bpExtractRing = null
    uiState.bossPlay = null
    if (this.bossPlay) {
      this.raidDuration = Math.max(this.raidDuration, EXTRACT_UNLOCK_SEC + 600) // 扮演局 25 分钟
      this.raidLeft = this.raidDuration
      const g = GUNS['m700']
      if (g) {
        this.gunDef = g
        this.gunRarity = 'red'
        this.ownedGun = { def: g, rarity: 'red', atts: { stock: makeItem('at_hvk_body', 1), muzzle: makeItem('at_hvk_gas', 1) } }
        this.mag = this.effGun().mag
        this.reloading = false
        this.ads = false
        try { this.buildViewmodel() } catch { /* 忽略 */ }
        this.syncGunUI()
      }
      this.vest = makeItem('armor3', 1)
      this.helmet = makeItem('helmet3', 1)
      autoPlace(this.backpack, makeItem('a_ammo', 5))
      this.hp = 150
      uiState.maxHp = 150
      uiState.hp = 150
      uiState.bossPlay = { tags: 0, need: TAGS_NEED, extractReady: false, carCd: 0, tankCd: 0 }
      this.syncGearUI()
      try { this.syncGrids() } catch { /* 忽略 */ }
      this.toast('🪪 安全总监工卡已核销：猎杀干员收集 5 份身份牌，15 分钟后发射区撤离', 'cyan')
    }
    this.spawnInitialEnemies()
    if (this.bossPlay) for (const e of this.enemies.enemies) e.friendly = true // 扮演德穆兰：哈夫克听命于你
    uiState.kills = 0
    uiState.killFeed = []
    // ===== 剧情战役：关卡初始化 =====
    this.camp = uiState.campLevelId ? findLevel(uiState.campLevelId) ?? null : null
    this.campStage = 0
    this.campObjCrate = null
    uiState.campObj = this.camp ? this.camp.stageText[0] : ''
    // 局内随机事件排程：随机 2 个，开局不预告（战役模式不刷）
    this.raidEvents = (uiState.tutorial || this.camp || this.vs?.mode === 'pvp' || this.world.mapId === 'lootpark') ? [] :
      (['supplyRain', 'elitePatrol', 'gasLeak'] as ('supplyRain' | 'elitePatrol' | 'gasLeak' | 'convoy')[])
        .sort(() => Math.random() - 0.5).slice(0, 2)
        .map(id => ({ id, at: 90 + Math.random() * 270, fired: false }))
    // 赛季主题：额外局内事件排程（押运/连场空投雨/精英巡猎等，由主题数据驱动）
    if (!uiState.tutorial && this.vs?.mode !== 'pvp' && this.world.mapId !== 'lootpark') {
      for (const evId of this.theme.mods.extraEvents ?? []) {
        this.raidEvents.push({ id: evId, at: 100 + Math.random() * 220, fired: false })
      }
    }
    uiState.hp = this.hp
    uiState.extractProgress = -1
    uiState.searching = -1
    // 官方「登录领皮肤」类活动镜像：窗口期内首次开局发放对应皮肤
    for (const r of claimOfficialSkinRewards()) {
      const sd = skinDef(r.skinId)
      if (r.skinId) this.toast(`🎁 ${r.from}：获得皮肤「${sd?.name ?? r.skinId}」！主菜单 🎨 皮肤 可装备`, 'cyan')
      if (r.vehicleSkin) this.toast(`🎁 ${r.from}：获得载具涂装「${vehicleSkinDef(r.vehicleSkin)?.name ?? r.vehicleSkin}」！`, 'cyan')
    }
    if (uiState.creator) this.grantCreatorLoadout()
    this.syncGunUI()
    this.syncGrids()
    this.startRaid()
  }

  /** 联机：远程玩家士兵模型 */
  private buildVsSoldier(color: number): THREE.Group {
    const g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: 0x4a4f45, roughness: 0.8 })
    const accent = new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.25 })
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.32), mat)
    legs.position.y = 0.35
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.38), mat)
    body.position.y = 1.06
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.4, 0.42), accent)
    vest.position.y = 1.1
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd8b08c, roughness: 0.7 }))
    head.position.y = 1.62
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), accent)
    helmet.position.y = 1.66
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.7), new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.4, metalness: 0.6 }))
    gun.position.set(0.3, 1.1, -0.3)
    g.add(legs, body, vest, head, helmet, gun)
    g.traverse(o => { o.castShadow = true })
    return g
  }

  /** 联机：头顶名字牌 */
  private makeVsName(name: string, color: string): THREE.Sprite {
    const cv = document.createElement('canvas')
    cv.width = 256; cv.height = 56
    const ctx = cv.getContext('2d')!
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(0, 0, 256, 56)
    ctx.font = 'bold 30px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.fillText(name, 128, 38)
    const tex = new THREE.CanvasTexture(cv)
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }))
    sp.scale.set(2.2, 0.48, 1)
    return sp
  }

  /** 联机：状态同步（150ms 节流）+ 远程玩家插值渲染 */
  private vsTick(dt: number) {
    if (!this.vs || uiState.phase !== 'playing') return
    const s = this.vs
    this.vsSendT -= dt
    if (this.vsSendT <= 0) {
      this.vsSendT = 0.15
      vsClient.versus.sync.mutate({
        roomId: s.roomId, playerId: s.playerId,
        x: this.pos.x, y: this.pos.y - EYE, z: this.pos.z, yaw: this.yaw,
        hp: this.hp, gun: this.gunDef?.name ?? '', dead: this.hp <= 0,
        sinceId: this.vsSinceId,
      }).then(res => {
        if (!res.ok || !this.vs) return
        // 更新所有远程玩家
        for (const pl of res.players) {
          if (pl.id === s.playerId) continue
          this.vsRemotes.set(pl.id, pl)
          if (pl.dead && !this.vsDeadNotified.has(pl.id)) {
            this.vsDeadNotified.add(pl.id)
            if (s.mode === 'coop') {
              // 组队：队友阵亡只播报，对局继续（修复：此前会错误地直接结算）
              this.toast(`💀 队友 ${pl.name} 阵亡了！`, 'red')
              uiState.killFeed = [`💀 ${pl.name} 阵亡`, ...uiState.killFeed].slice(0, 4)
            }
          }
        }
        // 对战乱斗：其余全部阵亡 → 胜利（仅 pvp；组队绝不因此结算）
        if (s.mode === 'pvp' && !this.vsOver) {
          const others = res.players.filter(pl => pl.id !== s.playerId)
          if (others.length > 0 && others.every(pl => pl.dead)) this.endVs('win')
          const first = others.find(pl => !pl.dead) ?? others[0]
          if (first) uiState.vsOpp = { name: others.length > 1 ? `${first.name} 等 ${others.length} 人` : first.name, hp: Math.max(0, Math.round(first.hp)) }
        }
        for (const ev of res.events) {
          if (ev.id <= this.vsSinceId) continue
          this.vsSinceId = ev.id
          if (ev.type === 'hit' && ev.to === s.playerId && s.mode === 'pvp' && !this.vsOver && !uiState.creator) {
            const dmg = ev.dmg ?? 0
            this.hp -= dmg
            sfx.hurt()
            uiState.hp = Math.max(0, this.hp)
            this.spawnDmgNum(this.pos.clone(), dmg, 'body')
            if (this.hp <= 0) { this.hp = 0; this.endVs('lose') }
          }
        }
        notify()
      }).catch(() => undefined)
    }
    // 远程玩家插值渲染
    for (const [pid, actor] of this.vsActors) {
      const r = this.vsRemotes.get(pid)
      if (!r) continue
      actor.mesh.position.lerp(new THREE.Vector3(r.x, r.y, r.z), Math.min(1, dt * 10))
      actor.mesh.rotation.y = r.yaw
      actor.mesh.visible = !r.dead
      actor.tag.position.copy(actor.mesh.position)
      actor.tag.position.y += 2.2
      actor.tag.visible = !r.dead
    }
  }

  /** 联机对战结算 */
  private endVs(result: 'win' | 'lose') {
    this.vsOver = true
    uiState.vsEnd = result
    uiState.hp = Math.max(0, this.hp)
    try { document.exitPointerLock() } catch { /* 忽略 */ }
    if (result === 'win') sfx.extract(); else sfx.hurt()
    notify()
  }

  private spawnInitialEnemies() {
    if (this.world.mapId === 'lootpark') return // 摸金乐园：纯摸金，无敌人
    if (this.vs && (this.vs.mode === 'pvp' || !this.vs.ai)) return // 对战乱斗无 AI；组队按房间规则决定是否刷 AI
    if (uiState.tutorial) {
      // 教学模式：无敌人，发一把 P92 + 子弹练手
      autoPlace(this.backpack, makeItem('w_p92', 1))
      autoPlace(this.backpack, makeItem('a_ammo', 2))
      return
    }
    if (this.war) {
      // ===== 大战场 v2：阵营对抗——敌方整队（死斗 6 人 / 攻防 8 名防守兵），阵亡持续补员 =====
      const n = this.warMode === 'ad' ? 8 : 6
      for (let i = 0; i < n; i++) {
        const p = this.warEnemySpawnPos()
        this.enemies.spawn(p, Math.floor(Math.random() * 3), { kind: this.warKindPool() })
      }
      return
    }
    const nBoss = this.world.bossSpawns.length
    const isSnow = this.world.mapId === 'snow'
    const isDesert = this.world.mapId === 'desert'
    let total = isSnow ? 11 : nBoss >= 2 ? 12 : nBoss === 1 ? 10 : 8 // 潮汐监狱最大；长弓溪谷 11 人
    const hr = uiState.highRisk
    if (hr) total = Math.round(total * 1.5) // 高危禁区：敌人数量 ×1.5
    total = Math.round(total * (this.theme.mods.enemyCountMul ?? 1)) // 赛季主题：敌人数量倍率
    // 活动「精英出没」：敌人整体 tier +1（更强，掉落更好）
    const elite = currentEvent().event?.id === 'elite'
    // 兵种构成：监狱多重甲、雪地多侦察、其余混搭（约 1/3 特殊兵种）
    const kindPool = (): 'normal' | 'heavy' | 'grenadier' | 'scout' => {
      const r = Math.random()
      const mid = this.world.mapId
      if (mid === 'prison') return r < 0.2 ? 'heavy' : r < 0.32 ? 'grenadier' : r < 0.4 ? 'scout' : 'normal'
      if (mid === 'snow') return r < 0.24 ? 'scout' : r < 0.34 ? 'grenadier' : r < 0.4 ? 'heavy' : 'normal'
      if (mid === 'tower') return r < 0.14 ? 'heavy' : r < 0.26 ? 'grenadier' : r < 0.38 ? 'scout' : 'normal'
      if (mid === 'desert') return r < 0.16 ? 'heavy' : r < 0.36 ? 'grenadier' : r < 0.5 ? 'scout' : 'normal'
      return r < 0.12 ? 'heavy' : r < 0.22 ? 'grenadier' : r < 0.32 ? 'scout' : 'normal'
    }
    for (let i = 0; i < total; i++) {
      const p = this.randomSpawnPos(45)
      const t = Math.floor(Math.random() * 2) + (elite ? 1 : 0) + (this.theme.mods.enemyTierPlus ?? 0) // 赛季主题：敌人阶级提升
      const hrHp = hr ? { hp: Math.round((70 + t * 30) * 1.5) } : {} // 高危禁区：敌人血量 ×1.5
      this.enemies.spawn(p, t,
        isSnow ? { armor: 0xdde4ea, kind: kindPool(), ...hrHp } : isDesert ? { armor: 0xcbb26a, kind: kindPool(), ...hrHp } : { kind: kindPool(), ...hrHp }) // 雪地白色/沙漠土黄迷彩装甲
    }
    // Boss：枪法更准、射速更快、更耐打；雪地白狼是狙击型（高伤低射速）
    for (const b of this.world.bossSpawns) {
      this.enemies.spawn(b.pos.clone(), 3, isSnow ? {
        boss: true, name: `👑 ${b.name}`, armor: 0xf2f6fa,
        hp: hr ? 630 : 420, dmg: 24, speed: 3.2, acc: 0.3, fireGap: 1.7, patrolRadius: 14,
      } : {
        boss: true, name: `👑 ${b.name}`,
        hp: hr ? 630 : 420, dmg: 11, speed: 3.6, acc: 0.22, fireGap: 0.55, patrolRadius: 12,
      })
    }
  }

  private randomSpawnPos(minDist: number): THREE.Vector3 {
    const pts = this.world.spawnPoints
    if (pts.length) {
      const shuffled = [...pts].sort(() => Math.random() - 0.5)
      for (const p of shuffled) {
        if (Math.hypot(p.x - this.pos.x, p.z - this.pos.z) > minDist) return p.clone()
      }
    }
    for (let i = 0; i < 20; i++) {
      const x = (Math.random() - 0.5) * 250
      const z = (Math.random() - 0.5) * 250
      if (Math.hypot(x - this.pos.x, z - this.pos.z) > minDist) {
        return new THREE.Vector3(x, 0, z)
      }
    }
    return new THREE.Vector3(100, 0, 100)
  }

  /** 玩家生命归零：大战场 → 3 秒后复活（返回 true 拦截结算）；其余模式返回 false 走 endRaid */

  // ================= 大战场 v2：队友与模式 =================
  private static ALLY_NAMES = ['尖刀', '磐石', '夜莺', '雷鸟', '孤狼', '山猫', '猎鹰', '暴雨']
  private static ALLY_KINDS: EnemyKind[] = ['normal', 'normal', 'scout', 'normal', 'heavy']
  /** 攻防战据点位置（各竞技场原创布局） */
  private static CAPTURE_POINTS: Record<string, { x: number; z: number }[]> = {
    blocks:   [{ x: 0, z: -60 }, { x: 0, z: 8 }, { x: 0, z: 78 }],
    pipeline: [{ x: -80, z: 0 }, { x: 5, z: 0 }, { x: 95, z: 0 }],
    trench:   [{ x: 0, z: -58 }, { x: 0, z: 0 }, { x: 0, z: 58 }],
    oldtown:  [{ x: 0, z: -60 }, { x: 0, z: 4 }, { x: 0, z: 66 }], // 摩格旧城区：北街口 → 中央集市 → 南广场
    skyport:  [{ x: 0, z: -110 }, { x: 0, z: -30 }, { x: 0, z: 40 }], // 天际港：海关前庭 → 集装箱堆场 → 潮间栈桥
  }

  private warKindPool(): EnemyKind {
    const r = Math.random()
    return r < 0.16 ? 'heavy' : r < 0.3 ? 'grenadier' : r < 0.46 ? 'scout' : 'normal'
  }

  /** 敌方出生点：攻防围绕当前据点布防；死斗远离玩家随机 */
  private warEnemySpawnPos(): THREE.Vector3 {
    if (this.warMode === 'ad' && this.capPoints.length) {
      const pt = this.capPoints[Math.min(this.capIdx, this.capPoints.length - 1)].pos
      const half = this.world.size / 2 - 5
      for (let i = 0; i < 8; i++) {
        const ang = Math.random() * Math.PI * 2
        const r = 13 + Math.random() * 14
        const p = new THREE.Vector3(
          THREE.MathUtils.clamp(pt.x + Math.cos(ang) * r, -half, half), 0,
          THREE.MathUtils.clamp(pt.z + Math.sin(ang) * r, -half, half))
        if (p.distanceTo(this.pos) > 24) return p
      }
      return new THREE.Vector3(pt.x, 0, pt.z)
    }
    return this.randomSpawnPos(40)
  }

  /** 生成己方 AI 队友小队（5 人，蓝色阵营） */
  // ====================== 载具系统（大战场） ======================
  /** 载具建模（原创低多边形造型；turret/rotor 分离便于转动） */
  private buildVehicleMesh(def: VehicleDef, enemy: boolean): { group: THREE.Group; turret: THREE.Group; rotor: THREE.Mesh | null } {
    const skin = enemy ? undefined : vehicleSkinDef(loadVehicles().skin)
    const main = enemy ? 0x5a3a32 : (skin?.main ?? 0x4a5240)
    const accent = enemy ? 0x38221e : (skin?.accent ?? 0x2c3128)
    const group = new THREE.Group()
    const turret = new THREE.Group()
    let rotor: THREE.Mesh | null = null
    const mat = (c: number, rough = 0.55) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.45 })
    const wheel = (x: number, z: number, r: number) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 10), mat(0x1c1e20, 0.8))
      w.rotation.z = Math.PI / 2
      w.position.set(x, r, z)
      group.add(w)
    }
    if (def.id === 'buggy') {
      // 开放式突击车：低车架 + 防滚架 + 机枪架
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 2.7), mat(main))
      body.position.y = 0.62
      group.add(body)
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.7), mat(accent))
      nose.position.set(0, 0.55, 1.55)
      group.add(nose)
      const cage = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.2), mat(accent))
      cage.position.set(0, 1.35, -0.3)
      group.add(cage)
      for (const [px, pz] of [[-0.72, 0.25], [0.72, 0.25], [-0.72, -0.85], [0.72, -0.85]] as const) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.75, 0.07), mat(accent))
        bar.position.set(px, 0.98, pz)
        group.add(bar)
      }
      wheel(-0.85, 1.05, 0.38); wheel(0.85, 1.05, 0.38); wheel(-0.85, -1.05, 0.38); wheel(0.85, -1.05, 0.38)
      // 机枪架（炮塔）
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 8), mat(accent))
      post.position.y = 0.3
      turret.add(post)
      const mg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.0), mat(0x22262a))
      mg.position.set(0, 0.62, 0.4)
      turret.add(mg)
      turret.position.set(0, 1.35, -0.3)
      group.add(turret)
    } else if (def.id === 'lav') {
      // 8 轮步战车：斜首车体 + 机炮塔
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 4.4), mat(main))
      hull.position.y = 0.85
      group.add(hull)
      const nose = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 0.9), mat(accent))
      nose.position.set(0, 0.62, 2.45)
      nose.rotation.x = 0.45
      group.add(nose)
      for (let i = 0; i < 4; i++) { wheel(-1.15, 1.55 - i * 1.05, 0.42); wheel(1.15, 1.55 - i * 1.05, 0.42) }
      const tur = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.5, 1.3), mat(accent))
      tur.position.y = 0.25
      turret.add(tur)
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 8), mat(0x22262a))
      barrel.rotation.x = Math.PI / 2
      barrel.position.set(0, 0.32, 1.3)
      turret.add(barrel)
      turret.position.set(0, 1.45, -0.3)
      group.add(turret)
    } else if (def.id === 'tank') {
      // 主战坦克：双履带 + 大倾角首上 + 长滑膛炮
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 5.0), mat(main))
      hull.position.y = 0.95
      group.add(hull)
      const nose = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 1.0), mat(accent))
      nose.position.set(0, 0.72, 2.7)
      nose.rotation.x = 0.5
      group.add(nose)
      for (const sx of [-1.45, 1.45]) {
        const track = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 5.2), mat(0x24282c, 0.85))
        track.position.set(sx, 0.45, 0)
        group.add(track)
      }
      const tur = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 2.0), mat(accent))
      tur.position.y = 0.3
      turret.add(tur)
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.2, 8), mat(0x22262a))
      barrel.rotation.x = Math.PI / 2
      barrel.position.set(0, 0.38, 2.4)
      turret.add(barrel)
      turret.position.set(0, 1.55, -0.4)
      group.add(turret)
    } else {
      // 武装直升机：梭形机身 + 尾梁 + 主旋翼 + 短翼挂架
      const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), mat(main))
      body.scale.set(0.85, 0.75, 1.9)
      body.position.y = 0.9
      group.add(body)
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshStandardMaterial({ color: 0x18262e, roughness: 0.2, metalness: 0.7 }))
      canopy.position.set(0, 1.15, 1.35)
      group.add(canopy)
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 3.4, 8), mat(accent))
      tail.rotation.x = Math.PI / 2
      tail.position.set(0, 1.0, -2.9)
      group.add(tail)
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.5), mat(accent))
      fin.position.set(0, 1.5, -4.4)
      group.add(fin)
      for (const sx of [-1.5, 1.5]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.55), mat(accent))
        wing.position.set(sx * 0.72, 0.85, -0.2)
        group.add(wing)
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.8, 8), mat(0x22262a))
        pod.rotation.x = Math.PI / 2
        pod.position.set(sx * 1.28, 0.7, -0.2)
        group.add(pod)
      }
      rotor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.28), mat(0x1c1e20, 0.4))
      rotor.position.y = 1.95
      group.add(rotor)
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.14), mat(0x1c1e20, 0.4))
      tr.position.set(0.12, 1.5, -4.4)
      group.add(tr)
      // 滑橇
      for (const sx of [-0.7, 0.7]) {
        const skid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.6), mat(0x22262a))
        skid.position.set(sx, 0.1, 0.2)
        group.add(skid)
      }
      // 机鼻炮塔
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), mat(0x22262a))
      gun.rotation.x = Math.PI / 2
      gun.position.set(0, 0.15, 0.7)
      turret.add(gun)
      turret.position.set(0, 0.55, 1.6)
      group.add(turret)
    }
    // 阵营标识灯
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshBasicMaterial({ color: enemy ? 0xff3b30 : 0x38bdf8 }))
    beacon.position.set(0, def.fly ? 2.15 : 1.9, -0.5)
    group.add(beacon)
    return { group, turret, rotor }
  }

  /** 大战场：出生点停放友方载具 */
  /** 官方活动「惊喜渡鸦」：每张摸金地图刷新 4 盏渡鸦路灯（黑夜/潮汐监狱/大战场/战役/扮演/联机除外） */
  private setupRavenLamps() {
    for (const l of this.ravenLamps) this.world.scene.remove(l.mesh)
    this.ravenLamps = []
    this.world.mapMarkers = this.world.mapMarkers.filter(m => m.kind !== 'raven')
    uiState.mapMarkers = this.world.mapMarkers
    this.ravenActive = false
    if (this.war || this.camp || this.bossPlay || this.vs) return
    if (uiState.night || this.world.mapId === 'prison') return // 官方：黑夜行动与监狱不刷新
    if (!trickActive('raven')) return
    // 优先借用鸟窝点位（保证可达），不足 4 盏用其他地面容器补齐
    const nests = this.world.containers.filter(c => c.title === '鸟窝' && !c.enemyDrop && !c.hidden)
    const others = this.world.containers.filter(c => c.title !== '鸟窝' && c.title !== '售货机' && !c.enemyDrop && !c.hidden)
    const spots = [...nests]
    for (const c of others) { if (spots.length >= 4) break; spots.push(c) }
    for (const c of spots.slice(0, 4)) {
      const ang = Math.random() * Math.PI * 2
      const x = c.pos.x + Math.cos(ang) * 2.4
      const z = c.pos.z + Math.sin(ang) * 2.4
      const floorY = c.pos.y - 0.5
      const { group, lantern } = this.buildRavenLampMesh()
      group.position.set(x, floorY, z)
      group.rotation.y = Math.random() * Math.PI * 2
      this.world.scene.add(group)
      this.ravenLamps.push({ x, z, floorY, mesh: group, lantern, left: RAVEN_CANDLES })
      this.world.mapMarkers.push({ x, z, kind: 'raven', name: '🐦‍⬛渡鸦路灯' })
    }
    if (this.ravenLamps.length) {
      this.ravenActive = true
      uiState.mapMarkers = this.world.mapMarkers
      // 延迟播报，避免被开局连发提示覆盖
      const n = this.ravenLamps.length
      setTimeout(() => {
        if (this.ravenActive) this.toast(`🐦‍⬛ 惊喜渡鸦：本图刷新 ${n} 盏渡鸦路灯——按 F 提交紫色以上收藏品试试运气（提交越多收益越高、风险越大）`, 'cyan')
      }, 900)
    }
  }

  /** 空投夺宝（2026-10-29 公告批次）：窗口期内烽火地带（黑夜除外）每局落 2 个夺宝空投 */
  private setupAirdropTreasure() {
    if (this.war || this.camp || this.bossPlay || this.vs) return
    if (uiState.night) return // 官方：黑夜行动不掉落
    if (!trickActive('airdrop')) return
    const W = this.world
    const R = W.size - 40
    for (let i = 0; i < 2; i++) {
      const x = (Math.random() - 0.5) * 2 * R
      const z = (Math.random() - 0.5) * 2 * R
      const y = this.groundHeightAt(x, z, 10)
      spawnAirDrop(W, x, z, y)
      W.mapMarkers.push({ x, z, kind: 'airdrop', name: '夺宝空投' })
    }
    uiState.mapMarkers = W.mapMarkers
    // 延迟播报，避免被开局连发提示覆盖
    setTimeout(() => {
      this.toast('🪂 空投夺宝：2 个夺宝空投已落地——开出惊喜物资与捣蛋代币，还有概率掉落炫彩花小蝶！（看地图 M）', 'cyan')
      uiState.killFeed = ['🪂 空投夺宝：2 个夺宝空投落地', ...uiState.killFeed].slice(0, 4)
    }, 1200)
  }

  /** 渡鸦路灯模型（原创造型：铁艺灯柱 + 悬吊灯盏 + 渡鸦栖于灯顶） */
  private buildRavenLampMesh(): { group: THREE.Group; lantern: THREE.MeshStandardMaterial } {
    const g = new THREE.Group()
    const iron = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.5, metalness: 0.8 })
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.6, 8), iron)
    pole.position.y = 1.3
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.24, 8), iron)
    base.position.y = 0.12
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), iron)
    arm.position.set(0.28, 2.5, 0)
    const lanternMat = new THREE.MeshStandardMaterial({ color: 0x2a1a0a, emissive: 0xffb84d, emissiveIntensity: 1.4, roughness: 0.4 })
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), lanternMat)
    lantern.position.set(0.58, 2.3, 0)
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 4), iron)
    cap.position.set(0.58, 2.55, 0)
    // 渡鸦：黑羽躯干 + 头 + 喙 + 尾（原创低多边形）
    const feather = new THREE.MeshStandardMaterial({ color: 0x0d0d14, roughness: 0.9 })
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), feather)
    body.scale.set(1, 0.9, 1.4); body.position.set(-0.02, 2.72, 0)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), feather)
    head.position.set(-0.02, 2.83, 0.12)
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0x3a3a42, roughness: 0.6 }))
    beak.rotation.x = Math.PI / 2; beak.position.set(-0.02, 2.82, 0.24)
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.2), feather)
    tail.position.set(-0.02, 2.7, -0.18); tail.rotation.x = -0.4
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3b30 }))
    eye.position.set(0.05, 2.85, 0.15)
    const light = new THREE.PointLight(0xffb84d, 5, 9)
    light.position.set(0.58, 2.3, 0)
    g.add(pole, base, arm, lantern, cap, body, head, beak, tail, eye, light)
    g.traverse(o => { o.castShadow = true })
    return { group: g, lantern: lanternMat }
  }

  /** 惊喜渡鸦：提交背包中紫色以上收藏品（活动/任务/联动收集品不收）。返回结果描述，非法提交返回 null */
  ravenSubmit(uid: string): string | null {
    if (!this.ravenActive || uiState.ravenLamp == null) return null
    const lamp = this.ravenLamps[uiState.ravenLamp.idx]
    if (!lamp || lamp.left <= 0) return null
    const placed = findPlaced(this.backpack, uid)
    if (!placed) return null
    const def = defOf(placed.item)
    const TIER = ['purple', 'cyan', 'red'] as const
    if (def.kind !== 'valuable' || !(TIER as readonly string[]).includes(placed.item.rarity)) return null
    if (def.openable || def.id.startsWith('ev_') || def.id === 'v_idtag' || def.id === 'v_butterfly') return null // 官方：联动/活动/任务收集品不收
    // 消耗 1 件
    placed.item.count -= 1
    if (placed.item.count <= 0) removeItem(this.backpack, uid)
    const lampUsed = RAVEN_CANDLES - lamp.left
    const outcome = rollRavenOutcome(lampUsed)
    lamp.left--
    uiState.ravenLamp = { idx: uiState.ravenLamp.idx, left: lamp.left }
    // 代币与累计次数入账
    const ts = loadTrickster()
    ts.ravenTotal++
    ts.tokens += RAVEN_TOKENS[outcome]
    saveTrickster(ts)
    // 灯盏随蜡烛烧尽而暗淡
    lamp.lantern.emissiveIntensity = 0.25 + 1.15 * (lamp.left / RAVEN_CANDLES)
    // 产出池：排除活动/任务/联动收集品的普通变卖物
    const poolAll = Object.values(ITEMS).filter(d => d.kind === 'valuable' && !d.openable && !d.id.startsWith('ev_') && d.id !== 'v_idtag' && d.id !== 'v_butterfly')
    const byRarity = (r: string, exclude?: string) => poolAll.filter(d => d.rarity === r && d.id !== exclude)
    const ti = (TIER as readonly string[]).indexOf(placed.item.rarity)
    let outDef: typeof def | null = null
    if (outcome === 'surprise') {
      const up = byRarity(TIER[Math.min(ti + 1, 2)], def.id)
      outDef = up.length ? up[Math.floor(Math.random() * up.length)] : null
    } else if (outcome === 'equal') {
      const eq = byRarity(placed.item.rarity, def.id)
      outDef = eq.length ? eq[Math.floor(Math.random() * eq.length)] : null
    } else if (outcome === 'down') {
      const dn = byRarity(ti > 0 ? TIER[ti - 1] : 'blue', def.id)
      outDef = dn.length ? dn[Math.floor(Math.random() * dn.length)] : null
    }
    let msg: string
    if (outcome === 'trick' || !outDef) {
      msg = outcome === 'trick'
        ? `🐦‍⬛ 渡鸦丢下一句「谢了伙计」，叼着你的「${def.name}」飞得没影……（捣蛋代币 +${RAVEN_TOKENS[outcome]}）`
        : `🐦‍⬛ 渡鸦歪头看了半天，把「${def.name}」没收了（捣蛋代币 +${RAVEN_TOKENS[outcome]}）`
    } else {
      const it = makeItem(outDef.id, 1)
      if (!autoPlace(this.backpack, it)) {
        // 背包装不下：掉在路灯旁的盒子里
        const m = buildDeathCrateMesh()
        m.position.set(lamp.x + 0.8, lamp.floorY + 0.35, lamp.z + 0.8)
        this.world.scene.add(m)
        const grid = makeGrid(6, 4)
        autoPlace(grid, it)
        this.world.containers.push({ id: `raven${Date.now()}`, mesh: m, pos: new THREE.Vector3(lamp.x + 0.8, lamp.floorY + 0.5, lamp.z + 0.8), grid, searched: true, title: '渡鸦的还礼', luck: 0, enemyDrop: true })
      }
      if (outcome === 'surprise') msg = `🐦‍⬛ 惊喜！礼花炸响——「${def.name}」变成了「${outDef.name}」！（捣蛋代币 +${RAVEN_TOKENS[outcome]}）`
      else if (outcome === 'equal') msg = `🐦‍⬛ 等价互换：「${def.name}」→「${outDef.name}」（捣蛋代币 +${RAVEN_TOKENS[outcome]}）`
      else msg = `🐦‍⬛ 掉价了……「${def.name}」→「${outDef.name}」（捣蛋代币 +${RAVEN_TOKENS[outcome]}）`
    }
    // 蜡烛烧尽：路灯作废
    if (lamp.left <= 0) {
      this.world.scene.remove(lamp.mesh)
      this.world.mapMarkers = this.world.mapMarkers.filter(mk => mk.kind !== 'raven' || Math.hypot(mk.x - lamp.x, mk.z - lamp.z) > 0.5)
      uiState.mapMarkers = this.world.mapMarkers
      uiState.ravenOpen = false
      uiState.ravenLamp = null
      msg += '｜🕯️ 蜡烛烧尽，这盏路灯的渡鸦飞走了'
    }
    sfx.search()
    this.syncGrids()
    notify()
    return msg
  }

  /** 关闭渡鸦提交面板 */
  closeRaven() {
    uiState.ravenOpen = false
    uiState.ravenLamp = null
    notify()
  }

  private spawnWarVehicles() {
    const list = WAR_VEHICLE_LOADOUT[this.warMode] ?? WAR_VEHICLE_LOADOUT.tdm
    const base = this.world.playerSpawn
    list.forEach((id, i) => {
      const def = VEHICLES[id]
      if (!def) return
      const { group, turret, rotor } = this.buildVehicleMesh(def, false)
      const ang = (i / list.length) * Math.PI * 2 + 0.6
      const x = base.x + Math.cos(ang) * (3.4 + i * 2.2)
      const z = base.z + Math.sin(ang) * (3.4 + i * 2.2)
      const y = def.fly ? 0 : this.groundHeightAt(x, z, base.y)
      group.position.set(x, y, z)
      const yaw = Math.atan2(-base.x, -base.z) // 朝向战场中心
      group.rotation.y = yaw
      this.world.scene.add(group)
      this.vehicles.push({ def, group, turret, rotor, hp: def.hp, enemy: false, yaw, fireT: 0, aiT: 0, alt: 0 })
    })
    this.toast(`🛻 战场载具已就位：${list.map(id => VEHICLES[id].name).join(' / ')}——靠近按 F 驾驶`, 'cyan')
  }

  /** 敌方载具增援（AI 驾驶） */
  private spawnEnemyVehicle() {
    const pool = this.warMode === 'ad' ? ['tank', 'lav', 'lav'] : ['lav', 'buggy', 'buggy']
    const def = VEHICLES[pool[Math.floor(Math.random() * pool.length)]]
    const sp = this.warEnemySpawnPos()
    const { group, turret, rotor } = this.buildVehicleMesh(def, true)
    group.position.set(sp.x + (Math.random() - 0.5) * 6, this.groundHeightAt(sp.x, sp.z, sp.y ?? 0), sp.z + (Math.random() - 0.5) * 6)
    const yaw = Math.atan2(this.pos.x - group.position.x, this.pos.z - group.position.z)
    group.rotation.y = yaw
    this.world.scene.add(group)
    this.enemyVehicles.push({ def, group, turret, rotor, hp: def.hp, enemy: true, yaw, fireT: 0, aiT: 0, alt: 0 })
    uiState.killFeed = [`⚠️ 敌方${def.name}入场！`, ...uiState.killFeed].slice(0, 4)
    this.toast(`⚠️ 敌方${def.name}入场！用爆炸物或集火摧毁它`, 'red')
    notify()
  }

  /** F 驾驶/下车 */
  private vehicleInteract(): boolean {
    if (!this.war) return false
    if (this.vehicle) { this.exitVehicle(); return true }
    for (const v of this.vehicles) {
      if (v.hp <= 0) continue
      const d = Math.hypot(v.group.position.x - this.pos.x, v.group.position.z - this.pos.z)
      if (d < 4) { this.enterVehicle(v); return true }
    }
    return false
  }

  private enterVehicle(v: WarVehicle) {
    this.vehicle = v
    this.vehThrottle = 0
    v.alt = v.def.fly ? v.group.position.y : 0
    uiState.vehicle = { name: v.def.name, icon: v.def.icon, hp: Math.ceil(v.hp), maxHp: v.def.hp, weapon: v.def.weapon.name }
    this.toast(`${v.def.icon} 驾驶 ${v.def.name}：W/S 油门 · A/D 转向 · 左键 ${v.def.weapon.name}${v.def.fly ? ' · 空格/C 升降' : ''} · F 下车`, 'cyan')
    notify()
  }

  private exitVehicle() {
    const v = this.vehicle
    if (!v) return
    // 下车到车侧
    const sx = v.group.position.x + Math.cos(v.yaw) * 3
    const sz = v.group.position.z - Math.sin(v.yaw) * 3
    const gy = this.groundHeightAt(sx, sz, v.group.position.y)
    this.pos.set(sx, gy + EYE, sz)
    this.vehicle = null
    this.vehThrottle = 0
    uiState.vehicle = null
    this.toast('已下车', 'white')
    notify()
  }

  /** 载具驾驶（替代步行移动） */
  private vehicleDrive(dt: number) {
    const v = this.vehicle
    if (!v) return
    const def = v.def
    // 转向：A 左 D 右（地面载具需有油门才灵活，直升机原地可转）
    const turnIn = (this.keys.has('a') ? 1 : 0) - (this.keys.has('d') ? 1 : 0)
    const turnMul = def.fly ? 1 : (Math.abs(this.vehThrottle) > 0.05 ? 1 : 0.35)
    v.yaw += turnIn * def.turn * turnMul * dt
    // 油门：W 前 S 倒（倒车减半）
    const thIn = (this.keys.has('w') ? 1 : 0) - (this.keys.has('s') ? 0.55 : 0)
    this.vehThrottle = THREE.MathUtils.lerp(this.vehThrottle, thIn, Math.min(1, dt * 2.5))
    const f = new THREE.Vector3(Math.sin(v.yaw), 0, Math.cos(v.yaw))
    const nx = v.group.position.x + f.x * this.vehThrottle * def.speed * dt
    const nz = v.group.position.z + f.z * this.vehThrottle * def.speed * dt
    if (!this.playerCollide(nx, nz)) {
      v.group.position.x = nx
      v.group.position.z = nz
    } else {
      this.vehThrottle = 0
    }
    // 高度
    if (def.fly) {
      if (this.keys.has(' ')) v.alt = Math.min(def.maxY ?? 30, v.alt + 9 * dt)
      if (this.keys.has('c')) v.alt = Math.max(0, v.alt - 9 * dt)
      v.group.position.y = v.alt
      if (v.alt > (def.minY ?? 5) && this.vehThrottle === 0 && turnIn === 0) v.group.rotation.z = Math.sin(performance.now() / 600) * 0.02 // 悬停微晃
      else v.group.rotation.z = 0
    } else {
      v.group.position.y = this.groundHeightAt(nx, nz, v.group.position.y)
    }
    v.group.rotation.y = v.yaw
    // 炮塔跟随玩家视角；旋翼旋转
    v.turret.rotation.y = this.yaw - v.yaw + Math.PI
    if (v.rotor) v.rotor.rotation.y += dt * 25
    // 玩家吸附到驾驶位
    this.pos.set(v.group.position.x, v.group.position.y + (def.fly ? 2.2 : 2.6), v.group.position.z)
    // HUD 同步
    if (uiState.vehicle && Math.abs(uiState.vehicle.hp - v.hp) > 0.5) {
      uiState.vehicle = { ...uiState.vehicle, hp: Math.max(0, Math.ceil(v.hp)) }
      notify()
    }
  }

  /** 载具开火 */
  private vehicleFire() {
    const v = this.vehicle
    if (!v) return
    const w = v.def.weapon
    const now = performance.now()
    if (now - v.fireT < w.interval) return
    v.fireT = now
    this.muzzleFlash.intensity = 3
    sfx.shot(w.dmg > 60)
    const origin = this.camera.position.clone()
    const dir = new THREE.Vector3()
    this.camera.getWorldDirection(dir)
    // 障碍遮挡
    const rc = new THREE.Raycaster(origin, dir, 0, w.range)
    const oHits = rc.intersectObjects(this.world.obstacleMeshes, false)
    const oDist = oHits.length ? oHits[0].distance : Infinity
    if (w.splash > 0) {
      // 炮弹/火箭：找落点（敌人 / 地面 / 障碍）后 AOE
      let dist = Math.min(oDist, w.range)
      const eHit = this.enemies.raycast(origin, dir, w.range)
      if (eHit && eHit.point.distanceTo(origin) < dist) dist = eHit.point.distanceTo(origin)
      if (dir.y < -0.02) { // 打地面
        const tGround = (0.2 - origin.y) / dir.y
        if (tGround > 0 && tGround < dist) dist = tGround
      }
      const point = origin.clone().add(dir.clone().multiplyScalar(dist))
      this.spawnTracer(origin.clone().add(dir.clone().multiplyScalar(1.5)), point, 0xffd28a)
      this.spawnSpark(point, 0xff7a3c)
      sfx.boom()
      this.splashVsEnemies(point, w.splash + 1.8, w.dmg)
      this.splashVsEnemyVehicles(point, w.splash + 1.8, w.dmg, true)
    } else {
      // 车载机枪：直射
      const eHit = this.enemies.raycast(origin, dir, w.range)
      if (eHit && eHit.point.distanceTo(origin) < oDist) {
        this.spawnTracer(origin, eHit.point, 0xffd28a)
        this.spawnSpark(eHit.point, 0xff7a5a)
        uiState.hitMarker = performance.now()
        sfx.hit()
        if (this.enemies.damage(eHit.enemy, w.dmg)) this.onEnemyKilled(eHit.enemy)
      } else {
        const vHit = this.raycastEnemyVehicles(origin, dir, Math.min(oDist, w.range))
        const end = vHit ? vHit.point : origin.clone().add(dir.clone().multiplyScalar(Math.min(oDist, w.range)))
        this.spawnTracer(origin, end, 0xffd28a)
        if (vHit) { this.spawnSpark(vHit.point, 0xffd28a); this.damageVehicle(vHit.v, w.dmg, true) }
      }
    }
    notify()
  }

  /** 射线检测敌方载具（简化为包围球） */
  private raycastEnemyVehicles(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): { v: WarVehicle; point: THREE.Vector3; dist: number } | null {
    let best: { v: WarVehicle; point: THREE.Vector3; dist: number } | null = null
    for (const v of this.enemyVehicles) {
      if (v.hp <= 0) continue
      const c = v.group.position.clone()
      c.y += v.def.fly ? 1 : 1.1
      const r = v.def.id === 'tank' ? 2.6 : v.def.id === 'lav' ? 2.2 : v.def.fly ? 2.2 : 1.6
      const toC = c.clone().sub(origin)
      const along = toC.dot(dir)
      if (along < 0 || along > maxDist) continue
      const perp = Math.sqrt(Math.max(0, toC.lengthSq() - along * along))
      if (perp < r && (!best || along < best.dist)) best = { v, point: origin.clone().add(dir.clone().multiplyScalar(along)), dist: along }
    }
    return best
  }

  /** 载具掉血；byBullet 适用枪械减免 */
  private damageVehicle(v: WarVehicle, dmg: number, byBullet: boolean) {
    if (v.hp <= 0) return
    v.hp -= byBullet ? dmg * (1 - v.def.bulletResist) : dmg
    if (v.hp > 0) return
    // 击毁：爆炸 AOE
    const p = v.group.position.clone()
    this.spawnSpark(p.clone().setY(p.y + 1), 0xff7a3c)
    sfx.boom()
    this.world.scene.remove(v.group)
    if (v.enemy) {
      this.enemyVehicles = this.enemyVehicles.filter(x => x !== v)
      // 击毁计入战果（对齐官方：载具击毁计击杀）
      this.kills += 2
      uiState.kills = this.kills
      this.warStreak += 1
      if (this.warStreak > this.warBestStreak) this.warBestStreak = this.warStreak
      this.scoreUs += 2
      uiState.warScoreUs = this.scoreUs
      uiState.warStreak = this.warStreak
      uiState.killFeed = [`💥 击毁敌方${v.def.name}！`, ...uiState.killFeed].slice(0, 4)
      const vs = loadVehicles()
      vs.destroyed++
      saveVehicles(vs)
      reportWarKill('vehDestroy') // 钢铁洪流再临/绝地反击：击毁敌方载具
      // 爆炸波及周围敌人
      this.splashVsEnemies(p, 5, 90)
    } else {
      this.vehicles = this.vehicles.filter(x => x !== v)
      if (this.vehicle === v) {
        // 载具被击毁：强制跳车 + 爆炸伤害
        this.exitVehicle()
        this.hp -= 55
        uiState.hp = Math.max(0, this.hp)
        uiState.damageFlash = performance.now()
        sfx.hurt()
        this.toast(`💥 载具被击毁！你被甩出车外`, 'red')
        if (this.hp <= 0 && this.war) { this.hp = 0; uiState.hp = 0; this.respawnT = 4 }
        notify()
      }
    }
  }

  /** 范围伤害：对敌人 */
  private splashVsEnemies(point: THREE.Vector3, r: number, dmg: number) {
    for (const e of [...this.enemies.enemies]) {
      if (e.dead) continue
      const de = Math.hypot(e.group.position.x - point.x, e.group.position.z - point.z)
      if (de < r && this.enemies.damage(e, dmg * (1 - de / r))) this.onEnemyKilled(e)
    }
  }

  /** 范围伤害：对敌方载具 */
  private splashVsEnemyVehicles(point: THREE.Vector3, r: number, dmg: number, full: boolean) {
    for (const v of [...this.enemyVehicles]) {
      if (v.hp <= 0) continue
      const dv = Math.hypot(v.group.position.x - point.x, v.group.position.z - point.z)
      if (dv < r + 1.5) this.damageVehicle(v, dmg * (1 - dv / (r + 1.5)), !full)
    }
  }

  /** 敌方载具 AI + 增援计时（warTick 调用） */
  private vehicleTick(dt: number) {
    // 增援
    this.vehSpawnT -= dt
    const maxEnemy = this.warMode === 'ad' ? 2 : 1
    if (this.vehSpawnT <= 0 && this.enemyVehicles.filter(v => v.hp > 0).length < maxEnemy) {
      this.vehSpawnT = 70
      this.spawnEnemyVehicle()
    }
    // AI：向目标点机动，接近玩家/队友后开火
    for (const v of this.enemyVehicles) {
      if (v.hp <= 0) continue
      v.aiT -= dt
      // 目标：攻防=当前据点，死斗=玩家
      const goal = this.warMode === 'ad' && this.capPoints[this.capIdx]
        ? this.capPoints[this.capIdx].pos
        : this.pos
      const gp = v.group.position
      const toGoal = Math.atan2(goal.x - gp.x, goal.z - gp.z)
      let dyaw = toGoal - v.yaw
      while (dyaw > Math.PI) dyaw -= Math.PI * 2
      while (dyaw < -Math.PI) dyaw += Math.PI * 2
      const distGoal = Math.hypot(goal.x - gp.x, goal.z - gp.z)
      // 近距交战对象：玩家或最近队友
      let tgtPos: THREE.Vector3 | null = null
      let tgtAlly: Enemy | null = null
      const dp = Math.hypot(this.pos.x - gp.x, this.pos.z - gp.z)
      let bd = dp
      if (this.allies) for (const a of this.allies.enemies) {
        if (a.dead) continue
        const da = a.group.position.distanceTo(gp)
        if (da < bd) { bd = da; tgtAlly = a }
      }
      if (bd < 55) tgtPos = tgtAlly ? tgtAlly.group.position : this.pos
      if (Math.abs(dyaw) > 0.08 && distGoal > 14 && !tgtPos) {
        v.yaw += THREE.MathUtils.clamp(dyaw, -v.def.turn * 0.7 * dt, v.def.turn * 0.7 * dt)
      }
      if (!tgtPos && distGoal > 14) {
        // 向目标机动
        const f = new THREE.Vector3(Math.sin(v.yaw), 0, Math.cos(v.yaw))
        const nx = gp.x + f.x * v.def.speed * 0.65 * dt
        const nz = gp.z + f.z * v.def.speed * 0.65 * dt
        gp.x = nx; gp.z = nz
        gp.y = this.groundHeightAt(nx, nz, gp.y)
      }
      v.group.rotation.y = v.yaw
      if (v.rotor) v.rotor.rotation.y += dt * 25
      // 开火
      if (tgtPos && v.aiT <= 0) {
        v.aiT = v.def.weapon.interval / 1000 * 2.5
        const from = gp.clone(); from.y += 1.6
        const aim = tgtPos.clone(); aim.y += 1.2
        // 炮塔指向目标
        const face = Math.atan2(aim.x - gp.x, aim.z - gp.z)
        v.turret.rotation.y = face - v.yaw + Math.PI
        const hitP = Math.random() < (tgtAlly ? 0.5 : 0.38)
        const end = hitP ? aim : aim.clone().add(new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 5))
        this.spawnTracer(from, end, 0xff6a4a)
        sfx.enemyShot()
        if (v.def.weapon.splash > 0) {
          this.spawnSpark(end, 0xff7a3c)
          sfx.boom()
          // 溅射对玩家/队友/玩家载具
          const dp2 = Math.hypot(this.pos.x - end.x, this.pos.z - end.z)
          if (dp2 < v.def.weapon.splash + 1.5 && hitP) {
            if (this.vehicle) this.damageVehicle(this.vehicle, v.def.weapon.dmg * 0.8, false)
            else if (this.hp > 0 && this.protectT <= 0) {
              this.hp -= v.def.weapon.dmg * 0.3
              uiState.hp = Math.max(0, this.hp)
              uiState.damageFlash = performance.now()
              sfx.hurt()
              if (this.hp <= 0 && this.war) { this.hp = 0; uiState.hp = 0; this.respawnT = 4 }
            }
          }
          if (this.allies) for (const a of [...this.allies.enemies]) {
            if (a.dead) continue
            const da = a.group.position.distanceTo(end)
            if (da < v.def.weapon.splash + 1 && this.allies.damage(a, v.def.weapon.dmg * 0.5, gp)) this.onAllyDeath(a)
          }
        } else if (hitP) {
          if (tgtAlly && this.allies) {
            if (this.allies.damage(tgtAlly, v.def.weapon.dmg * 0.8, gp)) this.onAllyDeath(tgtAlly)
          } else if (this.vehicle) {
            this.damageVehicle(this.vehicle, v.def.weapon.dmg, true)
          } else if (this.hp > 0 && this.protectT <= 0) {
            this.hp -= v.def.weapon.dmg * 0.4
            uiState.hp = Math.max(0, this.hp)
            uiState.damageFlash = performance.now()
            sfx.hurt()
            if (this.hp <= 0 && this.war) { this.hp = 0; uiState.hp = 0; this.respawnT = 4 }
          }
        }
      }
    }
  }

  private spawnAllies() {
    this.allies = new EnemyManager(this.world.scene, this.world.colliders)
    for (let i = 0; i < 5; i++) this.spawnAlly(Game.ALLY_KINDS[i % Game.ALLY_KINDS.length])
  }

  private spawnAlly(kind: EnemyKind) {
    if (!this.allies) return
    const base = this.world.playerSpawn
    const ang = Math.random() * Math.PI * 2
    const p = new THREE.Vector3(
      base.x + Math.cos(ang) * (2.5 + Math.random() * 3.5), base.y,
      base.z + Math.sin(ang) * (2.5 + Math.random() * 3.5))
    const name = `战友·${Game.ALLY_NAMES[Math.floor(Math.random() * Game.ALLY_NAMES.length)]}`
    const ally = this.allies.spawn(p, 1, {
      kind, name, hp: 150, dmg: 10, speed: 4.4, acc: 0.05, fireGap: 1.2, patrolRadius: 16, armor: 0x2563eb,
    })
    ally.bar.material.color.setHex(0x38bdf8) // 蓝色血条区分敌我
  }

  /** 攻防战：建造 A/B/C 据点（旗杆 + 旗帜 + 光环 + 光源） */
  private buildCapturePoints() {
    this.capPoints = []
    if (this.warMode !== 'ad') return
    const defs = Game.CAPTURE_POINTS[this.world.mapId] ?? Game.CAPTURE_POINTS.blocks
    this.capGroup = new THREE.Group()
    const labels = ['A', 'B', 'C']
    defs.forEach((d, i) => {
      const g = new THREE.Group()
      g.position.set(d.x, 0, d.z)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.6 }))
      pole.position.y = 2.1
      const flag = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 0.07),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }))
      flag.position.set(0.7, 3.6, 0)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.18, 8, 44),
        new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.75 }))
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.14
      const light = new THREE.PointLight(0xef4444, 14, 20)
      light.position.y = 3
      g.add(pole); g.add(flag); g.add(ring); g.add(light)
      this.capGroup!.add(g)
      this.capPoints.push({ pos: new THREE.Vector3(d.x, 0, d.z), label: labels[i], ring, flag, light })
    })
    this.world.scene.add(this.capGroup)
  }

  /** 队友 AI：索敌 → 交战/机动；无目标时向据点（攻防）或玩家（死斗）靠拢 */
  private alliesTick(dt: number) {
    const mgr = this.allies
    if (!mgr) return
    const obstacles = this.world.obstacleMeshes
    for (const a of mgr.enemies) {
      if (a.dead) continue
      const pos = a.group.position
      let best: Enemy | null = null
      let bestD = 70
      for (const e of this.enemies.enemies) {
        if (e.dead) continue
        const d = pos.distanceTo(e.group.position)
        if (d >= bestD) continue
        const eye = e.group.position.clone(); eye.y = e.baseY + 1.5
        if (mgr.canSee(a, eye, obstacles)) { best = e; bestD = d }
      }
      let moveDir: THREE.Vector3 | null = null
      if (best) {
        const tp = best.group.position
        const face = Math.atan2(tp.x - pos.x, tp.z - pos.z)
        let dyaw = face - a.group.rotation.y
        while (dyaw > Math.PI) dyaw -= Math.PI * 2
        while (dyaw < -Math.PI) dyaw += Math.PI * 2
        a.group.rotation.y += dyaw * Math.min(1, dt * 8)
        const to = tp.clone().sub(pos); to.y = 0
        if (bestD > 22) moveDir = to.clone().normalize()
        else {
          const strafe = new THREE.Vector3(-to.z, 0, to.x).normalize()
            .multiplyScalar(Math.sin(performance.now() / 850 + a.id) > 0 ? 1 : -1)
          if (bestD < 8) strafe.add(to.clone().normalize().multiplyScalar(-0.5))
          moveDir = strafe.normalize()
        }
        a.fireTimer -= dt
        if (a.fireTimer <= 0) {
          a.fireTimer = (0.75 + Math.random() * 0.8) * a.fireGap
          this.allyShoot(a, best, bestD)
        }
      } else {
        let tgt: THREE.Vector3
        if (this.warMode === 'ad' && this.capPoints[this.capIdx]) tgt = this.capPoints[this.capIdx].pos
        else if (pos.distanceTo(this.pos) > 24) tgt = this.pos
        else {
          if (pos.distanceTo(a.patrolTarget) < 3) {
            const ang = Math.random() * Math.PI * 2
            a.patrolTarget = new THREE.Vector3(
              THREE.MathUtils.clamp(pos.x + Math.cos(ang) * 25, -this.world.size / 2 + 5, this.world.size / 2 - 5), 0,
              THREE.MathUtils.clamp(pos.z + Math.sin(ang) * 25, -this.world.size / 2 + 5, this.world.size / 2 - 5))
          }
          tgt = a.patrolTarget
        }
        const to = tgt.clone().sub(pos); to.y = 0
        if (to.length() > 4) {
          moveDir = to.normalize()
          const face = Math.atan2(moveDir.x, moveDir.z)
          let dyaw = face - a.group.rotation.y
          while (dyaw > Math.PI) dyaw -= Math.PI * 2
          while (dyaw < -Math.PI) dyaw += Math.PI * 2
          a.group.rotation.y += dyaw * Math.min(1, dt * 6)
        }
      }
      // 避险：火焰/蒸汽危险区 & 炮击红圈 → 优先撤离
      for (const h of this.world.hazards ?? []) {
        if (h.type === 'artillery') continue
        const d = Math.hypot(pos.x - h.x, pos.z - h.z)
        if (d < h.r + 1.5 && !(h.type === 'steam' && (h.phase ?? 0) === 0)) {
          moveDir = new THREE.Vector3(pos.x - h.x, 0, pos.z - h.z).normalize()
          break
        }
      }
      for (const s of this.artyStrikes) {
        if (Math.hypot(pos.x - s.x, pos.z - s.z) < 7) {
          moveDir = new THREE.Vector3(pos.x - s.x, 0, pos.z - s.z).normalize()
          break
        }
      }
      if (moveDir) {
        const sp = a.speed * (best ? 0.8 : 1)
        const nx = pos.x + moveDir.x * sp * dt
        const nz = pos.z + moveDir.z * sp * dt
        if (!mgr.collide(nx, pos.z, a.baseY)) pos.x = nx
        if (!mgr.collide(pos.x, nz, a.baseY)) pos.z = nz
        pos.y = a.baseY + Math.abs(Math.sin(performance.now() / 180 + a.id)) * 0.05
      }
      const ratio = Math.max(0, a.hp / a.maxHp)
      a.bar.scale.x = 1.05 * ratio
      a.bar.position.x = -(1.05 * (1 - ratio)) / 2
    }
  }

  /** 队友开火：蓝色曳光，命中判定后伤及敌人 */
  private allyShoot(a: Enemy, target: Enemy, dist: number) {
    const from = a.group.position.clone(); from.y = a.baseY + 1.4
    const aim = target.group.position.clone(); aim.y = target.baseY + 1.2
    const hitChance = THREE.MathUtils.clamp(0.62 + a.acc - dist * 0.016, 0.18, 0.72)
    const hit = Math.random() < hitChance
    sfx.enemyShot()
    const to = hit
      ? aim.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3))
      : aim.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 4))
    this.spawnTracer(from, to, 0x53b7ff)
    if (hit && !target.dead) {
      const killed = this.enemies.damage(target, a.dmg, a.group.position)
      if (killed) this.onAllyKill(a, target)
    }
  }

  /** 队友击杀敌人：记我方比分，掉落清理 */
  private onAllyKill(a: Enemy, e: Enemy) {
    this.scoreUs++
    uiState.warScoreUs = this.scoreUs
    uiState.killFeed = [`💙 ${a.name} 击毙 ${e.name}`, ...uiState.killFeed].slice(0, 4)
    this.enemies.remove(e)
    sfx.kill()
    notify()
  }

  /** 队友阵亡：记敌方比分/扣兵力，6 秒后复活 */
  private onAllyDeath(a: Enemy, killer?: Enemy) {
    if (this.warMode === 'ad') {
      this.tickets--
      uiState.warTickets = Math.max(0, this.tickets)
    } else {
      this.scoreThem++
      uiState.warScoreThem = this.scoreThem
    }
    uiState.killFeed = [`💔 ${a.name} 被${killer ? ` ${killer.name} ` : ''}击倒`, ...uiState.killFeed].slice(0, 4)
    this.allies?.remove(a)
    this.allyRespawnQ.push({ t: 6, kind: a.kind })
    notify()
  }

  /** 攻防战：占领逻辑 + 据点视觉 */
  private adTick(dt: number) {
    const pt = this.capPoints[this.capIdx]
    if (!pt) return
    const inZone = (p: THREE.Vector3) => Math.hypot(p.x - pt.pos.x, p.z - pt.pos.z) < 6.5
    let atk = 0, def = 0
    if (this.hp > 0 && inZone(this.pos)) atk++
    if (this.allies) for (const a of this.allies.enemies) if (!a.dead && inZone(a.group.position)) atk++
    for (const e of this.enemies.enemies) if (!e.dead && inZone(e.group.position)) def++
    const contested = atk > 0 && def > 0
    if (atk > 0 && def === 0) this.capProg = Math.min(100, this.capProg + dt * (9 + 5 * (atk - 1)))
    else if (atk === 0) this.capProg = Math.max(0, this.capProg - dt * 5)
    uiState.warCapProg = Math.round(this.capProg)
    uiState.warCapIdx = this.capIdx
    uiState.warCapHot = contested
    const flash = performance.now() % 600 < 300
    const color = contested ? (flash ? 0xfacc15 : 0xef4444) : this.capProg > 0 ? 0xf59e0b : 0xef4444
    ;(pt.flag.material as THREE.MeshBasicMaterial).color.setHex(color)
    ;(pt.ring.material as THREE.MeshBasicMaterial).color.setHex(color)
    pt.light.color.setHex(color)
    if (this.capProg >= 100) {
      ;(pt.flag.material as THREE.MeshBasicMaterial).color.setHex(0x3b82f6)
      ;(pt.ring.material as THREE.MeshBasicMaterial).color.setHex(0x3b82f6)
      pt.light.color.setHex(0x3b82f6)
      uiState.killFeed = [`🚩 ${pt.label} 点已占领！`, ...uiState.killFeed].slice(0, 4)
      this.toast(`🚩 攻占 ${pt.label} 点！${this.capIdx < 2 ? '向下一个据点推进！' : ''}`, 'cyan')
      sfx.kill()
      this.capIdx++
      this.capProg = 0
      uiState.warCapIdx = this.capIdx
      notify()
    }
  }

  /** 当前局势下的战果（提前撤离结算用） */
  private warResultNow(): 'win' | 'lose' | 'draw' {
    if (this.warMode === 'ad') return this.capIdx >= 3 ? 'win' : 'lose'
    return this.scoreUs > this.scoreThem ? 'win' : this.scoreUs < this.scoreThem ? 'lose' : 'draw'
  }

  private onPlayerDeath(): boolean {
    if (!this.war) return false
    this.hp = 0; uiState.hp = 0
    this.respawnT = 3
    uiState.warRespawn = 3
    uiState.warDeaths++
    this.warStreak = 0; uiState.warStreak = 0
    this.firing = false
    if (this.warMode === 'ad') { this.tickets--; uiState.warTickets = Math.max(0, this.tickets) }
    else { this.scoreThem++; uiState.warScoreThem = this.scoreThem }
    uiState.killFeed = ['☠️ 你被击倒了，3 秒后重返战场', ...uiState.killFeed].slice(0, 4)
    sfx.dead()
    notify()
    return true
  }


  // ================= 大战场环境机制 =================
  /** 烬区火焰 / 贯穿蒸汽 / 堑壕战迫击炮：每帧驱动 */
  private hazardTick(dt: number) {
    const hazards = this.world.hazards
    if (!hazards || !hazards.length) return
    const now = performance.now()
    this.hazardToastT -= dt
    for (const h of hazards) {
      if (h.type === 'fire') {
        // 火焰闪烁 + 火光脉动
        for (const f of h.flames ?? []) f.scale.y = 0.75 + Math.sin(now / 95 + f.position.x * 9 + h.x) * 0.3
        if (h.light) h.light.intensity = 7 + Math.sin(now / 120 + h.z) * 2.4
        this.hazardZoneDamage(h, 7, dt, '🔥 烈焰灼伤！快离开火场！')
      } else if (h.type === 'steam') {
        h.t += dt
        const phase = h.phase ?? 0
        const idleLen = 5.5 + (Math.abs(h.x * 7) % 3) // 各喷口错开节奏
        if (phase === 0 && h.t > idleLen) {
          h.phase = 1; h.t = 0
          if (Math.hypot(this.pos.x - h.x, this.pos.z - h.z) < 22) this.toast('💨 蒸汽阀嘶嘶作响……', 'white')
        } else if (phase === 1 && h.t > 1.1) { h.phase = 2; h.t = 0 }
        else if (phase === 2 && h.t > 2.6) { h.phase = 0; h.t = 0 }
        if (h.jet) {
          const target = h.phase === 2 ? 1 : (h.phase === 1 ? 0.22 : 0.02)
          h.jet.scale.y += (target - h.jet.scale.y) * Math.min(1, dt * 5)
          h.jet.visible = h.jet.scale.y > 0.06
          if (h.phase === 2) h.jet.rotation.y += dt * 1.5
        }
        if (h.phase === 2) this.hazardZoneDamage(h, 14, dt, '💨 蒸汽烫伤！')
      } else if (h.type === 'tide') {
        // 天际港潮汐：水面约 56s 一个涨落周期，涨潮淹没低栈桥（对应官方：天际港动态水位）
        h.t += dt
        if (h.jet) h.jet.position.y = 0.32 + Math.sin(h.t / 9) * 0.55
      } else if (h.type === 'artillery') {
        h.t -= dt
        if (h.t <= 0) {
          h.t = 24 + Math.random() * 12
          this.toast('💥 迫击炮齐射预警！远离红圈！', 'red')
          sfx.ui()
          for (let i = 0; i < 3; i++) {
            const x = (Math.random() - 0.5) * this.world.size * 0.76
            const z = (Math.random() - 0.5) * this.world.size * 0.5
            const ring = new THREE.Mesh(new THREE.RingGeometry(4.7, 5.4, 26),
              new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }))
            ring.rotation.x = -Math.PI / 2
            ring.position.set(x, 0.07, z)
            this.world.scene.add(ring)
            this.artyStrikes.push({ x, z, t: 2.4, ring })
          }
          notify()
        }
      }
    }
    // 炮击落地结算
    for (let i = this.artyStrikes.length - 1; i >= 0; i--) {
      const s = this.artyStrikes[i]
      s.t -= dt
      ;(s.ring.material as THREE.MeshBasicMaterial).opacity = 0.4 + Math.abs(Math.sin(now / 130)) * 0.5
      if (s.t > 0) continue
      this.world.scene.remove(s.ring)
      this.artyStrikes.splice(i, 1)
      this.spawnSpark(new THREE.Vector3(s.x, 0.5, s.z), 0xff7a3c)
      sfx.boom()
      const dp = Math.hypot(this.pos.x - s.x, this.pos.z - s.z)
      if (!s.friendly && dp < 5.5 && this.hp > 0 && this.protectT <= 0) {
        this.hp -= 55 * (1 - dp / 5.5)
        uiState.hp = Math.max(0, this.hp)
        uiState.damageFlash = now
        sfx.hurt()
        if (this.hp <= 0 && !this.onPlayerDeath()) { this.hp = 0; uiState.hp = 0; this.endRaid(false); return }
        notify()
      }
      if (this.allies) for (const a of [...this.allies.enemies]) {
        if (a.dead) continue
        const da = Math.hypot(a.group.position.x - s.x, a.group.position.z - s.z)
        if (!s.friendly && da < 5.5 && this.allies.damage(a, 90 * (1 - da / 5.5))) this.onAllyDeath(a)
      }
      for (const v of [...this.enemyVehicles]) {
        if (v.hp <= 0) continue
        const dv = Math.hypot(v.group.position.x - s.x, v.group.position.z - s.z)
        if (dv < 6.5) this.damageVehicle(v, 220 * (1 - dv / 6.5), false)
      }
      for (const e of [...this.enemies.enemies]) {
        if (e.dead) continue
        const de = Math.hypot(e.group.position.x - s.x, e.group.position.z - s.z)
        if (de < 5.5 && this.enemies.damage(e, 120 * (1 - de / 5.5))) {
          this.scoreUs++
          uiState.warScoreUs = this.scoreUs
          uiState.killFeed = [`💥 炮击击毙 ${e.name}`, ...uiState.killFeed].slice(0, 4)
          this.enemies.remove(e)
        }
      }
    }
  }

  /** 区域持续伤害（火焰/蒸汽）：玩家 + 队友 + 敌人 */
  private hazardZoneDamage(h: Hazard, dps: number, dt: number, toast: string) {
    const dp = Math.hypot(this.pos.x - h.x, this.pos.z - h.z)
    if (dp < h.r && this.hp > 0 && this.protectT <= 0) {
      this.hp -= dps * dt
      uiState.hp = Math.max(0, this.hp)
      uiState.damageFlash = performance.now()
      if (this.hazardToastT <= 0) { this.toast(toast, 'red'); this.hazardToastT = 2 }
      if (this.hp <= 0) { if (!this.onPlayerDeath()) { this.hp = 0; uiState.hp = 0; this.endRaid(false) } return }
    }
    if (this.allies) for (const a of [...this.allies.enemies]) {
      if (a.dead) continue
      if (Math.hypot(a.group.position.x - h.x, a.group.position.z - h.z) < h.r) {
        if (this.allies.damage(a, dps * dt)) this.onAllyDeath(a)
      }
    }
    for (const e of [...this.enemies.enemies]) {
      if (e.dead) continue
      if (Math.hypot(e.group.position.x - h.x, e.group.position.z - h.z) < h.r) {
        if (this.enemies.damage(e, dps * dt)) {
          this.scoreUs++
          uiState.warScoreUs = this.scoreUs
          uiState.killFeed = [`🔥 ${e.name} 倒毙于环境伤害`, ...uiState.killFeed].slice(0, 4)
          this.enemies.remove(e)
        }
      }
    }
  }

  /** 大战场每秒逻辑：倒计时 / 复活 / 双方补员 / 队友 AI / 模式胜负 / 脱战回血 / 弹药补给 */
  private warTick(rawDt: number) {
    this.warLeft -= rawDt
    uiState.warTime = Math.max(0, this.warLeft)
    // 阵亡复活倒数
    if (this.respawnT > 0) {
      this.respawnT -= rawDt
      this.firing = false
      uiState.warRespawn = Math.max(0, this.respawnT)
      if (this.respawnT <= 0) {
        const sp = this.world.playerSpawn
        this.pos.set(sp.x, sp.y + EYE, sp.z)
        this.hp = uiState.maxHp; uiState.hp = this.hp
        this.protectT = 2
        this.toast('💪 重返战场！2 秒无敌', 'cyan')
        notify()
      }
    }
    if (this.protectT > 0) this.protectT -= rawDt
    // 敌方补员：保持整队编制（死斗 6 / 攻防 8）
    const want = this.warMode === 'ad' ? 8 : 6
    const alive = this.enemies.aliveCount()
    if (alive < want) {
      for (let i = 0; i < want - alive; i++) {
        this.enemies.spawn(this.warEnemySpawnPos(), Math.floor(Math.random() * 3), { kind: this.warKindPool() })
      }
      uiState.killFeed = ['⚠️ 敌方增援抵达战场', ...uiState.killFeed].slice(0, 4)
    }
    // 队友复活队列：6 秒后重返战场
    for (let i = this.allyRespawnQ.length - 1; i >= 0; i--) {
      const r = this.allyRespawnQ[i]
      r.t -= rawDt
      if (r.t <= 0) {
        this.allyRespawnQ.splice(i, 1)
        this.spawnAlly(r.kind)
        uiState.killFeed = ['💙 战友增援抵达战场', ...uiState.killFeed].slice(0, 4)
      }
    }
    // 队友 AI
    this.alliesTick(rawDt)
    // 载具：敌方增援 + AI
    this.vehicleTick(rawDt)
    // 攻防：占领逻辑
    if (this.warMode === 'ad') this.adTick(rawDt)
    // 胜负判定
    if (this.warMode === 'tdm') {
      if (this.scoreUs >= 40 || this.scoreThem >= 40 || this.warLeft <= 0) {
        this.endWar(this.scoreUs > this.scoreThem ? 'win' : this.scoreUs < this.scoreThem ? 'lose' : 'draw')
        return
      }
    } else {
      if (this.capIdx >= 3) { this.endWar('win'); return }
      if (this.tickets <= 0 || this.warLeft <= 0) { this.endWar('lose'); return }
    }
    // 脱战 4 秒后回血（15/s）
    if (this.hp > 0 && this.hp < uiState.maxHp && performance.now() - this.lastHurtT > 4000) {
      this.hp = Math.min(uiState.maxHp, this.hp + 15 * rawDt)
      uiState.hp = Math.round(this.hp)
    }
    // 每 20 秒弹药补给
    this.warResupplyT -= rawDt
    if (this.warResupplyT <= 0) {
      this.warResupplyT = 20
      let topped = false
      for (const pl of this.backpack.placed) {
        const d = defOf(pl.item)
        if (d.kind !== 'ammo') continue
        pl.item.count = Math.min(d.stack ?? 60, pl.item.count + 30); topped = true
      }
      if (!topped) autoPlace(this.backpack, makeItem('a_ammo', 1))
      this.syncGrids()
      this.toast('📦 弹药补给已送达', 'cyan')
    }
  }

  private endWar(result: 'win' | 'lose' | 'draw' = 'win') {
    this.running = false
    this.firing = false
    this.vehicle = null
    uiState.vehicle = null
    uiState.ravenOpen = false
    uiState.ravenLamp = null
    uiState.phase = 'menu'
    try { document.exitPointerLock() } catch { /* 忽略 */ }
    const kills = uiState.kills
    const winBonus = result === 'win' ? 300 : 0
    // 「畅玩月保分」窗口：战功双倍
    const gold = (kills * 100 + this.warBestStreak * 50 + winBonus) * (warEventActive('baofen') ? 2 : 1)
    uiState.money += gold
    saveMoney(uiState.money)
    // 战绩存档
    try {
      const rec = JSON.parse(localStorage.getItem('mojin_war_record') ?? '{}')
      rec.bestKills = Math.max(rec.bestKills ?? 0, kills)
      rec.bestStreak = Math.max(rec.bestStreak ?? 0, this.warBestStreak)
      rec.wins = (rec.wins ?? 0) + (result === 'win' ? 1 : 0)
      rec.games = (rec.games ?? 0) + 1
      localStorage.setItem('mojin_war_record', JSON.stringify(rec))
    } catch { /* 忽略 */ }
    // 官方大战场专项活动战报（群星行动·贯穿封锁 / 战场畅玩月 / 逐命十字等）
    reportWarGame(result, kills, uiState.warSniper, this.warMode)
    reportD0Game() // 黑潮赛季补给：对局累计
    // 官方活动「洲末上分」：大战场对局通行证经验（周末 20:00-22:00 双倍，11/7-11/9）
    {
      const bp = loadBp()
      const lvres = gainBpXp(bp, zhoumoDoubleActive() ? 100 : 50)
      if (lvres.after > lvres.before) this.toast(`🎫 通行证升级 Lv.${lvres.before} → Lv.${lvres.after}！（洲末上分）`, 'cyan')
    }
    const modeName = this.warMode === 'ad' ? '攻防战' : '团队死斗'
    const title = result === 'win' ? `🏆 ${modeName} · 我方胜利` : result === 'lose' ? `💀 ${modeName} · 战败` : `⚔️ ${modeName} · 平局`
    const lines: string[] = []
    if (this.warMode === 'tdm') {
      lines.push(`🔵 我方 ${this.scoreUs} 杀 : ${this.scoreThem} 杀 🔴 敌方（先夺 40 杀获胜）`)
    } else {
      lines.push(result === 'win'
        ? '🚩 三处据点全部攻占，防线告破！'
        : this.tickets <= 0 ? '💔 进攻兵力耗尽，据点仍在敌手' : '⏱ 时间耗尽，未能攻占全部据点')
      lines.push(`🚩 攻占据点 ${Math.min(this.capIdx, 3)}/3 ｜ 剩余兵力 ${Math.max(0, this.tickets)}`)
    }
    lines.push(`💀 个人击杀 ${kills} 人 ｜ 阵亡 ${uiState.warDeaths} 次 ｜ 最高连杀 ${this.warBestStreak}`)
    lines.push(`💰 战功奖励 +${gold.toLocaleString()} 金币（击杀 ×100 + 最高连杀 ×50${winBonus ? ' + 胜利 300' : ''}）`)
    uiState.resultOpen = false
    uiState.campResult = { win: result === 'win', title, lines }
    notify()
  }

  private endRaid(extracted: boolean) {
    reportD0Game() // 黑潮赛季补给：对局累计（全模式等价镜像）
    // 第一步：无条件切换界面状态，保证玩家一定回到主页
    this.running = false
    this.firing = false
    this.activeLoot = null
    this.searchTarget = null
    this.searchT = -1
    uiState.invOpen = false
    uiState.lootGrid = null
    uiState.lootReveal = {}
    uiState.searching = -1
    uiState.extractProgress = -1
    uiState.bossPlay = null
    uiState.vehicle = null
    uiState.ravenOpen = false
    uiState.ravenLamp = null
    this.vehicle = null
    uiState.lastRaidExtracted = extracted
    uiState.phase = 'menu'
    uiState.resultOpen = true
    try { document.exitPointerLock() } catch { /* 忽略 */ }
    // 联机：发最终同步（死亡广播给房间其他人，组队对局可继续）
    if (this.vs) {
      const s = this.vs
      vsClient.versus.sync.mutate({
        roomId: s.roomId, playerId: s.playerId,
        x: this.pos.x, y: this.pos.y - EYE, z: this.pos.z, yaw: this.yaw,
        hp: Math.max(0, this.hp), gun: '', dead: !extracted,
        sinceId: this.vsSinceId,
      }).catch(() => undefined)
    }
    notify()
    // ===== 战役结算：独立存档进度，不影响摸金主模式经济 =====
    if (this.camp) {
      const lv = this.camp
      const ch = chapterOf(lv)
      this.camp = null
      uiState.campLevelId = null
      uiState.campObj = ''
      const win = extracted && this.campStage >= 2
      const save = loadCampaign()
      const times = save.cleared[lv.id] ?? 0
      const lines: string[] = []
      if (win) {
        const gold = clearReward(times, ch.rewardGold)
        uiState.money += gold
        saveMoney(uiState.money)
        lines.push(`💰 战役奖励 +${gold.toLocaleString()} 金币${times > 0 ? '（重复通关奖励递减）' : ''}`)
        save.cleared[lv.id] = times + 1
        lines.push(`✅ ${lv.name} —— 通关！（本章进度 ${ch.levels.filter(l => (save.cleared[l.id] ?? 0) > 0).length}/3）`)
        // 夺取目标：真的带出来了才进仓库（背包/保险箱里找到才算）
        {
          const got: typeof this.backpack.placed = []
          for (const g of [this.backpack, this.safebox]) {
            for (const pl of g.placed) if (pl.item.defId === lv.targetItem) got.push(pl)
          }
          if (got.length > 0) {
            const stash2 = loadStash()
            addToStash(stash2, got.map(pl => pl.item))
            uiState.stash = stash2
            lines.push(`🎒 夺取目标「${ITEMS[lv.targetItem].name}」已带出，存入仓库！`)
          } else {
            lines.push(`⚠️ 夺取目标「${ITEMS[lv.targetItem].name}」没有带出来（忘了拿/中途丢了）`)
          }
        }
        // 整章 3 关全部通关：才发章节专属纪念物 + 播报章节完成
        const chapterCleared = ch.levels.every(l => (save.cleared[l.id] ?? 0) > 0)
        save.rewarded = save.rewarded ?? {}
        if (chapterCleared && !save.rewarded[ch.chapter]) {
          save.rewarded[ch.chapter] = true
          const stash = loadStash()
          const item = makeItem(ch.rewardItem, 1)
          const ov = addToStash(stash, [item])
          uiState.stash = stash
          lines.push(ov === 0
            ? `🎁 章节专属纪念物「${ITEMS[ch.rewardItem].name}」已入仓库（只此一家！）`
            : `🎁 章节专属纪念物「${ITEMS[ch.rewardItem].name}」（仓库已满，请清理后再刷）`)
          lines.push(`📜 ${ch.title} —— 全部通关！${ch.boss} 的故事落幕了`)
        }
        saveCampaign(save)
      } else {
        lines.push(extracted ? '⚠️ 你撤离了，但没有完成夺取目标——战役失败' : '💀 你阵亡了——战役失败')
      }
      uiState.resultOpen = false
      uiState.campResult = { win, title: `${ch.icon} ${lv.name}`, lines }
      notify()
      return
    }
    // 第二步：结算与入库（任何失败都不影响回主页）
    try {
      // 官方「巅峰赛：纵横王权」等价镜像：开放时段内烽火对局零损耗（死亡不丢背包物资）
      const zeroLoss = !extracted && pinnacleOpen()
      const grids = extracted || zeroLoss ? [this.backpack, this.safebox] : [this.safebox]
      const items: { name: string; rarity: string; value: number; count: number }[] = []
      let total = 0
      for (const g of grids) {
        for (const p of g.placed) {
          const def = defOf(p.item)
          const v = itemValue(def, p.item.rarity) * p.item.count
          total += v
          items.push({ name: def.name, rarity: p.item.rarity, value: v, count: p.item.count })
        }
      }
      items.sort((a, b) => b.value - a.value)
      uiState.resultItems = items
      uiState.resultValue = total
      // 官方「巅峰赛：纵横王权」：开放时段内对局计入巅峰分（零损耗等价镜像）
      if (pinnacleOpen() && !this.camp && !uiState.tutorial) {
        const pts = addPinnaclePoints(extracted, total, this.kills)
        if (pts > 0) this.toast(extracted ? `👑 纵横巅峰赛：巅峰分 +${pts}` : `👑 纵横巅峰赛：零损耗对局，巅峰分 +${pts}`, 'cyan')
      }
      // 带出的物资全部入仓库（含穿在身上的护甲）
      const stash = loadStash()
      const carried = grids.flatMap(g => g.placed.map(p => p.item))
      if (extracted || zeroLoss) {
        if (this.vest) carried.push(this.vest)
        if (this.helmet) carried.push(this.helmet)
      }
      // 战术装备未使用：返还仓库；用了就没了（消耗品化）
      if (this.tacBrought && !uiState.tacUsed && uiState.tacticalDef) {
        carried.push(makeItem(uiState.tacticalDef, 1))
      }
      this.tacBrought = false
      uiState.resultOverflow = addToStash(stash, carried)
      uiState.stash = stash
      if (extracted && total > uiState.best) {
        uiState.best = total
        try { localStorage.setItem('mojin_best', String(total)) } catch { /* 忽略 */ }
      }
      // ============ 赛季任务结算 ============
      const season = loadSeason()
      const rarityCount = (rs: string[]) => items.filter(it => rs.includes(it.rarity)).reduce((a, it) => a + it.count, 0)
      const raidStats = {
        kills: this.kills,
        bossKills: this.raidBossKills,
        extracted,
        raidValue: total,
        searches: this.raidSearches,
        doorsOpened: this.raidDoors,
        purplePlus: rarityCount(['purple', 'cyan', 'red']),
        cyanPlus: rarityCount(['cyan', 'red']),
        redPlus: rarityCount(['red']),
        themeActions: this.themeActions,
        scouts: this.raidScouts,
      }
      // 官方活动「限时三角券狂欢」：每日首次成功撤离 +150 券
      if (extracted) {
        const vGot = claimVoucherRaid()
        if (vGot > 0) this.toast(`🎟️ 限时三角券 +${vGot}（每日首次撤离奖励）`, 'cyan')
        // 官方活动「花小蝶返场」：带出的每只花小蝶兑换 1 张物流凭证
        if (trickActive('butterfly')) {
          let bf = 0
          for (const g of [this.backpack, this.safebox]) for (const p of g.placed) if (p.item.defId === 'v_butterfly') bf += p.item.count
          if (bf > 0) {
            const total = addLogiVouchers(bf)
            this.toast(`🦋 花小蝶 ×${bf} 兑换物流凭证 +${bf}（余额 ${total}，活动中心可兑换奖励）`, 'cyan')
          }
        }
        // 官方活动「兰小登返场」：带出的每只兰小登兑换 1 张物流凭证（11/7-11/12）
        if (trickActive('landeng')) {
          let ld = 0
          for (const g of [this.backpack, this.safebox]) for (const p of g.placed) if (p.item.defId === 'v_landeng') ld += p.item.count
          if (ld > 0) {
            const total = addLogiVouchers(ld)
            this.toast(`🪆 兰小登 ×${ld} 兑换物流凭证 +${ld}（余额 ${total}，活动中心可兑换奖励）`, 'cyan')
          }
        }
        // 官方活动「红运当头」：完成 1 场烽火对局累计任务进度（11/7-11/9）
        reportZmRaid()
        // 官方活动「空投夺宝」：炫彩花小蝶每只兑换 3 张物流凭证（稀有变种）
        {
          let dz = 0
          for (const g of [this.backpack, this.safebox]) for (const p of g.placed) if (p.item.defId === 'v_butterfly_dazzle') dz += p.item.count
          if (dz > 0) {
            const total = addLogiVouchers(dz * 3)
            this.toast(`🦋 炫彩花小蝶 ×${dz} 兑换物流凭证 +${dz * 3}（余额 ${total}）`, 'cyan')
          }
        }
        // 官方活动「极星守望」：航天基地成功撤离累计绩效，达标解锁 M700 传说外观「静点」
        const jx = trackJixingExtract(this.world.mapId)
        if (jx) {
          this.toast(`🌠 极星守望：绩效 ${Math.min(jx.count, JIXING_GOAL)}/${JIXING_GOAL}`, 'cyan')
          if (jx.unlocked) this.toast('🌠 绩效等级达成！解锁 M700 传说外观「静点」（🎨 皮肤页装备）', 'red')
        }
        // 德穆兰档案：撤离类支线
        const r4 = reportDossier(4)
        if (r4.done) this.toast('🚁 德穆兰档案「老兵之路」完成！', 'cyan')
        if (r4.unlockedNow) this.toast('🌠 德穆兰档案：扮演资格已解锁！活动页可前往扮演', 'red')
        if (total >= 150000 && this.world.mapId === 'tower') {
          const r3 = reportDossier(3)
          if (r3.done) this.toast('💰 德穆兰档案「总监的门面」完成！', 'cyan')
          if (r3.unlockedNow) this.toast('🌠 德穆兰档案：扮演资格已解锁！活动页可前往扮演', 'red')
        }
        // 扮演德穆兰：撤离结算——集齐 5 份身份牌判定行动成功
        if (this.bossPlay) {
          const won = this.bpTags >= TAGS_NEED
          if (won) recordBossPlayWin()
          const bonus = won ? 80000 : 15000
          uiState.money += bonus
          saveMoney(uiState.money)
          this.toast(won ? `🌠 扮演行动大成功！安全总监绩效 +${bonus.toLocaleString()} 金币` : `🌠 扮演行动结束：身份牌未集齐，绩效 +${bonus.toLocaleString()} 金币`, won ? 'cyan' : 'white')
        }
      }
      const qres = recordRaid(season, raidStats)
      const lines: string[] = []
      let rewardSum = 0
      for (const q of qres.completed) {
        rewardSum += q.reward
        lines.push(`${q.main ? '📕' : '📗'} ${q.icon} ${q.name} 完成 +${q.reward} 金币`)
      }
      if (rewardSum > 0) {
        uiState.money += rewardSum
        saveMoney(uiState.money)
      }
      if (qres.newPhase) lines.push(`🎉 赛季第 ${qres.newPhase} 阶段已解锁！`)
      if (qres.safeUp) lines.push(`🔓 保险箱扩容至 ${SAFE_CELLS[qres.safeUp]} 格！`)
      if (uiState.highRisk) lines.push(extracted ? '☠️ 高危禁区：成功撤离禁区，荣耀加身！' : '☠️ 高危禁区：陨落禁区，死亡惩罚不变')
      // ============ Boss 专属图鉴登记 ============
      const bossGot = loadBossDrops()
      for (const d of BOSS_DROPS) {
        if (bossGot[d.defId]) continue
        if (items.some(it => it.name === ITEMS[d.defId].name)) {
          bossGot[d.defId] = true
          const n = BOSS_DROPS.filter(x => bossGot[x.defId]).length
          lines.push(`🌟 首次带回「${ITEMS[d.defId].name}」！Boss 图鉴 ${n}/${BOSS_DROPS.length}`)
        }
      }
      saveBossDrops(bossGot)
      // ============ 地图专属任务奖励 ============
      const mission = MAP_MISSIONS[this.world.mapId]
      if (mission && this.missionDone && extracted) {
        uiState.money += mission.reward
        saveMoney(uiState.money)
        lines.push(`🎯 地图专属任务「${mission.name}」完成 +${mission.reward} 金币`)
      }
      // ============ 干员经验 ============
      const gained = xpForRaid(raidStats)
      if (gained > 0) {
        const op = this.currentOp()
        const xpMap = loadOpXp()
        const oldLv = opLevel(xpMap[op.id] ?? 0)
        xpMap[op.id] = (xpMap[op.id] ?? 0) + gained
        saveOpXp(xpMap)
        uiState.opXp = xpMap
        const newLv = opLevel(xpMap[op.id])
        lines.push(newLv > oldLv
          ? `✨ ${op.name} 经验 +${gained}，升级 Lv.${oldLv} → Lv.${newLv}！技能增强！`
          : `✨ ${op.name} 经验 +${gained}（当前 Lv.${newLv}）`)
      }
      // ============ 生涯统计 + 成就 ============
      const stats = recordCareer(loadStats(), {
        extracted, kills: this.kills, bossKills: this.raidBossKills,
        missionDone: this.missionDone, searches: this.raidSearches,
        raidValue: total, night: uiState.night, highRisk: uiState.highRisk,
      })
      void stats
      // ============ 赛季通行证经验 ============
      if (gained > 0) {
        const bp = loadBp()
        const lvres = gainBpXp(bp, Math.round(gained * bpRushMul())) // 赛季通行证冲刺：窗口内经验 150%
        if (lvres.after > lvres.before) {
          lines.push(lvres.after >= BP_MAX_LV
            ? `🎫 通行证经验 +${gained}，已满级 Lv.${BP_MAX_LV}！`
            : `🎫 通行证经验 +${gained}，升级 Lv.${lvres.before} → Lv.${lvres.after}！`)
        }
      }
      // ============ 新手教学奖励 ============
      if (uiState.tutorial) {
        uiState.tutorial = false
        localStorage.setItem('mojin_tutorial_done', '1')
        if (extracted) {
          uiState.money += 1000
          saveMoney(uiState.money)
          lines.push('🎓 教学完成奖励 +1000 金币')
        }
      }
      // ============ 求购单到货 ============
      const arrived = arriveOrders()
      if (arrived > 0) lines.push(`📦 ${arrived} 张求购单已到货，去交易行「求购」领取`)
      uiState.resultQuests = lines
      notify()
    } catch (err) {
      console.error('结算入库失败', err)
    }
    try { extracted ? sfx.extract() : sfx.dead() } catch { /* 忽略 */ }
  }

  // ================= 主循环 =================
  private playerCollide(x: number, z: number): boolean {
    const r = 0.45
    const feet = this.pos.y - EYE
    for (const c of this.world.colliders) {
      // 只挡当前高度范围内的墙：脚底低于墙体顶部、头顶高于墙体底部
      if (feet >= c.top - 0.25 || feet + 1.7 <= (c.base ?? 0)) continue
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true
    }
    for (const d of this.world.doors) {
      if (d.open) continue
      if (Math.abs(feet - d.base) > 2.4) continue
      const cos = Math.abs(Math.cos(d.rot)), sin = Math.abs(Math.sin(d.rot))
      const ex = cos * d.w / 2 + sin * 0.1, ez = sin * d.w / 2 + cos * 0.1
      if (x + r > d.x - ex && x - r < d.x + ex && z + r > d.z - ez && z - r < d.z + ez) return true
    }
    return false
  }

  /** 玩家身上（背包/保险箱）是否有某房卡 */
  private hasCard(defId: string): boolean {
    for (const g of [this.backpack, this.safebox]) {
      for (const p of g.placed) if (p.item.defId === defId) return true
    }
    return false
  }

  /** (x,z) 处的地面高度：不高于 feet+step 的最高可行走面，默认地面 0 */
  /** 武装押运主题：惊动全图敌人 */
  private alertAllEnemies() {
    if (this.convoyAlerted) return
    this.convoyAlerted = true
    for (const e of this.enemies.enemies) {
      if (e.dead) continue
      e.state = 'chase'
      e.lastSeen.copy(this.pos)
      e.alertT = 15
    }
    this.toast('🚨 押运警报！全图敌人被惊动，正在向你包抄！', 'red')
    uiState.killFeed = ['🚨 押运警报：全图敌人被惊动', ...uiState.killFeed].slice(0, 4)
    notify()
  }

  /** 局内随机事件触发器 */
  private fireRaidEvent(id: 'supplyRain' | 'elitePatrol' | 'gasLeak' | 'convoy') {
    const W = this.world
    const R = W.size - 25
    if (id === 'supplyRain') {
      // 空投雨：一次落 N 个空投在全图随机位置（数量可由赛季主题调整）
      const nDrops = this.theme.mods.supplyRainCount ?? 3
      for (let i = 0; i < nDrops; i++) {
        const x = (Math.random() - 0.5) * 2 * R
        const z = (Math.random() - 0.5) * 2 * R
        const y = this.groundHeightAt(x, z, 10)
        spawnAirDrop(W, x, z, y)
        W.mapMarkers.push({ x, z, kind: 'airdrop', name: '空投' })
      }
      this.toast(`🪂 空投雨！${nDrops} 个空投已落在全图随机位置（看地图 M）`, 'cyan')
      uiState.killFeed = [`🪂 空投雨：${nDrops} 个空投落地`, ...uiState.killFeed].slice(0, 4)
      try { sfx.extract() } catch { /* 忽略 */ }
    } else if (id === 'elitePatrol') {
      // 精英巡逻队：4 人精英小队中途入场，沿主路巡逻，掉军用物资
      const edge = Math.random() < 0.5 ? -R : R
      const px = edge * (Math.random() < 0.5 ? 1 : 0.2)
      const pz = edge * (Math.random() < 0.5 ? 0.2 : 1)
      const kinds = ['heavy', 'grenadier', 'scout', 'normal'] as const
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Vector3(px + (i % 2) * 2.5, 0, pz + Math.floor(i / 2) * 2.5)
        p.y = this.groundHeightAt(p.x, p.z, 10)
        this.enemies.spawn(p, 2, { name: '🎖️ 精英巡逻兵', kind: kinds[i], patrolRadius: 30, hp: 160, dmg: 12, acc: 0.2, fireGap: 0.7 })
      }
      W.mapMarkers.push({ x: px, z: pz, kind: 'patrol', name: '精英巡逻队' })
      this.toast('🎖️ 一支精英巡逻队入场！装备精良，掉落军用物资', 'red')
      uiState.killFeed = ['🎖️ 精英巡逻队入场', ...uiState.killFeed].slice(0, 4)
    } else if (id === 'convoy') {
      // 武装押运（赛季主题）：押运车队入场——卡车 + 4 名护卫，劫车得军用物资但惊动全图
      const x = (Math.random() - 0.5) * 1.2 * R
      const z = (Math.random() - 0.5) * 1.2 * R
      const y = this.groundHeightAt(x, z, 10)
      const truck = new THREE.Group()
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 2.0),
        new THREE.MeshStandardMaterial({ color: 0x4a5240, roughness: 0.5, metalness: 0.4 }))
      cargo.position.y = 1.5
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.9),
        new THREE.MeshStandardMaterial({ color: 0x37402e, roughness: 0.45, metalness: 0.5 }))
      cab.position.set(2.8, 1.1, 0)
      truck.add(cargo, cab)
      truck.position.set(x, y, z)
      truck.rotation.y = Math.random() * Math.PI * 2
      truck.traverse(o => { o.castShadow = true })
      truck.userData.containerId = `cv${Date.now()}`
      this.world.scene.add(truck)
      this.world.containers.push({
        id: truck.userData.containerId as string, mesh: truck, pos: new THREE.Vector3(x, y + 0.8, z),
        grid: makeGrid(6, 4), searched: false, title: '军用押运车', luck: 2, tag: 'convoy',
      })
      const kinds = ['heavy', 'heavy', 'grenadier', 'scout'] as const
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Vector3(x + Math.cos(i * 1.57) * 3, 0, z + Math.sin(i * 1.57) * 3)
        p.y = this.groundHeightAt(p.x, p.z, 10)
        this.enemies.spawn(p, 2, { name: '🚚 押运护卫', kind: kinds[i], patrolRadius: 6, hp: 180, dmg: 12, acc: 0.2, fireGap: 0.7 })
      }
      W.mapMarkers.push({ x, z, kind: 'patrol', name: '押运车队' })
      this.toast('🚚 武装押运车队入场！劫车可得军用物资——但会惊动全图敌人', 'cyan')
      uiState.killFeed = ['🚚 押运车队入场', ...uiState.killFeed].slice(0, 4)
    } else {
      // 毒气泄漏：随机区域变黄区，持续掉血但容器出货率 ×2
      const x = (Math.random() - 0.5) * 1.4 * R
      const z = (Math.random() - 0.5) * 1.4 * R
      const y = this.groundHeightAt(x, z, 10)
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(22, 22, 8, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xd8c81e, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }))
      mesh.position.set(x, y + 4, z)
      W.scene.add(mesh)
      this.gasZones.push({ x, z, r: 22, mesh })
      W.mapMarkers.push({ x, z, kind: 'gas', name: '毒气区' })
      this.toast('☣️ 毒气泄漏！黄区内持续掉血，但容器出货率 ×2', 'red')
      uiState.killFeed = ['☣️ 毒气泄漏：黄区出货率 ×2', ...uiState.killFeed].slice(0, 4)
    }
    notify()
  }

  private groundHeightAt(x: number, z: number, feet: number): number {
    let best = 0
    let local = -Infinity // 脚下就近面（含向地下延伸的坡道与地下层，可低于默认地面 0）
    const limit = feet + 0.55 // 台阶容差
    for (const w of this.world.walkables) {
      if (x < w.minX || x > w.maxX || z < w.minZ || z > w.maxZ) continue
      let y: number
      if (!w.axis || w.y0 === w.y1) y = w.y0
      else {
        const t = w.axis === 'x' ? (x - w.minX) / (w.maxX - w.minX) : (z - w.minZ) / (w.maxZ - w.minZ)
        y = w.y0 + THREE.MathUtils.clamp(t, 0, 1) * (w.y1 - w.y0)
      }
      if (y > limit) continue
      if (y > best) best = y
      if (y >= feet - 0.55 && y > local) local = y // 就近面优先：沿坡道可一路走下地下
    }
    return local > -Infinity ? local : best
  }

  private loop() {
    if (this.disposed) return
    requestAnimationFrame(this.loop)
    try {
      this.tick()
    } catch (err) {
      // 单帧异常不冻结游戏
      console.error('帧错误', err)
    }
  }

  private tick() {
    const rawDt = this.clock.getDelta()
    const dt = Math.min(rawDt, 0.05)

    if (uiState.phase === 'playing' && this.running) {
      const tr = this.world.train
      if (tr) {
        tr.group.position.z += tr.speed * dt
        if (tr.group.position.z > tr.zMax + 40) tr.group.position.z = tr.zMin - 40
      }
      // 高塔货运电梯：电闸启动后在地面与天台之间往返，端点停靠 4 秒
      const lf = this.world.lift
      if (lf?.active) {
        if (lf.waitT > 0) {
          lf.waitT -= dt
        } else {
          let y = lf.walkable.y0 + lf.dir * 2.2 * dt
          if (y >= lf.topY) { y = lf.topY; lf.dir = -1; lf.waitT = 4 }
          else if (y <= lf.baseY) { y = lf.baseY; lf.dir = 1; lf.waitT = 4 }
          lf.walkable.y0 = y
          lf.walkable.y1 = y
          lf.mesh.position.y = y
        }
      }
      // 移动（键鼠或触屏）
      const inputActive = (this.locked || this.isTouch) && !uiState.invOpen && !this.fishing
      if (inputActive) {
        if (this.vehicle) this.vehicleDrive(rawDt)
        const sprint = this.sprinting || this.mSprint
        // 冰湖减速区
        let slowMul = 1
        let onIce = false
        for (const zn of this.world.slowZones) {
          if (Math.hypot(this.pos.x - zn.x, this.pos.z - zn.z) < zn.r) { slowMul = 0.55; onIce = true; break }
        }
        if (onIce !== this.inLake) {
          this.inLake = onIce
          if (onIce) this.toast('🧊 冰面湿滑，移动减速！', 'cyan')
        }
        // 天际港潮汐涉水：水位高过脚踝即减速，涨潮时大幅减速（对应官方：天际港动态水位）
        let tideIn = false
        for (const hz of this.world.hazards ?? []) {
          if (hz.type !== 'tide' || !hz.jet) continue
          const wy = hz.jet.position.y
          if (wy > 0.15 && Math.abs(this.pos.x - hz.x) < hz.r && Math.abs(this.pos.z - hz.z) < (hz.r2 ?? hz.r)) {
            tideIn = true
            slowMul = Math.min(slowMul, wy > 0.55 ? 0.55 : 0.8)
          }
        }
        if (tideIn !== this.inTide) {
          this.inTide = tideIn
          if (tideIn) this.toast('🌊 涉水前行，移动减速（注意潮汐涨落）', 'cyan')
        }
        const canSprint = this.weightTier < 3
        const sprintNow = sprint && canSprint
        const speed = (sprintNow ? (this.weightTier === 2 ? 7 : 8.5) : 5.2) * (this.ads ? 0.5 : 1) * this.opMods.speed * slowMul * (this.rallyT > 0 ? 1.2 : 1) * (this.overdriveT > 0 ? 1 + this.overdriveMul : 1) * (this.shieldT > 0 ? 0.75 : 1) * this.weightSpeedMul() * (this.theme.mods.speedMul ?? 1) * this.drinkMul('speed') * (this.drunkT > 0 ? 0.85 : 1) * (this.respawnT > 0 ? 0 : 1) // 赛季主题 / 特调饮品 / 醉酒 / 阵亡冻结
        const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
        const r = new THREE.Vector3(-f.z, 0, f.x)
        const move = new THREE.Vector3()
        if (this.keys.has('w')) move.add(f)
        if (this.keys.has('s')) move.sub(f)
        if (this.keys.has('d')) move.add(r)
        if (this.keys.has('a')) move.sub(r)
        // 触屏摇杆
        if (this.mMove.x !== 0 || this.mMove.y !== 0) {
          move.add(f.clone().multiplyScalar(-this.mMove.y))
          move.add(r.clone().multiplyScalar(this.mMove.x))
        }
        if (move.lengthSq() > 0 && !this.vehicle) {
          if (move.lengthSq() > 1) move.normalize()
          move.multiplyScalar(speed * dt)
          const nx = this.pos.x + move.x
          const nz = this.pos.z + move.z
          if (!this.playerCollide(nx, this.pos.z)) this.pos.x = nx
          if (!this.playerCollide(this.pos.x, nz)) this.pos.z = nz
        }
        // 垂直：楼梯上行 / 悬空下落（驾驶时由载具高度接管）
        if (this.vehicle) { /* 驾驶中：位置由 vehicleDrive 吸附 */ } else {
          const feet = this.pos.y - EYE
          const target = this.groundHeightAt(this.pos.x, this.pos.z, feet)
          if (target >= feet - 0.001) {
            if (target > feet) { this.pos.y = target + EYE; this.vy = 0 } // 步上台阶/坡道
            else if (this.vy !== 0) { // 空中落回同高度面
              this.vy -= 26 * dt
              const nf = feet + this.vy * dt
              if (nf <= target) { this.pos.y = target + EYE; this.vy = 0 } else this.pos.y = nf + EYE
            }
          } else {
            this.vy -= 26 * dt
            const nf = feet + this.vy * dt
            if (nf <= target) { this.pos.y = target + EYE; this.vy = 0 } else this.pos.y = nf + EYE
          }
        }
        // 连发（触屏下半自动也允许按住连发）
        if (this.firing && (this.gunDef.auto || this.isTouch)) this.tryShoot()
      }

      // 换弹完成
      if (this.reloading && performance.now() >= this.reloadEnd) {
        this.reloading = false
        this.mag = this.effGun().mag
        this.consumeAmmo()
        this.tutReloaded = true
        this.syncGunUI()
      }

      this.refreshWeight(dt)
      // ===== 新手教学步进 =====
      if (uiState.tutorial) {
        if (uiState.tutorialStep === 0) {
          this.tutMoveDist += this.pos.distanceTo(this.lastTutPos)
          if (this.tutMoveDist > 8) { uiState.tutorialStep = 1; this.toast('✅ 很好！现在去找一个容器搜索物资', 'green'); notify() }
        } else if (uiState.tutorialStep === 1 && this.raidSearches > 0) {
          uiState.tutorialStep = 2; this.toast('✅ 搜到了！装备背包里的 P92，然后按 R 换弹', 'green'); notify()
        } else if (uiState.tutorialStep === 2 && this.tutReloaded) {
          uiState.tutorialStep = 3; this.toast('✅ 换弹完成！把一件物资拖进保险箱（死亡也能带出）', 'green'); notify()
        } else if (uiState.tutorialStep === 3 && this.safebox.placed.length > 0) {
          uiState.tutorialStep = 4; this.toast('✅ 最后一步：前往撤离点，站着别动等读条！', 'green'); notify()
        }
        this.lastTutPos.copy(this.pos)
      }
      // 伤害数字：上升淡出
      for (let i = this.dmgNums.length - 1; i >= 0; i--) {
        const d = this.dmgNums[i]
        d.life -= dt
        d.sprite.position.y += dt * 1.2
        d.sprite.material.opacity = Math.max(0, d.life / 0.7)
        if (d.life <= 0) { this.world.scene.remove(d.sprite); this.dmgNums.splice(i, 1) }
      }
      // 大战场环境机制（烬区火焰 / 贯穿蒸汽 / 堑壕战炮击）
      this.hazardTick(dt)
      // 浮尘缓慢扰动（氛围）
      if (this.world.dust) {
        this.world.dust.rotation.y += dt * 0.008
        const dm = this.world.dust.material as THREE.PointsMaterial
        dm.opacity = 0.35 + Math.sin(performance.now() / 2600) * 0.1
      }
      // 掷弹兵手雷：飞行 → 爆炸
      for (let i = this.grenades.length - 1; i >= 0; i--) {
        const g = this.grenades[i]
        g.t -= dt
        const p = 1 - Math.max(0, g.t) / 1.2
        g.mesh.position.lerpVectors(g.from, g.target, p)
        g.mesh.position.y += Math.sin(p * Math.PI) * 3
        if (g.t <= 0) {
          this.world.scene.remove(g.mesh)
          this.grenades.splice(i, 1)
          this.spawnSpark(g.target, 0xff7a3c)
          sfx.boom()
          if (this.war && this.allies) {
            for (const a of [...this.allies.enemies]) {
              if (a.dead) continue
              const da = a.group.position.distanceTo(g.target)
              if (da < 5) {
                const killed = this.allies.damage(a, 40 * (1 - da / 5), g.from)
                if (killed) this.onAllyDeath(a)
              }
            }
          }
          if (this.war) this.splashVsEnemyVehicles(g.target, 5, 130, true)
          const d = this.pos.distanceTo(g.target)
          if (d < 5 && this.hp > 0 && !uiState.creator) {
            this.hp -= 35 * (1 - d / 5)
            uiState.hp = Math.max(0, this.hp)
            uiState.damageFlash = performance.now()
            sfx.hurt()
            notify()
            if (this.hp <= 0) { if (this.onPlayerDeath()) return; uiState.hp = 0; this.endRaid(false); return }
          }
        }
      }
      // 搜索进度
      if (this.searchTarget) {
        const d = this.searchTarget.pos.distanceTo(this.pos)
        if (d > 4.2 || uiState.invOpen) {
          this.searchTarget = null
          this.searchT = -1
          uiState.searching = -1
        } else {
          this.searchT += dt / (2.2 / this.opMods.search / this.drinkMul('search'))
          uiState.searching = Math.min(1, this.searchT)
          if (this.searchT >= 1) {
            this.fillContainer(this.searchTarget)
            this.openLoot(this.searchTarget)
            this.searchTarget = null
            this.searchT = -1
            uiState.searching = -1
          }
        }
      }

      // 摸金乐园：容器搜完 8 秒后自动补货（玩家打开该容器时顺延到关闭后）
      if (this.world.mapId === 'lootpark' && this.parkRestock.size > 0) {
        for (const [c, left0] of [...this.parkRestock]) {
          const left = left0 - rawDt
          if (left > 0 || this.activeLoot === c) { this.parkRestock.set(c, Math.max(0, left)); continue }
          const def = PARK_CONTAINERS.find(d => d.title === c.title)
          c.grid = makeGrid(def?.gridW ?? 6, def?.gridH ?? 4)
          c.searched = false
          c.reveal = undefined
          this.parkRestock.delete(c)
          this.toast(`✨ ${c.title} 已补货，可以接着摸`, 'cyan')
        }
      }

      // 撤离（用真实时间，避免低帧率下变慢；半径略大于光圈）
      const distExtract = Math.hypot(this.pos.x - this.world.extractPos.x, this.pos.z - this.world.extractPos.z)
      const sameLevel = Math.abs((this.pos.y - EYE) - this.world.extractPos.y) < 2.5
      const ep2 = uiState.highRisk ? undefined : this.world.extractPos2 // 第二撤离点（巴克什地下暗河）；高危禁区：撤离点减半
      const distExtract2 = ep2 ? Math.hypot(this.pos.x - ep2.x, this.pos.z - ep2.z) : Infinity
      const sameLevel2 = ep2 ? Math.abs((this.pos.y - EYE) - ep2.y) < 2.5 : false
      const atPad2 = distExtract2 < 6.2 && sameLevel2
      // 高塔天台直升机坪：重载/超重无法登机（直升机载重有限）
      const padHeavy = atPad2 && this.world.mapId === 'tower' && this.weightTier >= 2
      // 极星守望·扮演德穆兰：普通撤离点关闭；开局 15 分钟后发射区专属撤离点开启（需集齐身份牌）
      let bpAtPad = false
      if (this.bossPlay) {
        const ex = -(this.world.size - 14)
        const nearEx = Math.hypot(this.pos.x - ex, this.pos.z) < 6.2 && Math.abs(this.pos.y - EYE) < 2.5
        if (nearEx) {
          const tnow = performance.now()
          if (this.raidDuration - this.raidLeft < EXTRACT_UNLOCK_SEC) {
            if (tnow > this.padWarnT) { this.padWarnT = tnow + 3000; this.toast('🚀 发射区专属撤离点尚未开启（开局 15 分钟后）', 'white') }
          } else if (this.bpTags < TAGS_NEED) {
            if (tnow > this.padWarnT) { this.padWarnT = tnow + 3000; this.toast(`🪪 干员身份牌不足：${this.bpTags}/${TAGS_NEED}——继续猎杀干员收集`, 'red') }
          } else bpAtPad = true
        }
      }
      if (this.bossPlay ? bpAtPad : ((distExtract < 6.2 && sameLevel) || (atPad2 && !padHeavy))) {
        this.extractT += rawDt / (((uiState.highRisk && this.world.mapId !== 'lootpark') ? 7 : 4) / (this.opMods.extract * (this.theme.mods.extractMul ?? 1))) // 高危禁区：撤离读条 +3 秒；赛季主题可加速
        uiState.extractProgress = Math.min(1, this.extractT)
        if (this.extractT >= 1) { uiState.extractProgress = -1; if (this.war) this.endWar(this.warResultNow()); else this.endRaid(true) } // 大战场：站上撤离点可提前按当前战果结算
      } else {
        this.extractT = 0
        if (uiState.extractProgress >= 0) uiState.extractProgress = -1
        if (padHeavy && performance.now() > this.padWarnT) {
          this.padWarnT = performance.now() + 3000
          this.toast('🚁 直升机超重拒飞！把负重降到「中载」以下再来登机', 'red')
        }
      }

      // ===== 战役阶段推进：潜入（接近目标区）→ 夺取（找到目标箱）→ 撤离 =====
      if (this.camp && this.campStage === 0 && this.world.bossSpawns.length) {
        const bp = this.world.bossSpawns[0].pos
        if (Math.hypot(this.pos.x - bp.x, this.pos.z - bp.z) < 12 && Math.abs((this.pos.y - EYE) - bp.y) < 3) {
          this.campStage = 1
          uiState.campObj = this.camp.stageText[1]
          // 在 Boss 旁放下剧情目标箱
          const ox = bp.x + 2.5, oz = bp.z + 1
          const oy = this.groundHeightAt(ox, oz, bp.y)
          const g = new THREE.Group()
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.6),
            new THREE.MeshStandardMaterial({ color: 0x6a5a20, roughness: 0.35, metalness: 0.7, emissive: 0x4a3a00, emissiveIntensity: 0.5 }))
          body.position.y = 0.28
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.12, 0.64),
            new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.9 }))
          band.position.y = 0.42
          g.add(body, band)
          g.position.set(ox, oy, oz)
          g.userData.containerId = `camp${Date.now()}`
          this.world.scene.add(g)
          this.campObjCrate = {
            id: g.userData.containerId as string, mesh: g, pos: new THREE.Vector3(ox, oy + 0.8, oz),
            grid: makeGrid(3, 3), searched: false, title: '剧情目标', luck: 0, tag: 'campObj',
          }
          this.world.containers.push(this.campObjCrate)
          this.world.mapMarkers.push({ x: ox, z: oz, kind: 'mission', name: '剧情目标' })
          this.toast(this.camp.stageText[1], 'cyan')
          sfx.extract()
          notify()
        }
      }

      // 时间（摸金乐园：无限时间，永不清场）
      if (this.world.mapId !== 'lootpark') {
        this.raidLeft -= rawDt
        if (this.raidLeft <= 0 && !this.war) { this.endRaid(false) }
      }
      if (this.war) this.warTick(rawDt)
      // 巴克什：开局 8 分钟后沙暴来袭——地表能见度骤降且持续掉血，墓道内安全
      if (this.world.mapId === 'desert' && !this.stormOn && this.raidDuration - this.raidLeft >= this.raidDuration - 120) { // 最后 2 分钟沙暴来袭
        this.stormOn = true
        const fog = this.world.scene.fog as THREE.Fog | null
        if (fog) { fog.near = 3; fog.far = 20; fog.color.setHex(0xc79a55) }
        this.world.scene.background = new THREE.Color(0xc79a55)
        try { sfx.windStart() } catch { /* 忽略 */ }
        this.toast('🌪️ 沙暴来袭！地表能见度骤降且持续受伤——躲进墓道或尽快撤离！', 'red')
        notify()
      }
      if (this.stormOn) {
        const feetNow = this.pos.y - EYE
        if (feetNow > -2 && !uiState.creator) { // 只有地表（非地下墓道）受到沙暴伤害
          this.hp -= dt * 2
          this.stormHurtT += dt
          if (this.stormHurtT >= 1.5) { this.stormHurtT = 0; sfx.hurt() }
          if (this.hp <= 0) { if (this.onPlayerDeath()) return; this.hp = 0; uiState.hp = 0; notify(); this.endRaid(false) }
        }
      }

      // ===== 局内随机事件触发（广播 + 小地图图标） =====
      const elapsed = this.raidDuration - this.raidLeft
      for (const ev of this.raidEvents) {
        if (ev.fired || elapsed < ev.at) continue
        ev.fired = true
        this.fireRaidEvent(ev.id)
      }
      // 毒气泄漏：黄区内持续掉血（地下墓道不受影响）
      if (this.gasZones.length) {
        const feetNow2 = this.pos.y - EYE
        for (const gz of this.gasZones) {
          if (feetNow2 > -2 && !uiState.creator && Math.hypot(this.pos.x - gz.x, this.pos.z - gz.z) < gz.r) {
            this.hp -= dt * 3
            this.gasHurtT += dt
            if (this.gasHurtT >= 1.2) { this.gasHurtT = 0; sfx.hurt() }
            uiState.damageFlash = 1
            if (this.hp <= 0) { if (this.onPlayerDeath()) return; this.hp = 0; uiState.hp = 0; notify(); this.endRaid(false) }
            break
          }
        }
      }

      // 联机同步
      this.vsTick(dt)

      // 干员技能计时器（V/G/X 三槽 + 旧德穆兰单槽）
      for (const slot of ['v', 'g', 'x'] as const) {
        if (this.cds[slot] > 0) this.cds[slot] = Math.max(0, this.cds[slot] - rawDt)
      }
      uiState.skillCd = this.cds.v
      uiState.skillCdG = this.cds.g
      uiState.skillCdX = this.cds.x
      if (this.cds.v === 0 && this.cds.g === 0 && this.cds.x === 0) uiState.skillActive = ''
      if (this.skillCdT > 0) {
        this.skillCdT = Math.max(0, this.skillCdT - rawDt)
        if (this.bossPlay) uiState.skillCd = this.skillCdT
      }
      // 技能 buff 衰减
      if (this.overdriveT > 0) this.overdriveT = Math.max(0, this.overdriveT - rawDt)
      if (this.hunterT > 0) this.hunterT = Math.max(0, this.hunterT - rawDt)
      if (this.shieldT > 0) this.shieldT = Math.max(0, this.shieldT - rawDt)
      // 技能持续回血（战地急救/决死号令）
      if (this.skillHotT > 0) {
        this.skillHotT = Math.max(0, this.skillHotT - rawDt)
        if (this.hp > 0) { this.hp = Math.min(uiState.maxHp, this.hp + this.skillHotRate * rawDt); uiState.hp = this.hp }
      }
      // 位移冲刺（战术滑铲/盾式破障器）：高速推进 + 撞晕路径 + 撞击范围重击
      if (this.dash) {
        const d = this.dash
        const step = d.speed * rawDt
        const nx = this.pos.x + d.dx * step, nz = this.pos.z + d.dz * step
        let stopped = false
        if (this.playerCollide(nx, nz)) stopped = true
        else {
          this.pos.x = nx; this.pos.z = nz
          this.pos.y = this.groundHeightAt(nx, nz, this.pos.y - EYE) + EYE
        }
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          if (e.group.position.distanceTo(this.pos) <= d.stunR) {
            e.stunT = Math.max(e.stunT, d.stunT)
            if (d.aoeDmg > 0) stopped = true // 盾冲撞人即停，接重击
          }
        }
        d.left -= step
        if (stopped || d.left <= 0) {
          if (d.aoeDmg > 0) {
            try { sfx.boom() } catch { /* 忽略 */ }
            const hit = this.aoeHit(this.pos.x, this.pos.z, d.aoeR, d.aoeDmg, d.stunT)
            this.toast(hit > 0 ? `🛡️ 破障重击！击倒 ${hit} 个敌人` : '🛡️ 冲锋结束', hit > 0 ? 'cyan' : 'white')
            this.recoilT = 1
          }
          this.dash = null
        }
      }
      // 技能投射物：抛物线飞行 → 落地/到时触发（磁吸炸弹追踪最近敌人）
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i]
        s.vy -= 14 * rawDt
        s.mesh.position.x += s.vx * rawDt
        s.mesh.position.y += s.vy * rawDt
        s.mesh.position.z += s.vz * rawDt
        let boom = false
        if (s.fuse > 0) { s.fuse -= rawDt; if (s.fuse <= 0) boom = true }
        if (s.fuse > 0 && s.eff.type === 'explode' && s.eff.dmg && s.eff.r && s.eff.r >= 5) {
          // 磁吸炸弹：8m 内最近敌人吸附
          let best: import('./enemies').Enemy | null = null, bd = 8
          for (const e of this.enemies.enemies) {
            if (e.dead) continue
            const dd = e.group.position.distanceTo(s.mesh.position)
            if (dd < bd) { bd = dd; best = e }
          }
          if (best) {
            const bp = best.group.position
            s.mesh.position.set(bp.x, bp.y + 0.5, bp.z)
            s.vx = s.vy = s.vz = 0
          }
        }
        const gy = this.groundHeightAt(s.mesh.position.x, s.mesh.position.z, s.mesh.position.y)
        if (s.mesh.position.y <= gy + 0.15) boom = true
        if (boom) {
          this.triggerShot(s)
          this.world.scene.remove(s.mesh)
          this.shots.splice(i, 1)
        }
      }
      // 电击箭电场：每 0.5s 范围伤害 + 打断
      for (let i = this.fields.length - 1; i >= 0; i--) {
        const f = this.fields[i]
        f.t -= rawDt
        f.tick += rawDt
        const mat = f.mesh.material as THREE.MeshBasicMaterial
        mat.opacity = 0.35 + Math.sin(performance.now() / 90) * 0.3
        if (f.tick >= 0.5) {
          f.tick = 0
          this.aoeHit(f.x, f.z, f.r, f.dps * 0.5, 0.3)
        }
        if (f.t <= 0) { this.world.scene.remove(f.mesh); this.fields.splice(i, 1) }
      }
      if (this.invisT > 0) this.invisT = Math.max(0, this.invisT - rawDt)
      if (this.bpCarCd > 0) this.bpCarCd = Math.max(0, this.bpCarCd - rawDt)
      if (this.bpTankCd > 0) this.bpTankCd = Math.max(0, this.bpTankCd - rawDt)
      if (this.warStrikeCd > 0) this.warStrikeCd = Math.max(0, this.warStrikeCd - rawDt)
      if (this.bossPlay) this.tickBossPlay(rawDt)
      if (this.sprayBuffT > 0) this.sprayBuffT = Math.max(0, this.sprayBuffT - rawDt)
      // 特调饮品：持续回血 + 过期清理
      if (this.drinkBuffs.length) {
        const nowMs = performance.now()
        let hot = 0
        for (const b of this.drinkBuffs) if (b.until > nowMs && b.hot) hot += b.hot
        if (hot > 0 && this.hp > 0) { this.hp = Math.min(uiState.maxHp, this.hp + hot * rawDt); uiState.hp = this.hp }
        this.drinkBuffs = this.drinkBuffs.filter(b => b.until > nowMs)
      }
      // 醉酒：视野摇晃 + 打嗝
      if (this.drunkT > 0) {
        this.drunkT = Math.max(0, this.drunkT - rawDt)
        this.yaw += Math.sin(performance.now() * 0.004) * 0.6 * rawDt
        if (Math.random() < rawDt * 0.2) this.toast('🥴 嗝——', 'white')
      }
      if (this.armorT > 0) this.armorT = Math.max(0, this.armorT - rawDt)
      if (this.rallyT > 0) this.rallyT = Math.max(0, this.rallyT - rawDt)
      // 遥控炸药：落地倒计时 → 爆炸 AoE
      if (this.charge) {
        this.charge.t -= rawDt
        const m = this.charge.mesh.material as THREE.MeshStandardMaterial
        m.emissiveIntensity = 1.5 + Math.sin(performance.now() / 60) * 1.2 // 急促闪烁
        if (this.charge.t <= 0) {
          const cp = this.charge.mesh.position.clone()
          const chargeDmg = this.charge.dmg * (this.theme.mods.explosiveMul ?? 1) // 赛季主题：爆炸伤害倍率
          this.world.scene.remove(this.charge.mesh)
          this.charge = null
          sfx.boom()
          let hit = 0
          for (const e of this.enemies.enemies) {
            if (e.dead) continue
            const d = e.group.position.distanceTo(cp)
            if (d < 8) {
              const killed = this.enemies.damage(e, chargeDmg * (e.markedT > 0 ? 1 + this.markBonus : 1))
              hit++
              if (killed) this.onEnemyKilled(e, 'explosive'); else this.checkBossFrenzy(e)
            }
          }
          this.toast(hit > 0 ? `💥 爆炸命中 ${hit} 个敌人！` : '💥 炸药爆炸，没炸到敌人', hit > 0 ? 'cyan' : 'white')
          this.recoilT = 1
          notify()
        }
      }
      if (this.revealT > 0 || this.droneT > 0) {
        if (this.revealT > 0) this.revealT = Math.max(0, this.revealT - rawDt)
        if (this.droneT > 0) this.droneT = Math.max(0, this.droneT - rawDt)
        // 同步敌人位置到小地图（侦察脉冲全图 / 无人机仅 30m）
        uiState.revealEnemies = this.enemies.enemies.filter(e => !e.dead)
          .filter(e => this.revealT > 0 || e.group.position.distanceTo(this.pos) <= 30)
          .map(e => ({ x: e.group.position.x, z: e.group.position.z }))
        if (this.revealT === 0 && this.droneT === 0) uiState.revealEnemies = []
      }
      // 烟雾弹：倒计时 + 消散
      let smokeHidden = false
      for (let i = this.smokes.length - 1; i >= 0; i--) {
        const sm = this.smokes[i]
        sm.t -= rawDt
        const mat = sm.mesh.material as THREE.MeshBasicMaterial
        mat.opacity = Math.min(0.55, sm.t * 0.3)
        if (Math.hypot(this.pos.x - sm.x, this.pos.z - sm.z) < sm.r) {
          smokeHidden = true
          if (sm.heal && this.hp > 0) { this.hp = Math.min(uiState.maxHp, this.hp + sm.heal * rawDt); uiState.hp = this.hp } // 疗愈烟幕/激素雾回血
        }
        if (sm.t <= 0) { this.world.scene.remove(sm.mesh); this.smokes.splice(i, 1) }
      }
      // 绊雷：敌人踩中 → 爆炸 + 全图标点
      for (let i = this.mines.length - 1; i >= 0; i--) {
        const mn = this.mines[i]
        const step = this.enemies.enemies.find(e => !e.dead && !e.boss
          && Math.abs(e.group.position.y - mn.floorY) < 2.5
          && Math.hypot(e.group.position.x - mn.x, e.group.position.z - mn.z) < 1.4)
        if (!step) continue
        this.world.scene.remove(mn.mesh)
        this.mines.splice(i, 1)
        let hit = 0
        for (const e of this.enemies.enemies) {
          if (e.dead) continue
          if (Math.hypot(e.group.position.x - mn.x, e.group.position.z - mn.z) < 4.5
            && Math.abs(e.group.position.y - mn.floorY) < 3) {
            const killed = this.enemies.damage(e, Math.round(130 * (this.theme.mods.explosiveMul ?? 1))) // 赛季主题：爆炸伤害倍率
            hit++
            if (killed) this.onEnemyKilled(e, 'explosive'); else this.checkBossFrenzy(e)
          }
        }
        this.world.mapMarkers.push({ x: mn.x, z: mn.z, kind: 'patrol', name: '绊雷爆炸' })
        this.toast(`💥 绊雷爆炸！命中 ${hit} 个敌人`, 'cyan')
        uiState.killFeed = ['💥 绊雷爆炸（已全图标点）', ...uiState.killFeed].slice(0, 4)
        this.recoilT = 1
        notify()
      }

      // 敌人（大战场：目标表 = 存活队友，敌人就近选择玩家或队友攻击）
      this.warTargetList = (this.war && this.allies)
        ? this.allies.enemies.filter(a => !a.dead).map(a => ({ pos: a.group.position.clone().setY(a.baseY + 1.62), alive: true, ally: a }))
        : []
      this.enemies.update(dt, this.pos, this.hp > 0, this.world.obstacleMeshes, (dmg, from, e, ti) => this.enemyShoot(dmg, from, e, ti ?? 0), this.world.doors,
      { targets: this.warTargetList, onGrenade: (from, to) => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6),
          new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: 0xff3b30, emissiveIntensity: 1.5 }))
        mesh.position.copy(from)
        this.world.scene.add(mesh)
        const target = to.clone(); target.y = Math.max(0.2, to.y - 1.4)
        this.grenades.push({ mesh, target, t: 1.2, from })
        this.toast('💣 手雷！快躲开！', 'red')
      },
        seeMul: this.opMods.seeRange, invisible: this.invisT > 0 || smokeHidden }) // 烟雾内敌人失去视线
      // 补员（摸金乐园：无敌人）
      this.spawnTimer -= dt
      if (this.world.mapId !== 'lootpark' && this.spawnTimer <= 0 && this.enemies.aliveCount() < 7) {
        this.spawnTimer = 9
        const tier = Math.min(3, Math.floor((this.raidDuration - this.raidLeft) / 90))
        const rk = Math.random()
        const k = rk < 0.12 ? 'heavy' : rk < 0.22 ? 'grenadier' : rk < 0.32 ? 'scout' : 'normal'
        this.enemies.spawn(this.randomSpawnPos(50), tier + Math.floor(Math.random() * 2), { kind: k })
      }

      // 门：走近自动推开（未上锁的）；上锁的门提示刷卡
      let lockedDoorNear: Door | null = null
      {
        const feet = this.pos.y - EYE
        for (const d of this.world.doors) {
          if (Math.abs(feet - d.base) > 2.4) continue
          const dist = Math.hypot(d.x - this.pos.x, d.z - this.pos.z)
          if (!d.open && dist < 1.9 && !d.lockedBy) d.open = true // 推开
          if (!d.open && d.lockedBy && dist < 2.6) lockedDoorNear = d
        }
      }
      // 门动画
      for (const d of this.world.doors) {
        if (d.open && d.openT < 1) {
          d.openT = Math.min(1, d.openT + dt * 3)
          d.pivot.rotation.y = d.rot - d.openT * 1.85
        }
      }

      // ============ 局内专属任务：倒计时与完成 ============
      const mm2 = MAP_MISSIONS[this.world.mapId]
      if (mm2 && this.missionStarted && !this.missionDone) {
        // defend：启动瞬间刷一波拦截敌人
        if (mm2.type === 'defend' && !this.missionWaveSpawned) {
          this.missionWaveSpawned = true
          const wy = mm2.objPos.floorY ?? 0 // 与目标点同层（高塔顶层/雷达楼二层也会来人）
          for (let i = 0; i < mm2.wave; i++) {
            const a = Math.random() * Math.PI * 2
            const r = 5 + Math.random() * 5
            this.enemies.spawn(new THREE.Vector3(mm2.objPos.x + Math.cos(a) * r, wy, mm2.objPos.z + Math.sin(a) * r), 1 + Math.floor(Math.random() * 2))
          }
          this.toast(`⚠️ 敌人被惊动了！${mm2.wave} 名敌人正在逼近`, 'red')
        }
        this.missionTimer -= dt
        const ceil = Math.max(0, Math.ceil(this.missionTimer))
        if (ceil !== this.missionTimerUi) { this.missionTimerUi = ceil; uiState.missionTimer = ceil; notify() }
        if (this.missionTimer <= 0) {
          this.missionDone = true
          uiState.missionDone = true
          uiState.missionTimer = -1
          // 引导光柱退场
          for (const b of this.world.missionGuides) this.world.scene.remove(b)
          // 奖励箱现身
          for (const c of this.world.containers) {
            if (!c.hidden) continue
            c.hidden = false
            c.mesh.visible = true
          }
          if (mm2.type === 'breach') {
            // 爆破：移除碎石挡板与碰撞体
            const w = this.world.missionWall
            if (w) {
              for (const m of w.meshes) this.world.scene.remove(m)
              const ci = this.world.colliders.indexOf(w.aabb)
              if (ci >= 0) this.world.colliders.splice(ci, 1)
            }
            sfx.boom()
            this.recoilT = 1 // 屏幕震动
            this.toast(`💥 破壁成功！取走物资，成功撤离后 +${mm2.reward} 金币`, 'cyan')
          } else {
            sfx.extract()
            this.toast(`🎯 任务「${mm2.name}」完成！奖励箱已解锁，成功撤离后 +${mm2.reward} 金币`, 'cyan')
          }
          notify()
        }
      }

      // ===== 冰湖垂钓：咬钩相位推进 =====
      if (this.fishing) {
        this.fishing.t += dt
        if (this.fishing.phase === 'wait' && this.fishing.t >= this.fishing.need) {
          this.fishing = { phase: 'bite', t: 0, need: 0.9 }
          uiState.fishUI = { phase: 'bite', since: performance.now(), dur: 0.9 }
          sfx.nibble()
          notify()
        } else if (this.fishing.phase === 'bite' && this.fishing.t >= this.fishing.need) {
          this.fishing = null
          uiState.fishUI = null
          this.toast('🎣 提竿慢了，鱼儿脱钩……', 'red')
          notify()
        }
        if (this.fishing && this.world.activity
          && !this.world.activity.fishSpots.some(s => Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < 3.4)) {
          this.fishing = null  // 离开钓点自动收竿
          uiState.fishUI = null
          notify()
        }
      }
      // ===== 口琴回血（每秒 3 点，持续 6 秒） =====
      if (this.harpHealT > 0) {
        this.harpHealT -= dt
        const hpBefore = Math.round(this.hp)
        this.hp = Math.min(uiState.maxHp, this.hp + 3 * dt)
        if (Math.round(this.hp) !== hpBefore) { uiState.hp = Math.round(this.hp); notify() }
      }
      // ===== 乐谱残页：漂浮旋转动画 =====
      if (this.world.activity) {
        const pt2 = performance.now() / 1000
        for (const pg of this.world.activity.pages) {
          if (!pg.mesh.visible) continue
          pg.mesh.position.y = 1.15 + Math.sin(pt2 * 2 + pg.x) * 0.1
          pg.mesh.rotation.y = pt2 * 1.2
        }
      }

      // 交互提示
      const near = this.nearestContainer()
      let prompt = ''
      if (mm2 && !this.missionDone && !uiState.invOpen) {
        if (!this.missionAccepted && this.missionNear(mm2.acceptPos, 2.6)) prompt = `按 F 接取任务「${mm2.name}」`
        else if (mm2.type === 'lamps' && this.missionAccepted && this.world.lampStands) {
          const st = this.world.lampStands
          const un = st.find(s => !s.lit && this.missionNear({ x: s.x, z: s.z, floorY: s.floorY }, 2.2))
          if (un) prompt = `按 F 点燃长明灯（${st.filter(s => s.lit).length}/${st.length}）`
        }
        else if (this.missionAccepted && !this.missionStarted && this.missionNear(mm2.objPos, 2.8)) prompt = mm2.type === 'breach' ? '按 F 安放炸药' : '按 F 启动装置'
        else if (this.missionStarted) prompt = mm2.type === 'breach' ? `🧨 引爆中 ${Math.max(0, Math.ceil(this.missionTimer))}s……` : `🛡️ 坚守中 ${Math.max(0, Math.ceil(this.missionTimer))}s……`
      }
      if (lockedDoorNear && !uiState.invOpen && !prompt) { // 任务提示优先
        prompt = this.hasCard(lockedDoorNear.lockedBy!) ? `按 F 刷${lockedDoorNear.lockedName}开门` : `上锁了——需要【${lockedDoorNear.lockedName}】`
      }
      if (near && !uiState.invOpen && !lockedDoorNear && !prompt) { // 锁门提示优先于容器搜索提示
        prompt = near.title === '售货机' && !near.searched ? `按 F 投币 300 金币购买补给`
          : near.searched ? `按 F 打开 ${near.title}` : `按 F 搜索 ${near.title}`
      }
      // S11 活动提示：垂钓状态 / 钓点 / 木屋 / 残页
      if (this.world.mapId === 'snow' && this.world.activity && !uiState.invOpen) {
        const act = this.world.activity
        if (this.fishing) prompt = this.fishing.phase === 'bite' ? '❗有鱼咬钩——按 F 提竿！' : '🎣 垂钓中……受击或离开会收竿'
        else if (act.fishSpots.some(s => Math.hypot(s.x - this.pos.x, s.z - this.pos.z) < 2.8)) {
          prompt = !this.fishSave.rod
            ? (!this.fishSave.acc ? '按 F 接下垂钓委托' : this.fishSave.kills >= FISH_TASK_KILLS ? '按 F 领取冰钓竿' : `🎣 委托进行中 ${this.fishSave.kills}/${FISH_TASK_KILLS}`)
            : this.raidCatch >= RAID_CATCH_CAP ? '🎣 本局渔获已达上限' : '按 F 抛竿垂钓'
        }
        else if (Math.hypot(act.hut.x - this.pos.x, act.hut.z - this.pos.z) < 3.2) prompt = '按 F 与守夜人佐拉交谈'
        else if (this.harpSave.stage === 2 && act.pages.some(pg => pg.mesh.visible && Math.hypot(pg.x - this.pos.x, pg.z - this.pos.z) < 2.4)) prompt = '按 F 拾取乐谱残页'
      }
      // 惊喜渡鸦：路灯提示
      if (this.ravenActive && !uiState.invOpen && !prompt) {
        const feetY2 = this.pos.y - EYE
        const lamp = this.ravenLamps.find(l => l.left > 0 && Math.abs(l.floorY - feetY2) < 2.5 && Math.hypot(l.x - this.pos.x, l.z - this.pos.z) < 2.6)
        if (lamp) prompt = `🐦‍⬛ 按 F 向渡鸦路灯提交收藏品（蜡烛 ${lamp.left}/${RAVEN_CANDLES}，提交越多收益越高风险越大）`
      }
      if ((distExtract < 6.2 && sameLevel) || (distExtract2 < 6.2 && sameLevel2)) prompt = '正在撤离，请勿离开光圈！'
      else if ((distExtract < 12 && sameLevel) || (distExtract2 < 12 && sameLevel2)) prompt = '再走进青色光圈中心一些即可撤离'
      if (uiState.prompt !== prompt) { uiState.prompt = prompt; notify() }

      // 相机
      this.camera.position.copy(this.pos)
      this.camera.rotation.set(0, 0, 0)
      this.camera.rotateY(this.yaw)
      this.camera.rotateX(this.pitch)
      const targetFov = this.ads ? this.baseFov / this.effGun().zoom : this.baseFov
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12)
      this.camera.updateProjectionMatrix()

      // 夜战手电跟随视线
      if (this.torch) {
        this.torch.position.copy(this.pos)
        const fdir = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch))
        this.torch.target.position.copy(this.pos).add(fdir.multiplyScalar(12))
      }
      this.positionViewmodel(dt)
      this.muzzleFlash.intensity = Math.max(0, this.muzzleFlash.intensity - dt * 30)

      // 飘雪：围绕相机循环下落 + 横向风摆；雷达天线持续旋转
      if (this.snowPts && this.snowVel) {
        const attr = this.snowPts.geometry.getAttribute('position') as THREE.BufferAttribute
        const arr = attr.array as Float32Array
        const t = performance.now() / 1000
        for (let i = 0; i < this.snowVel.length; i++) {
          arr[i * 3 + 1] -= this.snowVel[i] * dt
          arr[i * 3] += Math.sin(t * 1.7 + i) * dt * 1.2
          if (arr[i * 3 + 1] < 0) {
            arr[i * 3] = this.pos.x + (Math.random() - 0.5) * 120
            arr[i * 3 + 1] = 30 + Math.random() * 10
            arr[i * 3 + 2] = this.pos.z + (Math.random() - 0.5) * 120
          }
          // 远离相机超过 70m 的拉回（跟随玩家移动）
          if (Math.abs(arr[i * 3] - this.pos.x) > 70) arr[i * 3] = this.pos.x + (Math.random() - 0.5) * 120
          if (Math.abs(arr[i * 3 + 2] - this.pos.z) > 70) arr[i * 3 + 2] = this.pos.z + (Math.random() - 0.5) * 120
        }
        attr.needsUpdate = true
      }
      if (this.radarDish) this.radarDish.rotation.y += dt * 0.6

      // 逐格揭示：到点的物品播放提示音（蓝色及以上）
      if (this.activeLoot?.reveal) {
        const ts = Date.now()
        for (const p of this.activeLoot.grid.placed) {
          const at = this.activeLoot.reveal[p.item.uid]
          if (at && at <= ts && !this.revealAnnounced.has(p.item.uid)) {
            this.revealAnnounced.add(p.item.uid)
            if (RARITY_ORDER.indexOf(p.item.rarity) >= 2) sfx.pickup(0)
          }
        }
      }

      // UI 节流同步
      const now = performance.now()
      if (now - this.lastNotify > 120) {
        this.lastNotify = now
        uiState.hp = this.hp
        uiState.mag = this.mag
        uiState.playerX = this.pos.x
        uiState.playerZ = this.pos.z
        uiState.playerYaw = this.yaw
        uiState.raidTime = Math.max(0, this.raidLeft)
        uiState.searching = this.searchTarget ? Math.min(1, this.searchT) : uiState.searching
        notify()
      }
    }

    // 特效更新
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i]
      t.life -= dt
      ;(t.line.material as THREE.LineBasicMaterial).opacity = Math.max(0, t.life / 0.08) * 0.9
      if (t.life <= 0) { this.world.scene.remove(t.line); this.tracers.splice(i, 1) }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]
      s.life -= dt
      s.vel.y -= 9 * dt
      s.mesh.position.add(s.vel.clone().multiplyScalar(dt))
      if (s.life <= 0) { this.world.scene.remove(s.mesh); this.sparks.splice(i, 1) }
    }
    // 撤离点脉动
    if (this.world.extractMesh) {
      const m = this.world.extractMesh.material as THREE.MeshStandardMaterial
      m.opacity = 0.5 + Math.sin(performance.now() / 400) * 0.2
    }

    this.renderer.render(this.world.scene, this.camera)
  }

  private enemyShoot(dmg: number, from: THREE.Vector3, _e: Enemy, ti = 0) {
    // 大战场：敌人可能以队友为目标（ti>0 → warTargetList[ti-1]）
    if (ti > 0 && this.war && this.allies) {
      const ally = this.warTargetList[ti - 1]?.ally
      if (!ally || ally.dead) return
      const ap = ally.group.position
      const dist = from.distanceTo(ap)
      const hitChance = THREE.MathUtils.clamp(0.55 + _e.acc - dist * 0.018, 0.12, 0.65)
      const hit = Math.random() < hitChance
      sfx.enemyShot()
      const aim = ap.clone(); aim.y = ally.baseY + 1.3
      const target = hit
        ? aim.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3))
        : aim.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 4))
      this.spawnTracer(from.clone().add(new THREE.Vector3(0, 0.2, 0)), target, 0xff6a4a)
      if (hit) {
        const killed = this.allies.damage(ally, dmg * 1.4, from)
        if (killed) this.onAllyDeath(ally, _e)
      }
      return
    }
    const toPlayer = this.pos.clone().sub(from)
    const dist = toPlayer.length()
    const hitChance = THREE.MathUtils.clamp(0.75 + _e.acc - dist * (_e.boss ? 0.012 : 0.02), _e.boss ? 0.35 : 0.15, 0.7 + _e.acc)
    const hit = Math.random() < hitChance
    sfx.enemyShot()
    // 曳光：命中到玩家，未命中到附近
    const target = hit
      ? this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3))
      : this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 4))
    this.spawnTracer(from.clone().add(new THREE.Vector3(0, 0.2, 0)), target, 0xff6a4a)
    if (hit && this.vehicle) {
      // 玩家在载具内：子弹由载具装甲吸收
      this.damageVehicle(this.vehicle, dmg, true)
      return
    }
    if (hit && this.hp > 0) {
      if (uiState.creator) return
      // 干员减伤：被动「重型装甲」+ 主动「能量护甲」
      let mul = 1 - this.opMods.reduce
      if (this.armorT > 0) mul *= 1 - this.armorPower // 重装堡垒：全向减伤
      // 防爆盾 / 盾式破障器冲锋：正面 150° 扇形减伤
      const frontReduce = Math.max(this.shieldT > 0 ? this.shieldReduce : 0, this.dash?.frontReduce ?? 0)
      if (frontReduce > 0) {
        const ax = _e.group.position.x - this.pos.x, az = _e.group.position.z - this.pos.z
        const facing = Math.atan2(-Math.sin(this.yaw), -Math.cos(this.yaw))
        let diff = Math.abs(Math.atan2(ax, az) - facing)
        if (diff > Math.PI) diff = 2 * Math.PI - diff
        if (diff < 1.3) mul *= 1 - frontReduce
      }
      let real = dmg * mul
      // 护甲/头盔减伤：敌人穿透（普通 1 / 重甲与 Boss 3）vs 护甲等级
      const pen = (_e.boss || _e.kind === 'heavy') ? 3 : 1
      const absorb = (gear: ItemInstance | null, chance: number) => {
        if (!gear || (gear.dur ?? 0) <= 0) return
        const def = defOf(gear)
        const lv = def.armorLv ?? 1
        if (Math.random() >= chance) return
        const full = lv >= pen ? 0.15 * lv : 0.08 * lv // 打不穿全效，打穿了减半
        real *= 1 - full
        gear.dur = Math.max(0, (gear.dur ?? def.durability ?? 50) - dmg * (pen > lv ? 0.5 : 0.35))
        if (gear.dur <= 0) { this.toast(`${def.icon} ${def.name} 耐久耗尽，碎了！`, 'red'); sfx.dead() }
        this.syncGearUI()
      }
      absorb(this.vest, 1)      // 防弹衣挡躯干（总是生效判定）
      absorb(this.helmet, 0.25) // 头盔：25% 概率判定为头部受击
      this.hp -= real
      if (this.fishing) { this.fishing = null; uiState.fishUI = null; this.toast('🎣 受击惊扰，收竿！', 'red') }
      uiState.hp = Math.max(0, this.hp)
      uiState.damageFlash = performance.now()
      this.lastHurtT = performance.now()
      sfx.hurt()
      notify()
      if (this.hp <= 0) {
        if (this.onPlayerDeath()) return
        uiState.hp = 0
        this.endRaid(false)
      }
    }
  }

  run() {
    this.spawnInitialEnemies()
    this.syncGunUI()
    this.loop()
  }

  dispose() {
    try { sfx.windStop() } catch { /* 忽略 */ }
    this.disposed = true
    this.ac.abort() // 移除 bindInput 注册的全部监听
    removeEventListener('resize', this.onResize)
    document.removeEventListener('pointerlockchange', this.onLockChange)
    this.renderer.dispose()
  }
}
