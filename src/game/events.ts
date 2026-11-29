// ===================== 定期轮换活动系统 =====================
import { loadSkins, grantSkin } from './skins'
import { grantVehicleSkin } from './vehicles'

// 每 2 小时轮换一个活动（按时间窗口确定性选取，所有玩家同一时段看到同一个）
// 空档窗口由系统自动生成一个随机活动填补（随机效果 × 随机名字 × 随机强度），无需人工维护

export interface GameEvent {
  id: 'lucky' | 'goldrush' | 'airdrop' | 'bounty' | 'gunsale' | 'cards' | 'nests' | 'elite' | 'medic' | 'official'
  icon: string
  name: string
  desc: string       // 主页面展示的效果说明
  power?: number     // 自动生成活动的强度倍率（0.8 / 1.15 / 1.5，手工活动为 1）
  official?: boolean // true = 三角洲行动官方活动镜像（名称与官方一致，效果按本游戏系统等价映射）
}

export const EVENTS: GameEvent[] = [
  { id: 'lucky',    icon: '🎉', name: '狂欢爆率', desc: '所有容器爆率大幅提升，高价值物资触手可得' },
  { id: 'goldrush', icon: '💰', name: '金市上涨', desc: '仓库出售物资获得双倍金币' },
  { id: 'airdrop',  icon: '✈️', name: '空投补给', desc: '每张地图额外出现一批航空箱' },
  { id: 'bounty',   icon: '👑', name: '首领悬赏', desc: '击杀 Boss 额外奖励 1500 金币' },
  { id: 'gunsale',  icon: '🔫', name: '军火倾销', desc: '交易行全场半价，囤枪的绝佳时机' },
  { id: 'cards',    icon: '💳', name: '门禁解禁', desc: '房卡掉落概率翻倍以上，锁房宝藏等你来开' },
  { id: 'nests',    icon: '🥚', name: '百鸟朝凤', desc: '鸟窝大丰收，黄金鸟蛋出现概率大幅提升' },
  { id: 'elite',    icon: '☠️', name: '精英出没', desc: '更强的精英敌人入场，击杀掉落也更加丰厚' },
  { id: 'medic',    icon: '💊', name: '战地医疗', desc: '医疗物资效果提升 50%，战场续航更持久' },
]

// 自动生成活动的名字库（每种效果多个备选名字，组合出“新活动”）
const GEN_NAMES: Record<GameEvent['id'], string[]> = {
  lucky:    ['好运狂潮', '天赐良机', '福星高照', '宝藏时刻'],
  goldrush: ['黄金风暴', '收购狂潮', '金商云集', '溢价时刻'],
  airdrop:  ['补给空投', '军援抵达', '天降补给', '运输航线'],
  bounty:   ['通缉令', '猎首行动', '悬赏翻倍', '围剿令'],
  gunsale:  ['军火大促', '枪械特卖', '清仓甩卖', '军购狂欢'],
  cards:    ['门禁泄露', '钥匙流通', '卡贩出没', '解禁时刻'],
  nests:    ['候鸟迁徙', '金蛋时节', '鸟巢繁盛', '百鸟归林'],
  elite:    ['强敌压境', '精英集结', '猎手对决', '硬核战区'],
  medic:    ['医疗驰援', '战地医院', '特效药剂', '生命线'],
  official: ['官方活动'], // 中性 id：仅官方镜像使用，不参与自动生成
}
// 自动活动的强度档位描述
const POWER_LABEL: Record<number, string> = { 0.8: '小幅', 1.15: '中幅', 1.5: '大幅' }

// ===================== 三角洲行动官方活动镜像 =====================
// 官方无活动数据接口，此表人工维护：官方活动更新后同步修改本表即可，引擎零改动。
// 处于官方活动窗口时，当期官方活动按 2 小时轮换上阵（名称与官方一致，效果等价映射到本游戏系统）；
// 官方活动空档期回退到上方的常驻轮换。道具掉落类活动（lootTag）在窗口期内全程生效，数值效果类仍按轮换。
export interface OfficialEvent {
  id: GameEvent['id'] // 复用现有效果挂钩
  icon: string
  name: string        // 官方活动名
  desc: string        // 本游戏内的等价效果说明
  start: string       // 活动窗口（北京时间，ISO 格式）
  end: string
  skin?: string       // 「登录领皮肤」类活动：窗口期内首次开局发放该皮肤（skins.ts 中的皮肤 id）
  vehicleSkin?: string // 「登录领载具涂装」类活动：窗口期内首次开局发放载具涂装（vehicles.ts 中的涂装 id）
  lootTag?: 'drinkMat' | 'luckybag' | 'mandelbrick' | 'bigredbrick' | 'jixing' | 'hvk' | 'huaxiaodie' | 'yzbl' | 'faction' | 'turing2' | 'xbyhunt' | 'dfi2026' | 'zhenxuan' | 'mgsbox'  // 局内道具掉落注入（窗口期内所有此类活动同时生效）
}

