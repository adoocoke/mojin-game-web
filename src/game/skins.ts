// ====================== 枪皮系统 ======================
// 皮肤改变第一人称视模的配色/发光，永久拥有、按枪装备，存档在本地（不随赛季重置）。
// 来源：商店金币购买 / 官方活动镜像发放（如「登录领皮肤」类活动）/ 后续可接成就、掉落等。
// 注：皮肤名可引用官方活动名（事实信息），但配色设计均为原创，不复制官方皮肤美术。

import type { Rarity } from './types'

export interface SkinDef {
  id: string
  name: string
  icon: string
  rarity: Rarity
  /** 适用枪械 gunId；'any' = 全武器通用 */
  gun: string | 'any'
  /** 主色（枪身/刀身） */
  main: number
  /** 配件色（枪管/弹匣/握把等深色件），缺省保持原色 */
  accent?: number
  /** 自发光 */
  emissive?: number
  emissiveIntensity?: number
  /** 面板展示与获取途径说明 */
  desc: string
  /** 商店售价（金币）；无价签 = 仅活动发放 */
  price?: number
}

export const SKINS: SkinDef[] = [
  // ---------- 常驻商店 ----------
  { id: 'sk_sand',    name: '战术沙色',   icon: '🏜️', rarity: 'green',  gun: 'any',  main: 0xb09a6a, accent: 0x6b5f45, price: 800,
    desc: '经典沙漠迷彩涂装，低调耐脏' },
  { id: 'sk_forest',  name: '丛林猎手',   icon: '🌲', rarity: 'green',  gun: 'any',  main: 0x4a5d3a, accent: 0x2c3624, price: 800,
    desc: '深绿丛林涂装，草丛里更难被察觉（心理作用）' },
  { id: 'sk_arctic',  name: '极地白',     icon: '❄️', rarity: 'blue',   gun: 'any',  main: 0xdde4ea, accent: 0x8a98a5, price: 2000,
    desc: '雪原极地涂装，雪地图限定气质' },
  { id: 'sk_crimson', name: '猩红突袭',   icon: '🩸', rarity: 'purple', gun: 'any',  main: 0x8a1f2b, accent: 0x2a0d10, emissive: 0x5a0d16, emissiveIntensity: 0.25, price: 4500,
    desc: '猩红涂装，枪身泛着不祥的暗光' },
  { id: 'sk_aurora',  name: '极光',       icon: '🌌', rarity: 'cyan',   gun: 'any',  main: 0x1f4a5a, accent: 0x0d2230, emissive: 0x2ad6c8, emissiveIntensity: 0.4, price: 9000,
    desc: '深蓝枪身上流转着极光般的青光' },
  // ---------- 官方活动镜像发放（无价签，仅活动获取） ----------
  { id: 'sk_aug_congee', name: '金粥年',  icon: '🎖️', rarity: 'red',    gun: 'aug',  main: 0xd8c88a, accent: 0x6a5a30, emissive: 0xffd94d, emissiveIntensity: 0.3,
    desc: '二周年庆「传说外观登录领」活动发放（对应官方：AUG-金粥年）' },
  { id: 'sk_daniel',  name: '彦祖同行',   icon: '🕶️', rarity: 'cyan',   gun: 'any',  main: 0x16181d, accent: 0xb8923a, emissive: 0xd8a83a, emissiveIntensity: 0.2,
    desc: '「彦祖回归联动」活动发放的黑金涂装' },
  { id: 'sk_zhouyear', name: '洲年限定',  icon: '🏎️', rarity: 'purple', gun: 'any',  main: 0x7a1622, accent: 0xd8c88a, emissive: 0xff5a3c, emissiveIntensity: 0.22,
    desc: '「洲年限定」活动发放的红金纪念涂装' },
  { id: 'sk_trickster', name: '捣蛋鬼', icon: '🎃', rarity: 'purple', gun: 'any', main: 0x8a4a12, accent: 0x5a2a7a, emissive: 0xff8a2a, emissiveIntensity: 0.25,
    desc: '「战场畅玩月」累计对局奖励：南瓜橙撞色魅紫的甜趣涂装（对应官方：LAV-G1步战车-捣蛋鬼，配色原创）' },
  { id: 'sk_hotpot', name: '猛火强攻', icon: '🔥', rarity: 'red', gun: 'any', main: 0x9a1a12, accent: 0xd8a03a, emissive: 0xff4a1a, emissiveIntensity: 0.3,
    desc: '「火锅对决」积分大奖捆绑包开出的限定涂装：辣红枪身浇牛油金纹（对应官方：猛火强攻捆绑包，配色原创）' },
  { id: 'sk_m700_jingdian', name: '静点', icon: '🌠', rarity: 'red',    gun: 'm700', main: 0x14263a, accent: 0x9fb4c8, emissive: 0x7fd4ff, emissiveIntensity: 0.35,
    desc: '「极星守望」绩效嘉奖：星夜深蓝枪身缀银白星点（对应官方：M700狙击步枪-静点，配色原创）' },
  { id: 'sk_elegant_black', name: '高雅黑', icon: '🖤', rarity: 'purple', gun: 'any', main: 0x17171a, accent: 0x8a7a52, emissive: 0x3a3423, emissiveIntensity: 0.18,
    desc: '「高雅黑补给」活动发放：曜石黑枪身配哑金描边（对应官方：高雅黑系列武器外观，配色原创）' },
  { id: 'sk_cookie', name: '贪吃鬼',     icon: '🍪', rarity: 'blue',   gun: 'any',  main: 0x6a4a36, accent: 0xf2e3c8, emissive: 0xff9fb0, emissiveIntensity: 0.15, price: 6000,
    desc: '「贪吃鬼系列外观」活动期间上架：可可甜趣涂鸦涂装（对应官方：贪吃鬼系列，配色原创）' },
  { id: 'sk_asara', name: '阿萨拉恶灵', icon: '🐍', rarity: 'purple', gun: 'any', main: 0x3a4a2a, accent: 0x8a2a1a, emissive: 0x6aff3a, emissiveIntensity: 0.2,
    desc: '「捣蛋鬼商店 / 畅玩加码」代币兑换：苔绿枪身缠赤纹、泛毒光（对应官方：P90冲锋枪-阿萨拉恶灵；本游戏无 P90，等价镜像为全武器通用涂装，配色原创）' },
  { id: 'sk_ash12_hvk', name: '哈夫克卫队', icon: '🛡️', rarity: 'red', gun: 'any', main: 0x2a2f26, accent: 0xb8a24a, emissive: 0xd8c25a, emissiveIntensity: 0.25,
    desc: '「微光时刻将至」登录嘉奖：卫队墨绿枪身镶徽金线（对应官方：ASh-12战斗步枪-哈夫克卫队；本游戏无 ASh-12，等价镜像为全武器通用涂装，配色原创）' },
  { id: 'sk_m4a1_sanshi', name: '散失', icon: '🌫️', rarity: 'red', gun: 'm4a1', main: 0x1a1d22, accent: 0x4a5a6a, emissive: 0x6a8aaa, emissiveIntensity: 0.22,
    desc: '「黑潮赛季补给」累计嘉奖：雾灰枪身如硝烟散佚（对应官方：M4A1突击步枪-散失，配色原创）' },
  // ---------- S12 微光赛季 · 影之刃零联动 ----------
  { id: 'sk_g3_qixing', name: '七星', icon: '✨', rarity: 'red', gun: 'any', main: 0x141c2e, accent: 0x8a96b8, emissive: 0xbfd4ff, emissiveIntensity: 0.32,
    desc: '「影之刃零联动」登录嘉奖：玄青枪身缀七点银星，如夜空列宿（对应官方：G3战斗步枪-七星；本游戏无 G3，等价镜像为全武器通用涂装，配色原创）' },
  { id: 'sk_knife_heishang', name: '黑伤', icon: '⚔️', rarity: 'red', gun: 'knife', main: 0x121216, accent: 0x3a0d12, emissive: 0xd81f2e, emissiveIntensity: 0.4, price: 52000,
    desc: '影之刃零联动传说近战：玄铁刀身，刃锋半褪时赤芒流转（对应官方：黑伤捆绑包；等价镜像为战术匕首涂装，限时金币上架，配色原创）' },
  { id: 'sk_baimang', name: '白蟒赤练', icon: '🐍', rarity: 'red', gun: 'any', main: 0xe8e2d4, accent: 0x8a1a24, emissive: 0xd84a3a, emissiveIntensity: 0.28, price: 38000,
    desc: '影之刃零联动传说武器外观：月白蟒鳞枪身缠赤练朱纹（对应官方：白蟒赤练捆绑包 11/13 上架，K437/P90/QJB201；本游戏无对应枪型，等价镜像为全武器通用涂装，限时金币上架，配色原创）' },
  { id: 'sk_thunderbreath', name: '雷霆之息', icon: '⚡', rarity: 'cyan', gun: 'any', main: 0x1a2a4a, accent: 0x6a7a92, emissive: 0x4ab8ff, emissiveIntensity: 0.38, price: 15000,
    desc: '「银翼·雷霆之息」窗口期上架：雷云蓝枪身缠绕电弧光纹（对应官方：干员研究外观 银翼-雷霆之息；本游戏无干员外观系统，等价镜像为全武器通用涂装，配色原创）' },
  // ---------- 2026-11-06 公告批次 ----------
  { id: 'sk_uzi_atlantis', name: '亚特兰蒂斯', icon: '🌊', rarity: 'purple', gun: 'uzi', main: 0x14355a, accent: 0x2e8ac8, emissive: 0x5ac8f0, emissiveIntensity: 0.3,
    desc: '「阿萨拉邀约」嘉奖：深海蓝枪身泛潮汐光纹（对应官方：亚特兰蒂斯-UZI冲锋枪，配色原创）' },
  { id: 'sk_rose_death', name: '死神玫瑰', icon: '🥀', rarity: 'red', gun: 'any', main: 0x1c1216, accent: 0x8a1a2a, emissive: 0xd8b24a, emissiveIntensity: 0.28, price: 4800,
    desc: '「死神玫瑰捆绑包」限时上架：暗金雕花缠枯玫瑰（对应官方：死神玫瑰-腾龙/ASVal/S12K 系列，2400 三角券；本游戏等价镜像为全武器通用涂装，配色原创）' },
  // ---------- 2026-11-19 公告批次 ----------
  { id: 'sk_jiyefenghuo', name: '极夜烽火', icon: '🌌', rarity: 'red', gun: 'any', main: 0x0d1830, accent: 0x2a4a7a, emissive: 0x4ae8d8, emissiveIntensity: 0.34, price: 4800,
    desc: '「极夜烽火—2026烽火世界杯捆绑包」限时上架：极夜深蓝枪身映极光青焰、余烬橙纹收边（对应官方：AWM/AS Val/QCQ171 极夜烽火武器外观+系列挂饰/头像/军牌/喷漆，11/20-12/19 商城 2400 三角券；本游戏等价镜像为全武器通用涂装，配色原创）' },
  // ---------- 2026-11-25 公告批次（合金装备Δ食蛇者联动，11/27 开启） ----------
  { id: 'sk_mgs_qianlong', name: '潜龙谍影', icon: '🐍', rarity: 'red', gun: 'any', main: 0x22301c, accent: 0x101408, emissive: 0x6a9a4a, emissiveIntensity: 0.26,
    desc: '「联动传说赠礼」任务嘉奖：深林绿枪身覆枯叶斑纹、苔光幽微（对应官方：联动传说枪械外观 MGSΔ-SR-3M 任务免费获取；本游戏无 SR-3M，等价镜像为全武器通用涂装，配色原创）' },
  { id: 'sk_mgs_naked', name: '裸蛇潜行', icon: '🕵️', rarity: 'red', gun: 'any', main: 0x3a3624, accent: 0x1c1a12, emissive: 0xc8a24a, emissiveIntensity: 0.22, price: 36000,
    desc: '「无名·裸蛇」限定登场窗口期上架：橄榄褐枪身配沙色战术织带纹（对应官方：无名-裸蛇奖池 11/27-12/31，含 MGSΔ-S12K 等；本游戏无干员外观系统与 S12K，等价镜像为全武器通用涂装限时金币上架，配色原创）' },
  // ---------- 2026-12-03 公告批次（12/4 起陆续开启） ----------
  { id: 'sk_akm_beijing', name: '北境战纪', icon: '🏆', rarity: 'red', gun: 'akm', main: 0x1a2430, accent: 0x8a94a2, emissive: 0xffd24a, emissiveIntensity: 0.3,
    desc: '「烽火世界杯·冠军庆典」嘉奖：霜夜蓝钢枪身镶冠军金线，致敬 2026 瑞典烽火世界杯总冠军 RSG（对应官方：庆典奖励 AKM突击步枪-北境战纪，配色原创）' },
  { id: 'sk_linjie_dose', name: '临界剂量', icon: '🧪', rarity: 'red', gun: 'any', main: 0x14202a, accent: 0x2a4a44, emissive: 0x4affc8, emissiveIntensity: 0.36, price: 5200,
    desc: '「临界剂量捆绑包」限时上架：深海黑枪身析出荧青药剂光纹、蝶翼紫收边（对应官方：临界剂量-蝶/临界剂量-MCX LT突击步枪+系列名片军牌头像喷漆语音，12/4-2027/1/17 商城 2690 三角券；本游戏无对应枪型与干员外观系统，等价镜像为全武器通用涂装，配色原创）' },
]