const OFFICIAL_EVENTS: OfficialEvent[] = [
  // —— 二周年庆（洲年庆）周期：2026-09 ——
  { id: 'airdrop', icon: '🪂', name: '洲年空投', start: '2026-09-17T00:00:00+08:00', end: '2026-09-30T23:59:59+08:00',
    desc: '局内空投舱加倍：每张地图额外掉落空投航空箱' },
  { id: 'official', icon: '🧱', name: '猩红曼德尔砖返场', start: '2026-09-26T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00', lootTag: 'mandelbrick',
    desc: '全图容器概率刷出猩红曼德尔砖，带出到仓库破译开启，保底出红色物资' },
  { id: 'official', icon: '🏷️', name: '周年神秘折扣商店', start: '2026-09-26T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00',
    desc: '皮肤商店全场 5 折，支持限时三角券购买（🎨 皮肤页）' },
  { id: 'official', icon: '🧧', name: '红运福袋', start: '2026-09-26T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00', lootTag: 'luckybag',
    desc: '击杀 Boss、搜刮容器概率掉落红运福袋（1 格），带出到仓库开启：金币、物资好礼' },
  { id: 'elite', icon: '🛡️', name: '哈夫克保险小队', start: '2026-09-26T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00',
    desc: '精英保险小队入场（盾兵+机枪兵组合），击杀掉落大保险级物资' },
  { id: 'official', icon: '🎟️', name: '限时三角券狂欢', start: '2026-09-26T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00',
    desc: '登录领 500 券、10月1日再领 1000 券，每日首次撤离 +150 券（保底 3900）；券可购皮肤，活动结束清零' },
  { id: 'official', icon: '🍹', name: '饮品特调返场', start: '2026-09-26T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00', lootTag: 'drinkMat',
    desc: '容器掉落调酒材料，按配方+摇晃时间调制 12 种增益饮品（调错会喝醉），局内饮用获得增益' },
  // —— 外观/皮肤类：窗口期内首次开局直接发放对应皮肤（皮肤系统见 skins.ts） ——
  { id: 'official', icon: '🕶️', name: '彦祖回归联动', start: '2026-09-10T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00', skin: 'sk_daniel',
    desc: '登录即领联动皮肤「彦祖同行」（对应官方：登录领彦祖联动头像/喷漆/军牌）' },
  { id: 'official', icon: '🎖️', name: '传说外观登录领', start: '2026-09-04T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00', skin: 'sk_aug_congee',
    desc: '登录即领 AUG 传说皮肤「金粥年」（对应官方：登录领传说外观 AUG-金粥年）' },
  { id: 'official', icon: '🏎️', name: '洲年限定载具造型', start: '2026-09-24T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00', skin: 'sk_zhouyear', vehicleSkin: 'vt_zhouyear',
    desc: '登录即领皮肤「洲年限定」（对应官方：洲年限定载具造型上架）' },
  // —— S11 季中批次：2026-10 上旬（周年庆延续） ——
  { id: 'official', icon: '🎁', name: '三角券惊喜礼盒', start: '2026-10-08T00:00:00+08:00', end: '2026-10-17T23:59:59+08:00',
    desc: '登录领取周年庆限时三角券惊喜礼盒，保底 +1000 限时三角券（🎟️ 皮肤页可用，10月17日后清零）' },
  { id: 'official', icon: '🖤', name: '高雅黑补给', start: '2026-10-10T00:00:00+08:00', end: '2026-10-22T23:59:59+08:00', skin: 'sk_elegant_black',
    desc: '窗口期内首次开局发放「高雅黑」主题枪皮（对应官方：累计局内时长领取高雅黑系列武器外观）' },
  { id: 'official', icon: '🍪', name: '贪吃鬼系列外观', start: '2026-10-09T00:00:00+08:00', end: '2026-11-05T23:59:59+08:00',
    desc: '甜趣主题外观限时上架：皮肤商店金币购买通用枪皮「贪吃鬼」（对应官方：K437/杠杆式步枪/93R-贪吃鬼 系列上架）' },
  // —— S11 季中重磅玩法：极星守望（2026-10-16 开启，跨赛季长窗口） ——
  { id: 'official', icon: '🌠', name: '极星守望', start: '2026-10-16T00:00:00+08:00', end: '2027-01-21T01:59:59+08:00', lootTag: 'jixing',
    desc: '化身安全总监德穆兰征战航天基地：完成「德穆兰档案」（5 选 3）解锁扮演权限，凭安全总监工卡入局；用威胁显像/寻敌爆破车/脑机遥控战车收集 5 份干员身份牌，15 分钟后走发射区专属撤离点取胜。绩效（航天基地撤离×5）解锁 M700 传说外观「静点」，碎片合成大红藏品「灰鲭鲨·德小兰」（活动中心卡片可直达扮演）' },
  { id: 'official', icon: '🔩', name: '哈夫克军工配件', start: '2026-10-16T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00', lootTag: 'hvk',
    desc: 'M700 专属配件「HVK旋风枪身系统」「HVK旋风强化导气」限时上线：局内武器箱小概率产出，交易行限时上架（对应官方：哈夫克军工配件上新）' },
  // —— S11 常驻玩法活动（无掉落标签，纯展示入口，玩法在长弓溪谷局内） ——
  { id: 'official', icon: '🎣', name: '冰湖垂钓', start: '2026-09-01T00:00:00+08:00', end: '2027-12-31T23:59:59+08:00',
    desc: '长弓溪谷冰湖两岸钓点：完成雷达站委托领钓竿后抛竿垂钓，5 种渔获可换金币（🎣 钓点见小地图）' },
  { id: 'official', icon: '🎵', name: '守夜人的口风琴', start: '2026-09-01T00:00:00+08:00', end: '2027-12-31T23:59:59+08:00',
    desc: '湖畔木屋守夜人佐拉的三段委托：夺回头盔→集齐 4 张乐谱残页→肃清雷达站，奖励红色藏品「守夜人口风琴」（局内 H 吹奏回血）' },
  // —— 周年庆小游戏（对应官方：火锅对决，9/30 开启） ——
  { id: 'official', icon: '🍲', name: '火锅对决', start: '2026-09-30T00:00:00+08:00', end: '2026-10-22T23:59:59+08:00',
    desc: '夹菜小游戏：单格菜 +5 / 两格菜 +10 / 夹到生姜扣分，选干员技能（无名/蝶/红狼）与 5 名对手比 1 分钟夹菜，按排名得积分（每日上限 10），累计 70 积分赢「猛火强攻捆绑包」（点卡片直达）' },
  // —— 全面战场专项活动群（对应官方 10/10-11/4 档期） ——
  { id: 'official', icon: '🌐', name: '群星行动·贯穿封锁', start: '2026-10-16T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '大战场阶段挑战：累计胜利 3 场 + 累计 40 杀，领取哈夫克军工新配件「HVK旋风枪身系统」「HVK旋风强化导气」（对应官方：群星行动第七周挑战）' },
  { id: 'official', icon: '🎮', name: '战场畅玩月', start: '2026-10-10T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '大战场累计完成对局 3/6/10 场领金币与枪皮「捣蛋鬼」（对应官方：畅玩月积累活动经验领 LAV-G1步战车-捣蛋鬼 等）' },
  { id: 'official', icon: '✈️', name: '空地突袭', start: '2026-10-10T00:00:00+08:00', end: '2026-10-22T23:59:59+08:00',
    desc: '大战场限时强化：连杀 5 人解锁「空袭支援」（按 B 呼叫三连炮击，每场限 1 次）（对应官方：空地协同夺点进击模式）' },
  { id: 'official', icon: '🔭', name: '逐命十字', start: '2026-10-10T00:00:00+08:00', end: '2026-10-22T23:59:59+08:00',
    desc: '大战场限时「狙击对抗」规则：全场仅限栓动狙击枪与近战，开战前勾选加入；狙击对抗胜 2 场领 15,000 金币（对应官方：8v8 狙击与反狙击团队作战）' },
  { id: 'official', icon: '🛡️', name: '畅玩月保分', start: '2026-10-16T00:00:00+08:00', end: '2026-10-18T23:59:59+08:00',
    desc: '周末大战场战功奖励双倍结算（对应官方：10/16-18 晋升之路全天开启军功得分保护）' },
  { id: 'official', icon: '📦', name: '洲末军火库', start: '2026-10-16T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '大战场累计登录 1/2/3 天，领取洲末畅玩/上分自选包与金币（对应官方：全面战场累计登录奖励）' },
  // —— 2026-10-22 公告批次：惊喜渡鸦 & 捣蛋鬼商店 & 畅玩月 & 群星行动：绝地反击（10/23 开启） ——
  { id: 'official', icon: '🐦‍⬛', name: '惊喜渡鸦', start: '2026-10-23T00:00:00+08:00', end: '2026-10-29T23:59:59+08:00',
    desc: '零号大坝/长弓溪谷/巴克什/航天基地刷新渡鸦路灯（黑夜与潮汐监狱除外）：靠近按 F 提交本局搜到的紫色以上收藏品试试运气——渡鸦可能还你惊喜（升档）、等价互换、掉价，也可能直接叼走！同一盏灯提交越多收益越高、风险越大，蜡烛烧尽路灯作废。提交即得捣蛋代币' },
  { id: 'official', icon: '🎃', name: '捣蛋鬼商店', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '捣蛋代币兑换：武器外观「阿萨拉恶灵」、挂饰「捣蛋鬼」、军牌「渡鸦」、头像「捣蛋夜」、喷漆「嘎嘎吓人」（点卡片下方展开商店）' },
  { id: 'official', icon: '🦋', name: '花小蝶返场', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00', lootTag: 'huaxiaodie',
    desc: '花小蝶限时返场！所有地图鸟窝概率掉落收藏品「花小蝶」，成功撤离后每只兑换 1 张物流凭证（群星赛季后短期内不再产出）' },
  { id: 'official', icon: '🎁', name: '畅玩加码', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '畅玩十月，战场等你！大战场畅玩代币兑换商店：武器外观「阿萨拉恶灵」、行动补给箱、金币（点卡片下方展开商店）' },
  { id: 'official', icon: '🔪', name: '畅玩月：狂欢加码', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '近距离作战挑战：冲锋枪/霰弹枪/手枪/近战击杀 15 / 40，领畅玩代币（对应官方：近距离作战及指定武器挑战）' },
  { id: 'official', icon: '🎯', name: '畅玩月：狂欢加码Ⅱ', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '远程作战挑战：射手步枪/狙击枪击杀 10 / 30，领畅玩代币（对应官方：远程作战及指定武器挑战）' },
  { id: 'official', icon: '🔁', name: '畅玩月：超载焕新', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '好评玩法超载限时回归，新增地图「摩格旧城区」（大战场选图）：攻防战完成 3 场领畅玩代币' },
  { id: 'official', icon: '🛡️', name: '畅玩月：钢铁洪流再临', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '钢铁洪流再临畅玩月：驾驶载具击杀 10 / 击毁敌方载具 3，领畅玩代币' },
  { id: 'official', icon: '⭐', name: '群星行动：绝地反击', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '全面战场赛季挑战持续上新：按作战风格选择任务线突破，完成上阶段至少 1 个核心任务解锁下阶段；第三阶段核心任务奖励载具涂装「绿沙」（对应官方：全地形车-绿沙）+ 图灵砖，累计完成 4 个任务再领行动补给箱' },
  { id: 'official', icon: '🎃', name: '捣蛋鬼商店·黑潮爆破', start: '2026-10-23T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '黑潮爆破同步开启捣蛋鬼商店（与烽火地带共用同一商店，参加同期活动收集捣蛋代币兑换奖励）' },
  { id: 'official', icon: '💣', name: '黑潮挑战', start: '2026-10-23T00:00:00+08:00', end: '2026-10-29T23:59:59+08:00',
    desc: '参与对局完成爆炸物击杀挑战 5 / 15，领捣蛋代币（对应官方：黑潮爆破对局挑战；本游戏无黑潮爆破模式，等价镜像为全模式爆炸物击杀）' },
  { id: 'official', icon: '🚀', name: '赛季通行证冲刺', start: '2026-10-26T10:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '赛季通行证经验获取速度提升：对局经验提升至 150%，每周总经验上限解除（本游戏通行证无周上限，经验加成窗口内自动生效）' },
  // —— 2026-10-29 公告批次：微光时刻将至 & 赛季冲刺 & 空投夺宝 & 战线未止 & 黑潮挑战Ⅱ（10/30 开启） ——
  { id: 'official', icon: '🕯️', name: '微光时刻将至', start: '2026-10-30T00:00:00+08:00', end: '2026-11-08T23:59:59+08:00',
    desc: '全新赛季「微光」即将来临：累计登录 3 天领取武器外观「哈夫克卫队」（对应官方：ASh-12战斗步枪-哈夫克卫队）+ 物流凭证 ×10（点卡片下方领取每日奖励）' },
  { id: 'official', icon: '⚡', name: '赛季冲刺', start: '2026-10-30T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '排位赛和晋升之路获胜可得双倍积分，通行证每周可获经验不再有总量上限（本游戏等价镜像：窗口内行动档案经验 ×2，自动生效）' },
  { id: 'official', icon: '🪂', name: '空投夺宝', start: '2026-10-30T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '烽火地带全图（黑夜行动除外）每局落下 2 个夺宝空投：开出惊喜物资 + 捣蛋代币，还有概率掉落「炫彩花小蝶」（撤离后每只兑换 3 张物流凭证）（对应官方：零号大坝/长弓溪谷/AZ3/巴克什/航天基地空投掉落）' },
  { id: 'official', icon: '⭐', name: '群星行动：战线未止', start: '2026-10-30T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '全面战场赛季挑战持续上新：按作战风格选择任务线突破，完成上阶段至少 1 个核心任务解锁下阶段；本周核心任务奖励图灵砖，累计完成 4 个任务再领行动补给箱（与绝地反击同规则、独立计数）' },
  { id: 'official', icon: '💣', name: '黑潮挑战Ⅱ', start: '2026-10-30T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '黑潮爆破对局挑战第二弹：爆炸物击杀 8 / 20，领捣蛋代币（官方奖励为糖果代币；本游戏无黑潮爆破模式，等价镜像为全模式爆炸物击杀）' },
  { id: 'official', icon: '🏴', name: '黑潮赛季补给', start: '2026-09-27T09:00:00+08:00', end: '2026-11-25T23:59:59+08:00',
    desc: '黑潮爆破 D0 赛季长线补给：累计对局 3 / 8 / 15 / 25 局，解锁纪念徽章「黑潮 D0」、M4A1 皮肤「散失」、图灵砖与物流凭证 ×10（对应官方：黑潮爆破每日任务累计；本游戏等价镜像为全模式对局累计）' },
  // —— 2026-11-06 公告批次：赛季末冲刺 12 项（11/07 开启） ——
  { id: 'official', icon: '🌹', name: '死神玫瑰捆绑包', start: '2026-11-07T00:00:00+08:00', end: '2026-12-04T23:59:59+08:00', skin: 'sk_rose_death',
    desc: '暗金枯玫瑰涂装捆绑包限时上架：全武器通用外观「死神玫瑰」，可用限时三角券抵扣（对应官方：死神玫瑰捆绑包 11/7-12/4 上架，2400 三角券；本游戏等价 4800 金或 2400 券，涂装页购买）' },
  { id: 'official', icon: '⏫', name: '赛季冲刺·第二弹', start: '2026-11-07T00:00:00+08:00', end: '2026-11-12T23:59:59+08:00',
    desc: '赛季末冲刺再提速：烽火地带与全面战场通行证经验 ×2（对应官方：11/7-11/12 双模式经验翻倍；本游戏已在结算时自动双倍）' },
  { id: 'official', icon: '💌', name: '阿萨拉邀约', start: '2026-11-07T00:00:00+08:00', end: '2026-11-16T23:59:59+08:00',
    desc: '接受阿萨拉的邀约：每日登录领取物流凭证，累计 2 天领取武器外观「亚特兰蒂斯-UZI」（对应官方：阿萨拉邀约 11/7-11/16 登录送 UZI 皮肤；点卡片下方每日领取）' },
  { id: 'official', icon: '🪆', name: '兰小登返场', start: '2026-11-07T00:00:00+08:00', end: '2026-11-12T23:59:59+08:00',
    desc: '兰小登限时返场：野外高级旅行箱/收纳盒概率刷出收藏品「兰小登」，带出后每只兑换物流凭证 ×1（对应官方：兰小登返场 11/7-11/12，野外物资箱掉落兑换凭证）' },
  { id: 'official', icon: '⚡', name: '限时闪购', start: '2026-11-07T00:00:00+08:00', end: '2026-11-12T23:59:59+08:00',
    desc: '限时闪购开启：变卖物批量出售价 +25%（对应官方：限时闪购 11/7-11/12；本游戏等价镜像为出售价提升，结算页「全部出售」自动加成）' },
  { id: 'official', icon: '🔪', name: '游刃有余再临', start: '2026-11-07T00:00:00+08:00', end: '2026-11-12T23:59:59+08:00',
    desc: '白刃作战回归：勾选后大战场开局只配匕首，完成 1/3 场领取物流凭证 ×2/×3（对应官方：游刃有余再临 11/7-11/12 白刃模式；大战场入口勾选「白刃作战」）' },
  { id: 'official', icon: '📡', name: '周挑战：区域策援', start: '2026-11-07T00:00:00+08:00', end: '2026-11-14T23:59:59+08:00',
    desc: '呼叫阵地支援：活动期间大战场按 B 呼叫空袭，呼叫 1/3 次领取物流凭证 ×2 / 图灵砖+动作「鼓掌」+通行证经验（对应官方：周挑战·区域策援 11/7-11/14 呼叫阵地支援）' },
  { id: 'official', icon: '🧧', name: '红运当头', start: '2026-11-07T00:00:00+08:00', end: '2026-11-09T23:59:59+08:00',
    desc: '周末福利：每日登录领取随机仿制钥匙包，完成 1 场烽火对局领取红运补给包（对应官方：红运当头 11/7-11/9 登录送仿制钥匙包+对局送补给；点卡片下方领取）' },
  { id: 'official', icon: '🍚', name: '洲末有米', start: '2026-11-07T00:00:00+08:00', end: '2026-11-09T23:59:59+08:00',
    desc: '洲末补给：每日登录领取制式装备（中级/高级防弹套装）（对应官方：洲末有米登录送制式装备券；点卡片下方领取）' },
  { id: 'official', icon: '🎖️', name: '洲末畅玩', start: '2026-11-07T00:00:00+08:00', end: '2026-11-09T23:59:59+08:00',
    desc: '大战场周末畅玩：每日登录大战场领取通行证经验 +100（对应官方：洲末畅玩大战场登录送经验卡；点卡片下方领取）' },
  { id: 'official', icon: '📈', name: '洲末上分', start: '2026-11-07T00:00:00+08:00', end: '2026-11-09T23:59:59+08:00',
    desc: '周末上分冲刺：完成 2 场大战场领取 3000 金+通行证经验 +200；每日 20:00-22:00 大战场通行证经验 ×2（对应官方：洲末上分对局送倍增卡+周末晚 20-22 双倍）' },
  { id: 'official', icon: '🔫', name: '洲末品枪', start: '2026-11-07T00:00:00+08:00', end: '2026-11-09T23:59:59+08:00',
    desc: '品鉴名枪：用 Mini14 在大战场击杀 5 名敌人，领取 Mini14 整枪 + 5000 金（对应官方：洲末品枪品鉴 M14；本游戏等价镜像为 Mini14，击杀自动计数，点卡片下方领取）' },
  // —— S12 微光赛季（2026-11-05 开启，官宣定档） ——
  { id: 'official', icon: '♟️', name: 'S12 微光赛季', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '纵是棋子，亦燃微光！全新「微光」赛季开启：新突击干员「野火」、绝密行动 AZ3-超临界、巴克什阵营对抗、大战场新图「天际港」、AN94 入列、靶场 2.0、影之刃零联动同步上线（赛季主题：迷雾+撤离加速，已实装）' },
  // —— S12 影之刃零联动（2026-11-05 ~ 12-04） ——
  { id: 'official', icon: '🗡️', name: '影之刃零联动', start: '2026-11-05T00:00:00+08:00', end: '2026-12-04T23:59:59+08:00', skin: 'sk_g3_qixing', lootTag: 'yzbl',
    desc: '登录并完成局内任务即领联动传说武器外观「七星」（对应官方：G3战斗步枪-七星；本游戏无 G3，等价镜像为全武器通用涂装，配色原创）；烽火地带鸟窝概率掉落联动限定收藏品「烈焰狮头」「破空刃币」，联动头像/军牌/喷漆等价入收藏' },
  { id: 'official', icon: '⚔️', name: '黑伤捆绑包限时上架', start: '2026-11-05T00:00:00+08:00', end: '2026-12-02T23:59:59+08:00',
    desc: '联动传说近战「黑伤」限时上架：玄铁刀身半褪之际赤芒流转（对应官方：洲洲小铺黑伤捆绑包 5200 三角券；等价镜像为皮肤商店金币上架战术匕首涂装「黑伤」，🎨 皮肤页选购，配色原创）' },
  { id: 'official', icon: '🐍', name: '白蟒赤练捆绑包', start: '2026-11-13T00:00:00+08:00', end: '2026-12-10T23:59:59+08:00',
    desc: '11月13日起，影之刃零联动传说武器外观捆绑包「白蟒赤练」限时上架至 12/10（对应官方：K437/P90/QJB201 三款武器外观；本游戏无对应枪型，等价镜像为全武器通用涂装「白蟒赤练」，🎨 皮肤商店限时金币上架，配色原创）' },
  // —— S12 玩法批次（2026-11-05 起） ——
  { id: 'official', icon: '⚜️', name: '巴克什阵营对抗', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00', lootTag: 'faction',
    desc: '阿萨拉还是哈夫克？巴克什（烽火地带沙漠图）容器概率产出两大阵营顶级信物「阿萨拉三级挂坠」「哈夫克三级工卡」（对应官方：选边入阵营、信物升级、完成阵营专属局内行动获顶级信物并可永久携带；追猎机制等价镜像为敌对阵营精英巡逻更频繁）' },
  { id: 'official', icon: '☢️', name: '绝密行动 AZ3-超临界', start: '2026-11-05T00:00:00+08:00', end: '2026-12-11T23:59:59+08:00',
    desc: '限时绝密行动：核电站辐射圈扩散，常规撤离点关闭，须拉闸解锁核心撤离（对应官方：AZ3-超临界 辐射圈+拉闸撤离；本游戏等价镜像：航天基地高危禁区模式辐射容器概率提升、撤离读条加快）' },
  { id: 'official', icon: '🔐', name: '潮汐监狱机密难度', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '潮汐监狱新增机密难度：更高战备门槛、更丰厚产出（对应官方：潮汐监狱机密难度；本游戏等价镜像：潮汐监狱禁区模式——红货权重 ×2 的高危变体，开局前勾选「禁区」进入）' },
  { id: 'official', icon: '🌊', name: '天际线行动·天际港', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '全面战场全新地图「天际港」：集装箱码头与龙门吊林立，港区水位随潮汐涨落，涉水机动须算准窗口（对应官方：UE5 规格新图天际港·动态水位；大战场选图体验）' },
  { id: 'official', icon: '🔫', name: 'AN94 入列', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '全新武器 AN94 突击步枪加入战场（5.45×39mm，前两发爆发迅猛）：武器箱/航空箱/交易行已同步上架；无托改装套件、磐石供弹弹仓、双发后托套件三款新配件同步登场（对应官方：PKM无托套件/M250磐石供弹弹仓/SR-25双发后托套件；本游戏无对应枪型，等价镜像为通用配件；官方五款特殊子弹因本游戏弹药为通用等级制，仅作档期记录）' },
  { id: 'official', icon: '🎯', name: '靶场 2.0', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '靶场全新升级：扩展练习空间、可变速移动靶、干员技能试炼、防具效果测试（对应官方：靶场 2.0；本游戏等价镜像：新手教学关试枪场 + 创作者模式 1117 全枪无限金币练手）' },
  { id: 'official', icon: '👑', name: '巅峰赛：纵横王权', start: '2026-12-11T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '巅峰赛「纵横王权」12月11日开战：巅峰对决，胜者为王（对应官方档期；本游戏等价镜像：窗口期大战场胜场计入晋升挑战，奖励同步上架，敬请期待）' },
  { id: 'official', icon: '🧩', name: '图灵砖·微光换新', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00', lootTag: 'turing2',
    desc: '图灵砖 S12 换新登场：全图容器概率刷出「图灵砖·微光」，带出破译开启重组后的典藏挂饰（对应官方：S12 图灵砖换新、洲年贺礼系列停产、典藏挂饰重组；旧版图灵砖自本赛季起停止产出，存货仍可开启）' },
  { id: 'official', icon: '🎫', name: '微光赛季通行证', start: '2026-11-05T00:00:00+08:00', end: '2026-12-02T23:59:59+08:00',
    desc: '微光赛季通行证上架：参与对局提升等级领取赛季奖励（对应官方：微光赛季通行证；本游戏通行证随赛季自动轮换，🎫 通行证页查看「S12 · 微光」赛季奖励）' },
  { id: 'official', icon: '⚡', name: '银翼·雷霆之息', start: '2026-11-07T00:00:00+08:00', end: '2026-11-21T23:59:59+08:00',
    desc: '干员研究外观「银翼-雷霆之息」登场（对应官方 11/7 上新；本游戏无干员外观系统，等价镜像：皮肤商店限时金币上架全武器通用涂装「雷霆之息」，配色原创）' },
  // —— 2026-11-12 公告批次：大红砖活动开启 & 烽火世界杯来临（11/12 不停机更新） ——
  { id: 'official', icon: '🧱', name: '大红砖返场', start: '2026-11-12T00:00:00+08:00', end: '2026-11-26T23:59:59+08:00', lootTag: 'bigredbrick',
    desc: '全图刷新大红砖与破译站：容器概率刷出「大红砖」，带出到仓库破译开启——保底红色物资，还有概率开出往季超稀藏「炫彩麦小蛋」「炫彩克小圈」「炫彩兰小登」！与猩红曼德尔砖独立刷新、互不冲突（对应官方：大红砖活动 11/12-11/26，破译保底出红、绝密局保底六格红；本游戏等价镜像为破译必出红 + 稀藏概率）' },
  { id: 'official', icon: '🏆', name: '烽火世界杯·竞猜助威', start: '2026-11-12T00:00:00+08:00', end: '2026-11-29T23:59:59+08:00',
    desc: '2026 瑞典烽火世界杯 11/27-29 落地斯德哥尔摩 DreamHack，全球 12 支战队决战！赛事中心与竞猜陆续开启：每日登录领物流凭证，pick 你心中的冠军战队锁定助威（对应官方：烽火世界杯赛游活动；冠军 11/29 揭晓后结算，点卡片下方参与）' },
  { id: 'official', icon: '🛒', name: '甄选加码', start: '2026-11-12T00:00:00+08:00', end: '2026-11-26T23:59:59+08:00',
    desc: '甄选补给加码上新（对应官方：11/12 起甄选加码；本游戏等价镜像：窗口期交易行武器/配件货源充足、大红砖活动并行，档期记录）' },
  { id: 'official', icon: '🔥', name: '野火·AN94 全面战场入列', start: '2026-11-12T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '新干员「野火」与新枪「AN94」正式加入全面战场（对应官方 11/12 更新；本游戏干员与武器全模式通用，已于 S12 同步实装，大战场直接可用）' },
  { id: 'official', icon: '💣', name: '黑潮爆破双倍加分', start: '2026-11-12T00:00:00+08:00', end: '2026-11-18T23:59:59+08:00',
    desc: '黑潮爆破限时双倍加分，「行家里手」难度下调（对应官方 11/12 调整；本游戏无黑潮爆破模式，等价镜像：窗口期「黑潮赛季补给」对局计数双倍累计）' },
  { id: 'official', icon: '🎤', name: '洲洲唱作人', start: '2026-11-12T00:00:00+08:00', end: '2027-01-20T23:59:59+08:00',
    desc: '与 QQ 音乐携手的 AI 音乐创作活动启动：给洲搭子写专属 BGM、为喜欢的干员创作出场曲（对应官方：洲洲唱作人 11/12 开启；本游戏等价镜像：窗口期长线活动档期记录，限定游戏惊喜陆续揭晓）' },
  // —— 2026-11-15 补录批次：官方 11/12-11/13 社区动态（非玩法内容，档期记录） ——
  { id: 'official', icon: '🎵', name: '微光叙事曲《微光（Aurora）》', start: '2026-11-12T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: 'S12 微光赛季主题叙事曲《微光（Aurora）》现已上线各大音乐平台（对应官方 11/12 发布；音乐内容，本游戏仅作档期记录）' },
  { id: 'official', icon: '🩹', name: '急救科普公益行动收官', start: '2026-11-12T00:00:00+08:00', end: '2026-11-30T23:59:59+08:00',
    desc: '「守护生命，幸好有你」急救科普公益行动线上活动圆满收官：超 65 万干员注册急救志愿者、超 17 万次 AED 设备打卡，助力 385 座城市急救网络（对应官方 11/12 收官通报；公益活动，本游戏仅作档期记录）' },
  { id: 'official', icon: '🏕️', name: '百校联赛城市巡回', start: '2026-10-24T00:00:00+08:00', end: '2026-11-29T23:59:59+08:00',
    desc: '高校打洲社百校联赛城市赛点巡回开启（10/24-11/29，本周末重庆、杭州赛点）：线下网吧观赛互动，完成高校认证可抢先体验新干员野火（对应官方 11/13 预告；线下社区活动，本游戏仅作档期记录）' },
  // —— 2026-11-16 补录批次：官方 11/12「本周活动」帖（大红砖回归珍藏返场，洲洲军火库甄选加码）遗漏项 ——
  { id: 'official', icon: '🎎', name: '烽火寻宝·佐小娅', start: '2026-11-05T00:00:00+08:00', end: '2026-12-04T23:59:59+08:00', lootTag: 'xbyhunt',
    desc: '烽火寻宝继续：野外高级旅行箱/收纳盒概率刷出收藏品「佐小娅」，全图容器低概率掉落隐藏款「炫彩佐小娅」，打开航空箱还有机会找到「荣耀WIN2」手机藏品（对应官方：搜索手提箱有机会发现佐小娅、全地图容器低概率掉落炫彩佐小娅、航空箱有机会找到荣耀WIN2手机藏品；本游戏等价镜像为对应容器概率掉落）' },
  { id: 'official', icon: '🌊', name: '微光行动·怒海惊涛', start: '2026-11-13T00:00:00+08:00', end: '2026-11-19T23:59:59+08:00',
    desc: '微光行动「怒海惊涛」11/13 开启：完成本周核心任务，领取喷漆「撕下鹰翼」、图灵砖等奖励（对应官方 11/12 本周活动帖；本游戏等价镜像：档期记录，窗口期「图灵砖·微光」掉落持续生效）' },
  { id: 'official', icon: '🏬', name: '洲洲军火库·限时全周开放', start: '2026-11-13T00:00:00+08:00', end: '2026-11-19T23:59:59+08:00',
    desc: '洲洲军火库 11/13 起限时全周开放：累计登录领精锐制式装备券、标准制式装备券，「甄选加码」并行（对应官方 11/12 本周活动帖；本游戏等价镜像：档期记录，窗口期甄选加码活动卡并行生效）' },
  { id: 'official', icon: '🏁', name: '黑潮爆破季末冲分', start: '2026-11-13T00:00:00+08:00', end: '2026-11-26T23:59:59+08:00',
    desc: '黑潮爆破季末冲分开启：青铜至钻石段位分三期、每期可获 2 次竞技爆破双倍加分机会；11/26 0:30 停止竞技爆破匹配，当日 2:00 上赛季结算、段位重置并开启新赛季（对应官方 11/12 本周活动帖；本游戏无黑潮爆破模式，等价镜像：档期记录，双倍加分卡并行生效）' },
  // —— 2026-11-17 同步批次：官方 11/16 公告（瑞典烽火世界杯赛事活动一图详解，端内赛事中心活动当日开启） ——
  { id: 'official', icon: '🎖️', name: '烽火世界杯·赛事中心', start: '2026-11-16T00:00:00+08:00', end: '2026-11-29T23:59:59+08:00', lootTag: 'dfi2026',
    desc: '端内赛事中心活动 11/16 开启：参与赛事任务与助威，领取赛事补给包、精锐制式装备券等奖励；赛事限定传说武器外观、局内应援动作、IBG/TES 战队定制道具陆续解锁（对应官方 11/16 公告：2026 瑞典烽火世界杯 11/27-29 斯德哥尔摩 DreamHack；本游戏等价镜像：窗口期全图容器概率掉落「赛事补给包」（带出到仓库开启）与收藏代币「精锐制式装备券」）' },
  // —— 2026-11-19 公告批次：烽火世界杯来临 & 洲末活动限时加码（11/19 不停机更新，活动 11/20 开启） ——
  { id: 'official', icon: '🌌', name: '极夜烽火捆绑包', start: '2026-11-20T00:00:00+08:00', end: '2026-12-19T23:59:59+08:00',
    desc: '极夜烽火—2026烽火世界杯捆绑包（传说）限时上架：极夜深蓝枪身映极光冷焰，同系列挂饰/头像/军牌/喷漆主题收藏同步登场（对应官方：AWM/AS Val/QCQ171 极夜烽火武器外观+系列外观道具，11/20 0点-12/19 24点商城 2400 三角券；本游戏等价镜像为全武器通用涂装限时金币上架，配色原创）' },
  { id: 'official', icon: '🎁', name: '烽火世界杯·登录助威', start: '2026-11-20T00:00:00+08:00', end: '2026-11-26T23:59:59+08:00',
    desc: '世界杯决赛周登录加码：累计登录领 2026 烽火世界杯补给包 ×3、喷漆「烽火世界杯」（对应官方 11/19 公告：11/20-11/26 累登奖励；本游戏等价镜像：窗口期登录即领喷漆收藏（打开活动中心或开局记登录），「赛事补给包」「精锐制式装备券」全图掉落概率提升）' },
  { id: 'official', icon: '🏬', name: '洲洲军火库·全周累登', start: '2026-11-20T00:00:00+08:00', end: '2026-11-26T23:59:59+08:00',
    desc: '洲洲军火库 11/20 起全周开放：累计登录领精锐制式装备券、标准制式装备券（对应官方 11/19 公告；本游戏等价镜像：档期记录，窗口期「精锐制式装备券」掉落并行生效）' },
  { id: 'official', icon: '🛒', name: '甄选加码·升级', start: '2026-11-20T00:00:00+08:00', end: '2026-11-26T23:59:59+08:00', lootTag: 'zhenxuan',
    desc: '甄选加码全面升级：甄选代币加量、新增额外任务、部分兑换上限提升，并新增「随机武器补给包」——可开出 40 种不同改装风格的枪械（对应官方 11/19 公告：11/20-11/26；本游戏等价镜像：窗口期武器箱概率产出随机武器补给包，带出到仓库开启随机获得整枪）' },
  { id: 'official', icon: '☄️', name: '阵地支援：温压弹', start: '2026-11-20T00:00:00+08:00', end: '2026-11-26T23:59:59+08:00',
    desc: '微光赛季新增阵地支援「温压弹」：游玩全面战场获取活动经验兑换奖励（对应官方 11/19 公告：11/20-11/26；本游戏等价镜像：窗口期大战场按 B 呼叫火力支援——温压弹映射为空袭支援，与空地突袭/区域策援同规则同冷却）' },
  { id: 'official', icon: '❄️', name: '微光行动：诀别天际', start: '2026-11-20T00:00:00+08:00', end: '2027-01-20T23:59:59+08:00',
    desc: '微光行动新阶段「诀别天际」11/20 开启：阶段挑战长线开启，本周核心任务奖头像「冰雪伦」与图灵砖，完成任务得行动补给箱（对应官方 11/19 公告：2026/11/20-2027/1/20；本游戏等价镜像：档期记录，「图灵砖·微光」全图掉落持续生效，与「怒海惊涛」无缝衔接）' },
  // —— 2026-11-25 公告批次：合金装备联动＆黑潮爆破新赛季开启（11/26-27 不停机更新，活动 11/27 开启） ——
  { id: 'official', icon: '📦', name: '潜龙谍影·纸箱潜行', start: '2026-11-27T00:00:00+08:00', end: '2026-12-17T23:59:59+08:00', lootTag: 'mgsbox',
    desc: '合金装备Δ食蛇者联动：登录即领专属动作「纸箱潜行」（开局自动发放），全图容器概率刷出「潜龙谍影纸箱」——带出到仓库开启，保底紫色物资、30% 概率开出联动限定手办（「裸蛇手办」「夏娃手办」随机其一）（对应官方：烽火地带/全面战场/黑潮爆破三模式联动任务 11/27-12/17，局内搜索 MGSΔ纸箱容器有几率获得稀有物资含限定手办「手办:裸蛇」「手办:夏娃」，完成搜索任务领武装凭证）' },
  { id: 'official', icon: '🐍', name: '联动传说赠礼', start: '2026-11-27T00:00:00+08:00', end: '2026-12-27T23:59:59+08:00', skin: 'sk_mgs_qianlong',
    desc: '联动豪礼：完成局内任务推进里程碑，免费领取联动传说武器外观「潜龙谍影」（对应官方：11/27-12/27 三模式任务免费领 MGSΔ-SR-3M 传说枪械外观；本游戏无 SR-3M，等价镜像为窗口期首次开局发放全武器通用涂装，配色原创）' },
  { id: 'official', icon: '🕵️', name: '无名·裸蛇限定登场', start: '2026-11-27T00:00:00+08:00', end: '2026-12-31T23:59:59+08:00',
    desc: '联动传说干员外观「无名-裸蛇」限时登场（对应官方：11/27-12/31 裸蛇奖池+福运商店，奖池含 MGSΔ-S12K 霰弹枪外观/名片/头像/军牌/喷漆/语音，裸蛇币可换本赛季图灵砖、活动结束清零；本游戏等价镜像：皮肤商店限时金币上架通用涂装「裸蛇潜行」36,000 金，🎨 皮肤页选购，配色原创）' },
  { id: 'official', icon: '📺', name: '观赛打卡·领应援动作', start: '2026-11-27T00:00:00+08:00', end: '2026-11-29T23:59:59+08:00',
    desc: '烽火世界杯观赛打卡：11/27-29 正赛期间在官方直播间每日观赛 60 分钟、连续打卡 3 天，领取烽火世界杯限定动作「应援」（对应官方 11/27 观赛打卡活动；本游戏等价镜像：档期记录，与 DFI 庆典并行生效）' },
  { id: 'official', icon: '🏆', name: '烽火世界杯·DFI 庆典', start: '2026-11-29T00:00:00+08:00', end: '2026-12-11T23:59:59+08:00', lootTag: 'dfi2026',
    desc: '世界杯赛后庆典：累计登录领 2026 烽火世界杯补给包、赛事头像/军牌、纪念枪皮（对应官方：DFI Celebration 11/29-12/11 登录奖励含 DFI-AKM；本游戏等价镜像：窗口期「赛事补给包」「精锐制式装备券」全图掉落延续生效，档期记录）' },
  { id: 'official', icon: '🚩', name: '阵营旗舰任务', start: '2026-11-27T00:00:00+08:00', end: '2026-12-10T23:59:59+08:00',
    desc: '加入阵营为阿萨拉收复新巴别塔、为哈夫克转运物资：巴克什成功撤离完成阵营旗舰任务，领武装凭证与限定军牌「收复失地」（对应官方 11/27-12/10；本游戏等价镜像：巴克什阵营对抗窗口期两大信物持续产出，档期记录）' },
  { id: 'official', icon: '🍹', name: '特调饮品再临', start: '2026-11-27T00:00:00+08:00', end: '2026-12-10T23:59:59+08:00', lootTag: 'drinkMat',
    desc: '特调饮品限时回归：容器掉落调酒材料，解锁新配方调制增益饮品并可与队友分享（对应官方：特调饮品 11/27-12/10 返场，黑五特调原料特卖 11/27-12/3；本游戏调酒系统直接承接，配方/效果原创）' },
  { id: 'official', icon: '💣', name: '黑潮爆破·新赛季开启', start: '2026-11-27T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '黑潮爆破新赛季开启：D0 赛季 11/26 结算后新赛季启程，暗潮补给/伤害结算周任务焕新（对应官方 11/25 公告标题项；本游戏无黑潮爆破模式，等价镜像为档期记录；平衡调整同步记录：定点火神炮生命值 1000→700、温压弹燃烧范围 30m→40m 且每跳伤害 5→6）' },
  { id: 'official', icon: '🎯', name: '精选试炼·本周', start: '2026-11-24T00:00:00+08:00', end: '2026-11-30T23:59:59+08:00',
    desc: '指定武器试炼：使用指定枪械完成击杀任务，领武器经验币与武装凭证（对应官方：精选试炼 KC17/ASh-12，11/24-11/30；本游戏无对应枪型，等价镜像为档期记录）' },
  { id: 'official', icon: '⚡', name: '周末双倍功勋', start: '2026-11-28T00:00:00+08:00', end: '2026-11-29T23:59:59+08:00',
    desc: '周末前三场大战场排位双倍功勋（对应官方 11/28-11/29 Weekend Merit Boost；本游戏等价镜像：档期记录，与洲末上分同规则）' },
  { id: 'official', icon: '🏬', name: '洲洲军火库·周常', start: '2026-11-24T00:00:00+08:00', end: '2026-11-30T23:59:59+08:00',
    desc: '烽火/大战场周常军火库：累计登录领制式装备券与周常自选包（对应官方 11/24-11/30 双模式 Weekly Arsenal；本游戏等价镜像：档期记录）' },
  // —— 2026-11-28 补录批次：官方 11/27 社区动态（线下派对预告，非玩法内容，档期记录） ——
  { id: 'official', icon: '🎉', name: '洲同学派对·深圳', start: '2026-12-05T00:00:00+08:00', end: '2026-12-06T23:59:59+08:00',
    desc: '洲同学派对 12/5-12/6 落地深圳前海石公园·洲洲Live大舞台（每日 10:30-20:00，19:30 停止入场）：12/5 特别嘉宾刘晓艳化身德穆兰线下 COS 首秀、现场英语知识问答，另有百校联赛巅峰对决、干员 Coser 大巡游、海滨音乐派对与趣味摊位周边（对应官方 11/27 预告；线下社区活动，本游戏仅作档期记录）' },
  // —— 2026-11-29 同步批次：官方 11/28 赛事动态（烽火世界杯首轮赛果+次轮对阵）与 11/29 总决赛日（电竞资讯，档期记录） ——
  { id: 'official', icon: '🏅', name: '烽火世界杯·首轮赛果', start: '2026-11-28T00:00:00+08:00', end: '2026-11-29T23:59:59+08:00',
    desc: '积分赛第一轮战罢：SSG 夺得 A 组积分第一（R2 率先破译曼德尔砖，R6 赛点局拿 4 击败分并破译红砖提前终结，Kilzal 获评 A 组最佳选手）；RSG 凭稳定发挥拿下 B 组第一（R3/R6 两度破译曼德尔砖）（对应官方 11/28 赛果回顾帖；电竞资讯，本游戏仅作档期记录）' },
  { id: 'official', icon: '⚔️', name: '烽火世界杯·次轮交叉赛', start: '2026-11-28T17:00:00+08:00', end: '2026-11-29T02:00:00+08:00',
    desc: '积分赛第二轮 11/28 开战：按首轮排名交叉分组、单轮积分 ×1.5——A 组 17:00（SSG/FNC/TES/ALL/GODL/NS）、B 组 21:00（RSG/RX/MKK/IBG/FL/ONIC）；两轮总积分前 5 直入总决赛，第 6-11 名于 11/29 凌晨 6 进 1 突围赛决出最后一席（对应官方 11/28 预告；电竞资讯，档期记录）' },
  { id: 'official', icon: '🔮', name: '烽火世界杯·冠军竞猜二轮', start: '2026-11-29T00:00:00+08:00', end: '2026-11-29T23:59:59+08:00',
    desc: '赛事第二轮竞猜 11/29 开启：预测本届冠军战队与 FMVP 人选（对应官方 11/29 开启；本游戏等价镜像：档期记录，今晚冠军揭晓后将为「竞猜助威」猜中玩家结算发奖）' },
  { id: 'official', icon: '👑', name: '烽火世界杯·总决赛', start: '2026-11-29T19:00:00+08:00', end: '2026-11-29T23:59:59+08:00',
    desc: '总决赛 11/29 19:00（北京时间）在斯德哥尔摩 DreamHack 打响：六强决战，2026 年度全球总冠军今晚诞生（对应官方赛程；电竞资讯，本游戏仅作档期记录，DFI 庆典掉落窗口并行生效）' },
  // —— 已结束活动存档（官方档期 10/10-10/15，本游戏无独立弹药品类，仅记录） ——
  { id: 'official', icon: '💥', name: '赛季限定弹药', start: '2026-10-10T00:00:00+08:00', end: '2026-10-15T23:59:59+08:00',
    desc: '官方限时上架 7.62×51 LS / 5.7×28 HT 赛季弹药（已于 10/15 结束；本游戏弹药为通用等级制，故仅作档期记录）' },
]

// —— 官方「极星守望」绩效镜像：窗口期内在航天基地（对应官方行动地图）成功撤离累计绩效，达标解锁 M700 传说皮肤「静点」 ——
const JIXING_KEY = 'mojin_jixing_v1'
export const JIXING_EVENT_NAME = '极星守望'
export const JIXING_MAP_ID = 'tower'       // 航天基地
export const JIXING_GOAL = 5               // 绩效等级等价映射：累计 5 次航天基地成功撤离
export const JIXING_SKIN = 'sk_m700_jingdian'

export function jixingActive(now = Date.now()): boolean {
  return officialEventActive(JIXING_EVENT_NAME, now)
}

export function jixingProgress(): number {
  try { return Math.max(0, Number(localStorage.getItem(JIXING_KEY)) || 0) } catch { return 0 }
}

/** 撤离成功时调用：窗口期内且本局为航天基地则绩效 +1；达标自动发放 M700 传说皮肤「静点」。非窗口/非航天基地返回 null */
export function trackJixingExtract(mapId: string, now = Date.now()): { count: number; unlocked: boolean } | null {
  if (mapId !== JIXING_MAP_ID || !jixingActive(now)) return null
  const count = jixingProgress() + 1
  try { localStorage.setItem(JIXING_KEY, String(count)) } catch { /* 忽略 */ }
  let unlocked = false
  if (count >= JIXING_GOAL) unlocked = grantSkin(loadSkins(), JIXING_SKIN)
  return { count, unlocked }
}

/** 官方「登录领皮肤」类活动：窗口期内首次开局发放对应皮肤（已拥有则跳过），返回新获得的皮肤 id 与来源活动名 */
export function claimOfficialSkinRewards(now = Date.now()): { skinId: string; from: string; vehicleSkin?: string }[] {
  const act = OFFICIAL_EVENTS.filter(e => (e.skin || e.vehicleSkin) && now >= Date.parse(e.start) && now <= Date.parse(e.end))
  if (!act.length) return []
  const save = loadSkins()
  const out: { skinId: string; from: string; vehicleSkin?: string }[] = []
  for (const e of act) {
    let got = false
    if (e.skin && grantSkin(save, e.skin)) got = true
    let vs: string | undefined
    if (e.vehicleSkin && grantVehicleSkin(e.vehicleSkin)) { got = true; vs = e.vehicleSkin }
    if (got) out.push({ skinId: e.skin ?? '', from: e.name, vehicleSkin: vs })
  }
  return out
}

/** 当前处于窗口期的全部官方道具掉落标签（引擎注入用：窗口内全程生效，不随轮换） */
export function activeOfficialLoot(now = Date.now()): Set<string> {
  const s = new Set<string>()
  for (const e of OFFICIAL_EVENTS) {
    if (e.lootTag && now >= Date.parse(e.start) && now <= Date.parse(e.end)) s.add(e.lootTag)
  }
  return s
}

/** 指定名称的官方活动当前是否处于窗口期 */
export function officialEventActive(name: string, now = Date.now()): boolean {
  return OFFICIAL_EVENTS.some(e => e.name === name && now >= Date.parse(e.start) && now <= Date.parse(e.end))
}

export type OfficialEventStatus = 'active' | 'upcoming' | 'ended'
export interface OfficialEventInfo extends OfficialEvent {
  status: OfficialEventStatus
  startAt: number
  endAt: number
}

/** 全部官方活动镜像及当前状态（活动中心页面用）：进行中 → 即将开启 → 已结束 */
export function officialEventsList(now = Date.now()): OfficialEventInfo[] {
  const rank: Record<OfficialEventStatus, number> = { active: 0, upcoming: 1, ended: 2 }
  return OFFICIAL_EVENTS.map(e => {
    const startAt = Date.parse(e.start)
    const endAt = Date.parse(e.end)
    const status: OfficialEventStatus = now < startAt ? 'upcoming' : now > endAt ? 'ended' : 'active'
    return { ...e, status, startAt, endAt }
  }).sort((a, b) => rank[a.status] - rank[b.status] || a.startAt - b.startAt)
}

export const EVENT_WINDOW_MS = 2 * 60 * 60 * 1000 // 2 小时一轮

function mulberry(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 当前活动 + 结束时间戳。空档窗口自动生成一个活动填补，永远不断档 */
export function currentEvent(now = Date.now()): { event: GameEvent | null; endsAt: number; nextAt: number } {
  const win = Math.floor(now / EVENT_WINDOW_MS)
  const endsAt = (win + 1) * EVENT_WINDOW_MS
  // 官方活动镜像优先：当前处于官方活动窗口时，当期官方活动按 2 小时轮换上阵
  const act = OFFICIAL_EVENTS.filter(e => now >= Date.parse(e.start) && now <= Date.parse(e.end))
  if (act.length) {
    const pick = act[win % act.length]
    return { event: { id: pick.id, icon: pick.icon, name: pick.name, desc: pick.desc, official: true }, endsAt, nextAt: endsAt }
  }
  // 约 70% 的窗口排手工活动，其余为「空档」→ 自动生成填补
  const handcrafted = mulberry(win * 7919)() < 0.7
  if (handcrafted) {
    const pick = Math.floor(mulberry(win * 104729 + 7)() * EVENTS.length)
    return { event: EVENTS[pick], endsAt, nextAt: endsAt }
  }
  // 自动生成：随机效果 × 随机名字 × 随机强度
  const g = mulberry(win * 524287 + 13)
  const tpl = EVENTS[Math.floor(g() * EVENTS.length)]
  const names = GEN_NAMES[tpl.id]
  const name = names[Math.floor(g() * names.length)]
  const power = [0.8, 1.15, 1.5][Math.floor(g() * 3)]
  return {
    event: {
      ...tpl,
      name,
      power,
      desc: `${tpl.desc}（${POWER_LABEL[power]}强化档）`,
    },
    endsAt, nextAt: endsAt,
  }
}

export function fmtCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  return h > 0 ? `${h}时${m}分${ss}秒` : `${m}分${String(ss).padStart(2, '0')}秒`
}

// ============ 赛季主题（与三角洲行动官方赛季同步）============
// 官方赛季每季约 2-3 个月，本表人工维护：官方新赛季上线后同步追加一行即可，引擎零改动。
// 赛季主题效果（mods）按官方赛季内容做等价映射（如 S4 黑夜之子=全季夜战、S10 裂变=辐射感染）；
// 超出已知赛季档期时由组合生成器兜底，直到下次同步。赛季名引用官方名称（事实信息），效果说明为原创。

export interface SeasonThemeMods {
  night?: boolean          // 强制夜战
  luck?: number            // 全局容器加成（fillContainer luck 加值）
  infect?: number          // 容器被感染概率（开箱需净化，计入赛季任务）
  fogMul?: number          // 雾浓度倍率
  raidTimeMul?: number     // 对局时长倍率
  speedMul?: number        // 玩家移速倍率
  extractMul?: number      // 撤离读条速率倍率
  enemyTierPlus?: number   // 敌人阶级整体提升
  enemyCountMul?: number   // 敌人数量倍率
  explosiveMul?: number    // 玩家手雷/炸药伤害倍率（用爆炸物击杀计入赛季任务）
  extraEvents?: RaidEventId[] // 额外触发的局内事件（如连续空投雨）
  supplyRainCount?: number // 空投雨每次空投数量（默认 3）
}

export interface SeasonThemeQuest {
  name: string
  desc: string
  target: number
  /** 计入进度的触发标签：infected 开感染箱 / convoy 截停押运 / power 合闸送电 /
   *  airdrop 开空投 / eliteDrop 精英掉落实力箱 / gas 毒雾里杀怪 / explosive 爆炸物击杀 / * 开任意战利品容器 */
  tag: 'infected' | 'convoy' | 'power' | 'airdrop' | 'eliteDrop' | 'gas' | 'explosive' | '*'
  /** 进度统计口径：默认 themeActions（按 tag 计数）；extracts = 成功撤离次数 */
  stat?: 'themeActions' | 'extracts'
}

export interface SeasonTheme {
  id: string
  icon: string
  name: string
  desc: string
  mods: SeasonThemeMods
  quest: SeasonThemeQuest
}

export type RaidEventId = 'supplyRain' | 'elitePatrol' | 'gasLeak' | 'convoy'

interface OfficialSeason {
  num: number            // 官方赛季序号
  icon: string
  name: string           // 官方赛季名
  desc: string           // 本游戏内的主题效果说明
  start: string          // 赛季窗口（北京时间，ISO 格式）
  end: string
  mods: SeasonThemeMods
  quest: SeasonThemeQuest
}

// —— 三角洲行动官方赛季编年史（国服） ——
const OFFICIAL_SEASONS: OfficialSeason[] = [
  { num: 1, icon: '🌱', name: '起源', start: '2024-09-26T00:00:00+08:00', end: '2024-11-20T23:59:59+08:00',
    desc: '梦开始的地方：原汁原味的摸金战场，无额外修正',
    mods: {}, quest: { name: '初入烽火', desc: '成功撤离 1 次', target: 1, tag: '*', stat: 'extracts' } },
  { num: 2, icon: '⚛️', name: '聚变', start: '2024-11-21T00:00:00+08:00', end: '2025-01-14T23:59:59+08:00',
    desc: '聚变之力：爆炸物伤害提升 20%',
    mods: { explosiveMul: 1.2 }, quest: { name: '聚变打击', desc: '用爆炸物击杀 3 个敌人', target: 3, tag: 'explosive' } },
  { num: 3, icon: '🎆', name: '焰火', start: '2025-01-15T00:00:00+08:00', end: '2025-04-16T23:59:59+08:00',
    desc: '焰火漫天：爆炸物伤害提升 30%，空投雨更频繁',
    mods: { explosiveMul: 1.3, extraEvents: ['supplyRain'] }, quest: { name: '焰火齐射', desc: '用爆炸物击杀 3 个敌人', target: 3, tag: 'explosive' } },
  { num: 4, icon: '🌑', name: '黑夜之子', start: '2025-04-17T00:00:00+08:00', end: '2025-07-03T23:59:59+08:00',
    desc: '永夜降临：全赛季固定夜战，配电室可恢复局部照明',
    mods: { night: true }, quest: { name: '暗夜猎手', desc: '于黑夜中成功撤离 1 次', target: 1, tag: '*', stat: 'extracts' } },
  { num: 5, icon: '🔨', name: '破壁', start: '2025-07-04T00:00:00+08:00', end: '2025-09-16T23:59:59+08:00',
    desc: '破壁突入：敌人数量提升 20%，撤离读条加快 10%',
    mods: { enemyCountMul: 1.2, extractMul: 1.1 }, quest: { name: '破壁而出', desc: '成功撤离 1 次', target: 1, tag: '*', stat: 'extracts' } },
  { num: 6, icon: '🔥', name: '烈火冲天', start: '2025-09-17T00:00:00+08:00', end: '2025-11-13T23:59:59+08:00',
    desc: '烈火燎原：爆炸物伤害提升 30%，毒气泄漏频发',
    mods: { explosiveMul: 1.3, extraEvents: ['gasLeak'] }, quest: { name: '纵火犯', desc: '用爆炸物击杀 3 个敌人', target: 3, tag: 'explosive' } },
  { num: 7, icon: '🛡️', name: '阿萨拉', start: '2025-11-14T00:00:00+08:00', end: '2026-01-28T23:59:59+08:00',
    desc: '阿萨拉卫队压境：敌人阶级 +1、数量提升 15%',
    mods: { enemyTierPlus: 1, enemyCountMul: 1.15 }, quest: { name: '卫队猎手', desc: '拾取 2 个精英掉落实力箱', target: 2, tag: 'eliteDrop' } },
  { num: 8, icon: '🦋', name: '蝶变时刻', start: '2026-01-29T00:00:00+08:00', end: '2026-04-15T23:59:59+08:00',
    desc: '破茧蝶变：全员移速提升 8%，撤离读条加快 20%',
    mods: { speedMul: 1.08, extractMul: 1.2 }, quest: { name: '蝶变新生', desc: '成功撤离 1 次', target: 1, tag: '*', stat: 'extracts' } },
  { num: 9, icon: '📡', name: '回声', start: '2026-04-16T00:00:00+08:00', end: '2026-06-25T23:59:59+08:00',
    desc: '声波迷雾：雾浓度提升 50%，精英巡逻队频繁入场',
    mods: { fogMul: 1.5, extraEvents: ['elitePatrol'] }, quest: { name: '回声定位', desc: '在迷雾中开启 4 个战利品容器', target: 4, tag: '*' } },
  { num: 10, icon: '☢️', name: '裂变', start: '2026-06-26T00:00:00+08:00', end: '2026-09-03T23:59:59+08:00',
    desc: '核子裂变：25% 容器被辐射污染（开箱需净化），毒气泄漏频发，爆率提升 20%',
    mods: { infect: 0.25, extraEvents: ['gasLeak', 'gasLeak'], luck: 0.2 }, quest: { name: '辐射净化', desc: '净化并开启 3 个被污染的容器', target: 3, tag: 'infected' } },
  { num: 11, icon: '🌟', name: '群星', start: '2026-09-04T00:00:00+08:00', end: '2026-11-04T23:59:59+08:00',
    desc: '二周年群星：空投雨连绵（每次 4 个），爆率提升 30%',
    mods: { extraEvents: ['supplyRain', 'supplyRain'], supplyRainCount: 4, luck: 0.3 }, quest: { name: '群星馈赠', desc: '开启 3 个空投补给箱', target: 3, tag: 'airdrop' } },
  { num: 12, icon: '♟️', name: '微光', start: '2026-11-05T00:00:00+08:00', end: '2027-01-22T23:59:59+08:00',
    desc: '纵是棋子，亦燃微光：迷雾笼罩战场，微光指引生路（雾浓度提升 40%，撤离读条加快 15%）',
    mods: { fogMul: 1.4, extractMul: 1.15 }, quest: { name: '择光而行', desc: '成功撤离 1 次', target: 1, tag: '*', stat: 'extracts' } },
]

// —— 组合生成器：已知赛季档期之外的兜底（官方新赛季上线后同步上表即被取代） ——
const COMBO_FOCUS: { id: string; icon: string; name: string; desc: string; mods: SeasonThemeMods; quest: SeasonThemeQuest }[] = [
  { id: 'airdrop', icon: '🪂', name: '空投季', desc: '空投雨连绵不断，全图补给箱密度翻倍', mods: { extraEvents: ['supplyRain', 'supplyRain'], supplyRainCount: 5 },
    quest: { name: '捡到手软', desc: '开启 3 个空投补给箱', target: 3, tag: 'airdrop' } },
  { id: 'ace', icon: '🎖️', name: '王牌猎手', desc: '精英巡逻队倾巢而出，猎杀与反猎杀', mods: { extraEvents: ['elitePatrol', 'elitePatrol'] },
    quest: { name: '以强者为饵', desc: '拾取 2 个精英掉落实力箱', target: 2, tag: 'eliteDrop' } },
  { id: 'demolition', icon: '🧨', name: '爆破月', desc: '爆炸物伤害提升 40%，艺术就是爆炸', mods: { explosiveMul: 1.4 },
    quest: { name: '艺术就是爆炸', desc: '用爆炸物击杀 3 个敌人', target: 3, tag: 'explosive' } },
  { id: 'gold', icon: '💰', name: '淘金热', desc: '变卖物价值飙升，但人人都想分一杯羹', mods: { luck: 0.5, enemyCountMul: 1.25 },
    quest: { name: '满载而归', desc: '单局累计开启 5 个战利品容器', target: 5, tag: '*' } },
  { id: 'iron', icon: '🪖', name: '钢铁洪流', desc: '敌人数量与阶级全面提升，硬碰硬', mods: { enemyCountMul: 1.35, enemyTierPlus: 1, luck: 0.2 },
    quest: { name: '硬碰硬', desc: '成功撤离 1 次', target: 1, tag: '*', stat: 'extracts' } },
  { id: 'gas', icon: '☣️', name: '毒雾蔓延', desc: '毒雾泄漏频发，防毒面具就是第二条命', mods: { extraEvents: ['gasLeak', 'gasLeak'], luck: 0.2 },
    quest: { name: '毒区清道夫', desc: '在毒雾区域内击杀 4 个敌人', target: 4, tag: 'gas' } },
]
const COMBO_ENV: { id: string; icon: string; name: string; mods: SeasonThemeMods }[] = [
  { id: 'night', icon: '🌙', name: '永夜', mods: { night: true } },
  { id: 'fog', icon: '🌫️', name: '迷雾', mods: { fogMul: 1.8 } },
  { id: 'blitz', icon: '⚡', name: '疾风', mods: { raidTimeMul: 0.85, speedMul: 1.08 } },
  { id: 'rich', icon: '💰', name: '富矿', mods: { luck: 0.3 } },
  { id: 'war', icon: '🪖', name: '战区', mods: { enemyCountMul: 1.25 } },
]

function comboTheme(n: number): SeasonTheme {
  const cycle = Math.floor(n / (COMBO_FOCUS.length * COMBO_ENV.length))
  const jj = n % (COMBO_FOCUS.length * COMBO_ENV.length)
  const A = COMBO_FOCUS[jj % COMBO_FOCUS.length]
  const B = COMBO_ENV[Math.floor(jj / COMBO_FOCUS.length) % COMBO_ENV.length]
  const suf = cycle > 0 ? `S${cycle + 1}` : ''
  const mods: SeasonThemeMods = { ...A.mods, ...B.mods,
    extraEvents: [...(A.mods.extraEvents ?? []), ...(B.mods.extraEvents ?? [])] }
  // 焦点与环境都提供同一数值词条时取较强者，避免环境把焦点的效果压掉
  for (const k of ['luck', 'enemyCountMul', 'speedMul', 'extractMul', 'explosiveMul', 'supplyRainCount'] as const) {
    if (A.mods[k] != null && B.mods[k] != null) mods[k] = Math.max(A.mods[k]!, B.mods[k]!)
  }
  if (!mods.extraEvents || mods.extraEvents.length === 0) delete mods.extraEvents
  return { id: `${A.id}-x-${B.id}${suf}`, icon: `${A.icon}${B.icon}`,
    name: `${A.name}·${B.name}${suf}`, desc: `${A.desc}；叠加环境：${B.name}`,
    mods, quest: { ...A.quest, name: `${A.quest.name}${suf}` } }
}

/** 当前所处的官方赛季（无匹配 = 超出已知档期） */
export function currentOfficialSeason(d = new Date()): OfficialSeason | null {
  const now = d.getTime()
  for (const s of OFFICIAL_SEASONS) {
    if (now >= Date.parse(s.start) && now <= Date.parse(s.end)) return s
  }
  return null
}

/** 当前赛季主题：优先与官方赛季同步；超出已知档期用组合生成器兜底（逐月不重复） */
export function currentSeasonTheme(d = new Date()): SeasonTheme {
  const s = currentOfficialSeason(d)
  if (s) return { id: `s${s.num}`, icon: s.icon, name: `S${s.num} · ${s.name}`, desc: s.desc, mods: s.mods, quest: s.quest }
  // 兜底：S1 之前的日期按 S1 计；之后的按月份组合生成
  const first = OFFICIAL_SEASONS[0]
  if (d.getTime() < Date.parse(first.start)) {
    return { id: 's1', icon: first.icon, name: `S1 · ${first.name}`, desc: first.desc, mods: first.mods, quest: first.quest }
  }
  const last = OFFICIAL_SEASONS[OFFICIAL_SEASONS.length - 1]
  const months = Math.max(0, (d.getFullYear() * 12 + d.getMonth())
    - (Number(last.end.slice(0, 4)) * 12 + Number(last.end.slice(5, 7)) - 1))
  return comboTheme(months)
}