// ====================== 存档（永久，不随赛季重置） ======================
const KEY = 'mojin_skins_v1'

export interface SkinSave {
  owned: string[]                  // 已拥有皮肤 id
  equipped: Record<string, string> // gunId -> skinId（每把枪独立装备位，含 knife）
}

export function loadSkins(): SkinSave {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as SkinSave
      if (Array.isArray(s.owned) && s.equipped) return s
    }
  } catch { /* 忽略 */ }
  return { owned: [], equipped: {} }
}

export function saveSkins(s: SkinSave) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* 忽略 */ }
}

export function skinDef(id: string): SkinDef | undefined {
  return SKINS.find(s => s.id === id)
}

export function hasSkin(save: SkinSave, id: string): boolean {
  return save.owned.includes(id)
}

/** 发放皮肤；返回是否为新获得 */
export function grantSkin(save: SkinSave, id: string): boolean {
  if (hasSkin(save, id) || !skinDef(id)) return false
  save.owned.push(id)
  saveSkins(save)
  return true
}

/** 购买皮肤；返回 null 成功，否则失败原因 */
export function buySkin(save: SkinSave, id: string, money: number): { ok: true; cost: number } | { ok: false; reason: string } {
  const d = skinDef(id)
  if (!d) return { ok: false, reason: '皮肤不存在' }
  if (!d.price) return { ok: false, reason: '该皮肤仅活动发放' }
  if (hasSkin(save, id)) return { ok: false, reason: '已拥有' }
  if (money < d.price) return { ok: false, reason: '金币不足' }
  save.owned.push(id)
  saveSkins(save)
  return { ok: true, cost: d.price }
}

/** 装备皮肤到指定枪（皮肤须已拥有且适用该枪） */
export function equipSkin(save: SkinSave, gunId: string, skinId: string): boolean {
  const d = skinDef(skinId)
  if (!d || !hasSkin(save, skinId)) return false
  if (d.gun !== 'any' && d.gun !== gunId) return false
  save.equipped[gunId] = skinId
  saveSkins(save)
  return true
}

export function unequipSkin(save: SkinSave, gunId: string) {
  delete save.equipped[gunId]
  saveSkins(save)
}

/** 某把枪当前装备的皮肤（无则 null） */
export function equippedSkin(gunId: string): SkinDef | null {
  const save = loadSkins()
  const id = save.equipped[gunId]
  if (!id) return null
  const d = skinDef(id)
  if (!d || !hasSkin(save, id)) return null
  return d
}
