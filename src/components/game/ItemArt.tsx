import type { ReactNode } from 'react'
import { ITEMS } from '@/game/data'
import type { ItemDef, Rarity } from '@/game/types'

/**
 * 变卖物矢量图标库 —— 原创绘制，写实藏品风格。
 * 每个图标 64×64 视窗：材质渐变着色 + 镜面高光 + 落地软阴影，营造体积感与金属/玻璃/宝石质感。
 * 未收录的 defId（武器/护甲/医疗等）回退到 data.ts 里的 emoji。
 *
 * 【永久规则 · 2026-10-30 用户订立】所有新增变卖物/活动道具（收藏品、代币箱、活动容器道具等）
 * 必须在本文件收录原创手绘矢量图标，禁止上线 emoji 兜底质感。
 * 每件新物品 = data.ts 条目 + 本文件 ART 条目，缺一不可。
 */

/** 共享材质渐变：金 / 银 / 钢 / 青铜 / 木 / 皮 / 纸 / 玻璃 / 宝石 / 特种 */
const D = (
  <defs>
    <linearGradient id="iaGoldV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#f8dc7e" /><stop offset="0.5" stopColor="#d9a832" /><stop offset="1" stopColor="#9a6d12" />
    </linearGradient>
    <radialGradient id="iaGoldR" cx="0.38" cy="0.3" r="0.8">
      <stop offset="0" stopColor="#fff6cf" /><stop offset="0.55" stopColor="#ecc255" /><stop offset="1" stopColor="#a3741a" />
    </radialGradient>
    <linearGradient id="iaSilver" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#f7fafc" /><stop offset="0.45" stopColor="#ccd3da" /><stop offset="0.8" stopColor="#98a2ad" /><stop offset="1" stopColor="#6e7883" />
    </linearGradient>
    <linearGradient id="iaSteel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8d97a2" /><stop offset="0.5" stopColor="#5f6873" /><stop offset="1" stopColor="#3c434c" />
    </linearGradient>
    <linearGradient id="iaIron" x1="0" y1="0" x2="0.25" y2="1">
      <stop offset="0" stopColor="#525a64" /><stop offset="0.55" stopColor="#333940" /><stop offset="1" stopColor="#20242a" />
    </linearGradient>
    <linearGradient id="iaBronze" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#e5b787" /><stop offset="0.5" stopColor="#b37a44" /><stop offset="1" stopColor="#7c4f26" />
    </linearGradient>
    <linearGradient id="iaWood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#9a6b40" /><stop offset="0.5" stopColor="#7a4f2c" /><stop offset="1" stopColor="#57371d" />
    </linearGradient>
    <linearGradient id="iaLeather" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#6b4a34" /><stop offset="1" stopColor="#402a1c" />
    </linearGradient>
    <linearGradient id="iaPaper" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stopColor="#f5ecd6" /><stop offset="1" stopColor="#d8c9a4" />
    </linearGradient>
    <radialGradient id="iaLens" cx="0.35" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#d8f2fb" /><stop offset="0.5" stopColor="#5d9fc0" /><stop offset="1" stopColor="#1d4a66" />
    </radialGradient>
    <radialGradient id="iaGemR" cx="0.35" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#ffb3b8" /><stop offset="0.45" stopColor="#d5243c" /><stop offset="1" stopColor="#6e0f1d" />
    </radialGradient>
    <radialGradient id="iaGemB" cx="0.35" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#c2e8ff" /><stop offset="0.45" stopColor="#2b83c6" /><stop offset="1" stopColor="#0f3d68" />
    </radialGradient>
    <radialGradient id="iaGemG" cx="0.35" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#c8f2cd" /><stop offset="0.45" stopColor="#2e9e5b" /><stop offset="1" stopColor="#12512c" />
    </radialGradient>
    <radialGradient id="iaGemC" cx="0.4" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#bfeaf4" /><stop offset="1" stopColor="#6db4cf" />
    </radialGradient>
    <radialGradient id="iaPearl" cx="0.35" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#e2e8ee" /><stop offset="1" stopColor="#a9b8c6" />
    </radialGradient>
    <radialGradient id="iaJade" cx="0.4" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#a9e8c4" /><stop offset="0.5" stopColor="#3f9e6b" /><stop offset="1" stopColor="#1d5e3c" />
    </radialGradient>
    <radialGradient id="iaAmber" cx="0.4" cy="0.32" r="0.85">
      <stop offset="0" stopColor="#ffd98f" /><stop offset="0.55" stopColor="#e09a2e" /><stop offset="1" stopColor="#9c5f10" />
    </radialGradient>
    <radialGradient id="iaBflyC" cx="0.4" cy="0.3" r="0.9">
      <stop offset="0" stopColor="#e8fbff" /><stop offset="0.45" stopColor="#56c8e8" /><stop offset="1" stopColor="#1a6a9a" />
    </radialGradient>
    <linearGradient id="iaBflyD" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ff6a6a" /><stop offset="0.25" stopColor="#ffb84d" /><stop offset="0.5" stopColor="#7ddb62" /><stop offset="0.75" stopColor="#4db8ff" /><stop offset="1" stopColor="#b06ae8" />
    </linearGradient>
    <linearGradient id="iaTerra" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#e8935c" /><stop offset="0.5" stopColor="#c05e32" /><stop offset="1" stopColor="#7e3a1c" />
    </linearGradient>
    <linearGradient id="iaStraw" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#f2dd9a" /><stop offset="0.55" stopColor="#d9b45e" /><stop offset="1" stopColor="#a87f2e" />
    </linearGradient>
    <radialGradient id="iaGlowO" cx="0.5" cy="0.5" r="0.6">
      <stop offset="0" stopColor="#ffd27a" /><stop offset="0.55" stopColor="#f28c1e" /><stop offset="1" stopColor="#8a3c08" />
    </radialGradient>
    <linearGradient id="iaWine" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stopColor="#7c2a2a" /><stop offset="0.5" stopColor="#521616" /><stop offset="1" stopColor="#330d0d" />
    </linearGradient>
    <linearGradient id="iaRedSilk" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#d0543f" /><stop offset="0.55" stopColor="#a32e22" /><stop offset="1" stopColor="#6e1a12" />
    </linearGradient>
    <linearGradient id="iaPorce" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stopColor="#b99fe0" /><stop offset="0.5" stopColor="#7c5cb0" /><stop offset="1" stopColor="#4e357a" />
    </linearGradient>
    <linearGradient id="iaCamo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#f0f4f7" /><stop offset="1" stopColor="#c3ccd4" />
    </linearGradient>
    <linearGradient id="iaLapis" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#4d8fd1" /><stop offset="0.55" stopColor="#265d96" /><stop offset="1" stopColor="#163a5e" />
    </linearGradient>
    <linearGradient id="iaIvory" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#f7f1e0" /><stop offset="0.6" stopColor="#e3d7ba" /><stop offset="1" stopColor="#bcab85" />
    </linearGradient>
    <linearGradient id="iaRust" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#8a6f52" /><stop offset="0.5" stopColor="#6e5030" /><stop offset="1" stopColor="#4a3319" />
    </linearGradient>
    <linearGradient id="iaObsidian" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#3a3f46" /><stop offset="0.6" stopColor="#1c1f24" /><stop offset="1" stopColor="#0e1013" />
    </linearGradient>
    <radialGradient id="iaRock" cx="0.4" cy="0.32" r="0.85">
      <stop offset="0" stopColor="#7d746a" /><stop offset="0.55" stopColor="#544c40" /><stop offset="1" stopColor="#2e2820" />
    </radialGradient>
    {/* 渔获鱼鳞渐变 */}
    <linearGradient id="iaFishW" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#c8d4dc" /><stop offset="1" stopColor="#8ba0ae" />
    </linearGradient>
    <linearGradient id="iaFishG" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#d8f0e0" /><stop offset="0.5" stopColor="#6aab7e" /><stop offset="1" stopColor="#3a6b4c" />
    </linearGradient>
    <linearGradient id="iaFishB" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#cfe4f8" /><stop offset="0.5" stopColor="#5a8fc0" /><stop offset="1" stopColor="#2e5a84" />
    </linearGradient>
    <linearGradient id="iaFishP" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#fff0b8" /><stop offset="0.5" stopColor="#e8b53a" /><stop offset="1" stopColor="#a3741a" />
    </linearGradient>
    <linearGradient id="iaFishR" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor="#ffb3a0" /><stop offset="0.5" stopColor="#d5402e" /><stop offset="1" stopColor="#7a1408" />
    </linearGradient>
  </defs>
)

/** 落地软阴影 */
const sh = (rx = 16, cy = 56, ry = 3.4, o = 0.3): ReactNode => (
  <ellipse cx="32" cy={cy} rx={rx} ry={ry} fill="#05070c" opacity={o} />
)

/** 鱼形图标：身体渐变 + 尾鳍 + 鱼鳞高光（渔获共用，换皮即可） */
const fishArt = (body: string, fin: string): ReactNode => (<>
  {sh(18, 49, 3, 0.22)}
  {/* 尾鳍 */}
  <path d="M49 31l10-8-2.5 8 2.5 8z" fill={fin}/>
  {/* 背鳍 */}
  <path d="M28 21c3-3.5 9-4 13-2.5-2 2.4-4.5 3.8-7 4.2z" fill={fin}/>
  {/* 身体 */}
  <path d="M10 31c6-8 16-11.5 24-9.6 7 1.7 12.5 5.2 14.6 9.6-2.1 4.4-7.6 7.9-14.6 9.6-8 1.9-18-1.6-24-9.6z" fill={body}/>
  {/* 鳃线与腹部 */}
  <path d="M22 23.5c-2.5 4.5-2.5 10.5 0 15" fill="none" stroke={fin} strokeWidth="1.3" opacity="0.8"/>
  <path d="M14 34.5c5 4 13 5.6 20 4.4" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.5" strokeLinecap="round"/>
  {/* 鳞片高光 */}
  <path d="M27 26.5c4-1.6 9-1 12.5 1.2" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.65" strokeLinecap="round"/>
  {/* 眼 */}
  <circle cx="17" cy="29" r="1.9" fill="#10131a"/>
  <circle cx="16.3" cy="28.3" r="0.6" fill="#eaf8ff"/>
</>)


// ===================== 三角洲官方收集品：原创程序化高级质感图标 =====================
// 735 件官方变卖物不可能逐件复制官方贴图（也不允许复制官方素材）；这里按官方品类绘制原创 SVG，
// 再用官方 ID 稳定生成纹样、材质与光泽，保证每件都有独立的高级质感图标，绝不走 emoji 兜底。
const OFFICIAL_RARITY_COLOR: Record<Rarity, string> = {
  white: '#d7dde5', green: '#5ee08a', blue: '#63b3ff', purple: '#c58aff', cyan: '#4ee7f5', red: '#ff7474',
}

function officialHash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const officialFishBody = ['url(#iaFishW)', 'url(#iaFishG)', 'url(#iaFishB)', 'url(#iaFishP)', 'url(#iaFishR)']
const officialFishFin = ['#8ba0ae', '#3a6b4c', '#2e5a84', '#a3741a', '#7a1408']

function OfficialCollectibleArt({ def }: { def: ItemDef }) {
  const seed = officialHash(def.officialId ?? def.id)
  const rare = OFFICIAL_RARITY_COLOR[def.rarity]
  const accent = ['#f8dc7e', '#9be8f0', '#ffb3b8', '#c8f2cd', '#d7c4ff'][seed % 5]
  const glintX = 21 + (seed % 9)
  const glintY = 16 + ((seed >> 4) % 7)
  const motif = seed % 4
  const group = def.officialGroup

  if (group === 'dfg_102091' || group === 'dfg_102092') {
    const idx = seed % officialFishBody.length
    return (
      <>
        {fishArt(officialFishBody[idx], officialFishFin[idx])}
        <path d={`M${24 + (seed % 7)} 27c4-2.2 9-2 13 .8`} stroke={accent} strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.8"/>
        <circle cx={glintX} cy={glintY} r="1.4" fill="#ffffff" opacity="0.78"/>
        <path d="M12 20c4-4 10-6 16-5" stroke={rare} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" fill="none"/>
      </>
    )
  }

  const body = (() => {
    switch (group) {
      case 'dfg_101': // 电子物品：玻璃屏 + 芯片 + 电路走线
        return (
          <>
            <rect x="13" y="14" width="38" height="34" rx="5" fill="url(#iaIron)" stroke="#11161c" strokeWidth="1.4"/>
            <rect x="17" y="18" width="30" height="19" rx="2.5" fill="url(#iaLens)" stroke="#0f3d68" strokeWidth="1"/>
            <rect x={24 + (seed % 4)} y="24" width="14" height="9" rx="1.4" fill="url(#iaSteel)" stroke="#c7d2dc" strokeWidth="0.7"/>
            <path d={`M18 42h9l4-4h9M20 42v5M41 38v9M28 33l-3 5M36 33l3 5`} stroke={accent} strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.82"/>
            {[0, 1, 2].map(i => <circle key={i} cx={20 + i * 8 + (seed % 3)} cy={42 + (i % 2) * 4} r="1.2" fill={accent}/>) }
            <path d="M20 20c6-2 14-2 22 1" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" opacity="0.5" fill="none"/>
          </>
        )
      case 'dfg_102': // 医疗道具：银白医疗箱 + 十字 + 安瓿高光
        return (
          <>
            <rect x="14" y="19" width="36" height="28" rx="5" fill="url(#iaSilver)" stroke="#6e7883" strokeWidth="1.4"/>
            <path d="M25 19v-5h14v5" fill="none" stroke="url(#iaSteel)" strokeWidth="3" strokeLinecap="round"/>
            <rect x="28" y="24" width="8" height="18" rx="1.6" fill="url(#iaGemR)"/>
            <rect x="23" y="29" width="18" height="8" rx="1.6" fill="url(#iaGemR)"/>
            <path d={`M18 23c5-2.5 11-3.2 18-1.5M19 43h${22 + (seed % 8)}`} stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.62"/>
            <circle cx={44 - (seed % 6)} cy="24" r="1.5" fill={accent} opacity="0.85"/>
          </>
        )
      case 'dfg_103': // 工具材料：工具钢/木柄组合
        return (
          <>
            <path d="M18 45l20-20" stroke="url(#iaWood)" strokeWidth="7" strokeLinecap="round"/>
            <path d={`M35 ${15 + (seed % 4)}a9 9 0 1 0 9 15l-6 2-5-5 2-6z`} fill="url(#iaSteel)" stroke="#2f353c" strokeWidth="1.3"/>
            <path d="M17 46l8 2-7 5-5-4z" fill="url(#iaBronze)" stroke="#5f3b1c" strokeWidth="1"/>
            <path d={`M${26 + (seed % 6)} 21l14 14`} stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.38"/>
            <circle cx={43 - (seed % 5)} cy="43" r="3.2" fill="url(#iaBronze)" stroke="#5f3b1c" strokeWidth="0.8"/>
          </>
        )
      case 'dfg_108': // 能源燃料：储能罐 + 发光芯
        return (
          <>
            <rect x="20" y="12" width="24" height="40" rx="6" fill="url(#iaSteel)" stroke="#2f353c" strokeWidth="1.4"/>
            <rect x="24" y="17" width="16" height="25" rx="4" fill="url(#iaAmber)" stroke="#9c5f10" strokeWidth="1"/>
            <path d="M24 46h16" stroke="url(#iaSilver)" strokeWidth="3" strokeLinecap="round"/>
            <path d={`M29 ${22 + (seed % 4)}l5 6h-4l5 8`} stroke="#fff6cf" strokeWidth="1.7" strokeLinejoin="round" fill="none" opacity="0.9"/>
            <path d="M24 16c4-2 10-2 16 0" stroke="#ffffff" strokeWidth="1.5" opacity="0.5" fill="none"/>
          </>
        )
      case 'dfg_104': // 资料情报：档案夹 + 密级封签 + 数据光带
        return (
          <>
            <path d="M12 19h16l5 5h19v25H12z" fill="url(#iaPaper)" stroke="#9a845b" strokeWidth="1.3"/>
            <path d="M12 24h40" stroke="#b8a878" strokeWidth="1"/>
            <rect x="18" y="29" width="28" height="4" rx="1" fill="url(#iaLapis)" opacity="0.85"/>
            <path d={`M18 38h${18 + (seed % 9)}M18 43h${14 + ((seed >> 3) % 12)}`} stroke="#7c6a4c" strokeWidth="1.3" strokeLinecap="round"/>
            <circle cx="43" cy="22" r="4" fill="url(#iaGemR)" stroke="#7a1408" strokeWidth="0.8"/>
            <path d="M41 22h4M43 20v4" stroke="#fff" strokeWidth="0.8" opacity="0.75"/>
          </>
        )
      case 'dfg_105':
      case 'dfg_106': // 家居/食品：瓶罐与盒装生活物资
        return (
          <>
            <rect x={18 + (seed % 4)} y="12" width="10" height="8" rx="2" fill="url(#iaSilver)" stroke="#6e7883" strokeWidth="0.9"/>
            <path d={`M22 20h${12 + (seed % 8)}l4 7v20a7 7 0 0 1-7 7H24a7 7 0 0 1-7-7V27z`} fill={motif % 2 ? 'url(#iaBronze)' : 'url(#iaGemG)'} stroke="#3c2a1a" strokeWidth="1.2"/>
            <rect x="22" y="33" width="18" height="10" rx="1.5" fill="url(#iaPaper)" stroke="#9a845b" strokeWidth="0.7"/>
            <path d={`M25 36.5h${8 + (seed % 6)}M25 40h${6 + ((seed >> 2) % 7)}`} stroke="#7c6a4c" strokeWidth="1"/>
            <path d="M22 26c-1.5 7-1.5 13 0 19" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.42"/>
          </>
        )
      case 'dfg_109': // 特殊活动收集品：纪念球/章形底座
        return (
          <>
            <circle cx="32" cy="32" r="19" fill={motif % 2 ? 'url(#iaGoldR)' : 'url(#iaGemR)'} stroke="#5c2a12" strokeWidth="1.4"/>
            <path d={`M32 13c${5 + (seed % 5)} 8 ${5 + (seed % 5)} 30 0 38M14 32c8-${5 + (seed % 5)} 28-${5 + (seed % 5)} 36 0`} stroke={accent} strokeWidth="1.3" fill="none" opacity="0.75"/>
            <path d="M22 21c4-3 10-4 16-2" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.55"/>
          </>
        )
      case 'dfg_107':
      default: // 工艺藏品：宝石/陶胎/展台综合轮廓
        return (
          <>
            <path d="M21 45h22l4 6H17z" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1"/>
            <path d={motif % 2 ? 'M32 10l15 17-15 20-15-20z' : 'M22 20c0-7 20-7 20 0l5 18c0 9-30 9-30 0z'} fill={['url(#iaGemC)', 'url(#iaJade)', 'url(#iaAmber)', 'url(#iaGemB)'][motif]} stroke="#264252" strokeWidth="1.3"/>
            <path d={motif % 2 ? 'M32 10v37M17 27h30M24 18l8 9 8-9' : 'M24 22c2-3 14-3 16 0M22 37c5 3 15 3 20 0'} stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.55"/>
            <circle cx={glintX} cy={glintY} r="2" fill="#ffffff" opacity="0.8"/>
          </>
        )
    }
  })()

  return (
    <>
      {sh(17, 55, 3.2, 0.3)}
      {body}
      {/* 稀有度金属描边与统一镜面高光；不是文字/emoji 图标 */}
      <path d="M16 50c8 4 24 4 32 0" stroke={rare} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" fill="none"/>
      <path d={`M${glintX} ${glintY}c3-2 7-2.5 11-1.5`} stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.72" fill="none"/>
    </>
  )
}

// 每个条目是一段 64×64 视窗内的 SVG 内容；命名即物品 id
const ART: Record<string, ReactNode> = {
  // ===== 白 =====
  v_coin: (<>
    {sh(17, 55)}
    {/* 叠放的两枚 */}
    <ellipse cx="25" cy="47.5" rx="14" ry="5.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
    <ellipse cx="25" cy="43.6" rx="14" ry="5.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
    <ellipse cx="25" cy="41" rx="14" ry="5.4" fill="url(#iaGoldR)" stroke="#a3741a" strokeWidth="1"/>
    <ellipse cx="25" cy="41" rx="9.4" ry="3.4" fill="none" stroke="#c99422" strokeWidth="1.1"/>
    {/* 斜立的一枚 */}
    <circle cx="42" cy="32" r="13.4" fill="url(#iaGoldR)" stroke="#8a5f0e" strokeWidth="1.4"/>
    <circle cx="42" cy="32" r="9.4" fill="none" stroke="#f8e29a" strokeWidth="1.3" opacity="0.85"/>
    <path d="M42 25.8l1.7 3.6 3.9.5-2.8 2.8.7 3.9-3.6-1.9-3.6 1.9.7-3.9-2.8-2.8 3.9-.5z" fill="#c99422"/>
    <path d="M35.5 23.5a12 12 0 0 1 7.5-3.4" stroke="#fff6cf" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.9"/>
  </>),
  v_cigar: (<>
    {sh(20, 53)}
    {/* 盒身 */}
    <rect x="9" y="26" width="46" height="22" rx="3" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.4"/>
    {/* 木纹 */}
    <path d="M14 34c8-2.5 14 2 22-.5s10 1.5 13-1M14 41c9-2 15 2.5 23 0s8 1 11-1" stroke="#4a2f16" strokeWidth="1" fill="none" opacity="0.5"/>
    {/* 盒盖 */}
    <rect x="9" y="18" width="46" height="10" rx="3" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.4"/>
    <rect x="11" y="19.5" width="42" height="3" rx="1.5" fill="#b98a58" opacity="0.55"/>
    {/* 黄铜铭牌 */}
    <rect x="24" y="31" width="16" height="11" rx="1.6" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
    <path d="M27 34.5h10M27 37.6h10" stroke="#8a5f0e" strokeWidth="1.1"/>
    <path d="M25.5 32.2h13" stroke="#fff3c2" strokeWidth="1" opacity="0.85"/>
    {/* 金属扣 */}
    <rect x="29" y="15.5" width="6" height="5" rx="1.4" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.8"/>
  </>),
  v_cigs: (<>
    {sh(13, 57)}
    {/* 盒体 */}
    <rect x="21" y="12" width="22" height="42" rx="2.6" fill="url(#iaRedSilk)" stroke="#4a110b" strokeWidth="1.3"/>
    {/* 锡纸盖 */}
    <path d="M21 14.6a2.6 2.6 0 0 1 2.6-2.6h16.8a2.6 2.6 0 0 1 2.6 2.6V24H21z" fill="url(#iaSilver)"/>
    <path d="M22.5 20.5h19" stroke="#f7fafc" strokeWidth="1.1" opacity="0.7"/>
    {/* 竖向光泽 */}
    <rect x="24" y="26" width="4" height="26" rx="2" fill="#ffffff" opacity="0.14"/>
    {/* 税标 */}
    <rect x="24.5" y="30" width="15" height="10" rx="1.2" fill="url(#iaPaper)" stroke="#b8a878" strokeWidth="0.7"/>
    <path d="M27 33h10M27 36.2h10" stroke="#8a744a" strokeWidth="1"/>
    {/* 烫金线 */}
    <path d="M24 44h16M24 47h16" stroke="#e8b04a" strokeWidth="1.3" opacity="0.9"/>
  </>),
  v_bottle: (<>
    {sh(13, 57)}
    {/* 瓶塞与瓶封 */}
    <rect x="29" y="5" width="6" height="7" rx="1.4" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="0.8"/>
    <rect x="27.5" y="11" width="9" height="8" rx="1" fill="url(#iaGoldV)" stroke="#8a5f0e" strokeWidth="0.8"/>
    {/* 瓶身 */}
    <path d="M28 19h8l1.5 5 4.5 7v19a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7V31l4.5-7z" fill="url(#iaWine)" stroke="#240808" strokeWidth="1.3"/>
    {/* 玻璃反光 */}
    <path d="M25.5 32c-1 6-1 12 0 17" stroke="#e9a0a0" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" fill="none"/>
    <path d="M29.5 21.5l1 4" stroke="#e9a0a0" strokeWidth="1.5" strokeLinecap="round" opacity="0.45"/>
    {/* 酒标 */}
    <rect x="24" y="36" width="16" height="13" rx="1.2" fill="url(#iaPaper)" stroke="#b8a878" strokeWidth="0.7"/>
    <path d="M27 39.5h10M27 42.6h10" stroke="#7a2828" strokeWidth="1"/>
    <path d="M27 46h6" stroke="#8a744a" strokeWidth="0.9"/>
  </>),
  // ===== 绿 =====
  v_watch: (<>
    {sh(15, 56)}
    {/* 表冠与吊环 */}
    <rect x="29" y="4.5" width="6" height="6" rx="2" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.9"/>
    <path d="M26.5 12a5.5 5.5 0 0 1 11 0" fill="none" stroke="url(#iaGoldV)" strokeWidth="2.8"/>
    {/* 表壳 */}
    <circle cx="32" cy="35" r="17.5" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.4"/>
    <circle cx="32" cy="35" r="13" fill="url(#iaPaper)" stroke="#c9b888" strokeWidth="1"/>
    {/* 刻度 */}
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
      <line key={a} x1="32" y1="24.6" x2="32" y2="27" stroke="#6b5636" strokeWidth="1.1" transform={`rotate(${a} 32 35)`} />
    ))}
    {/* 指针 */}
    <line x1="32" y1="35" x2="32" y2="27.2" stroke="#2c2c2c" strokeWidth="1.8" strokeLinecap="round"/>
    <line x1="32" y1="35" x2="38.4" y2="38.4" stroke="#2c2c2c" strokeWidth="1.8" strokeLinecap="round"/>
    <circle cx="32" cy="35" r="1.7" fill="url(#iaGoldV)"/>
    {/* 玻璃反光 */}
    <path d="M23.5 28a12 12 0 0 1 8.6-5.4" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.75"/>
  </>),
  v_scope: (<>
    {sh(20, 53)}
    {/* 中轴 */}
    <rect x="27" y="29" width="10" height="10" rx="2" fill="url(#iaIron)" stroke="#14171c" strokeWidth="1"/>
    <rect x="29" y="22" width="6" height="7" rx="1.8" fill="url(#iaIron)" stroke="#14171c" strokeWidth="1"/>
    {/* 镜筒 */}
    <path d="M9 26h17a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H9a5 5 0 0 1-5-5v-6a5 5 0 0 1 5-5z" fill="url(#iaSteel)" stroke="#14171c" strokeWidth="1.3"/>
    <path d="M38 26h17a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5H38a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z" fill="url(#iaSteel)" stroke="#14171c" strokeWidth="1.3"/>
    {/* 防滑纹 */}
    <path d="M13 28v12M17 28v12M47 28v12M51 28v12" stroke="#20242a" strokeWidth="1.4" opacity="0.7"/>
    {/* 镀膜镜片 */}
    <circle cx="10.5" cy="34" r="5.2" fill="url(#iaLens)" stroke="#0e2531" strokeWidth="1.2"/>
    <circle cx="53.5" cy="34" r="5.2" fill="url(#iaLens)" stroke="#0e2531" strokeWidth="1.2"/>
    <circle cx="9" cy="32.2" r="1.6" fill="#eaf8ff" opacity="0.95"/>
    <circle cx="52" cy="32.2" r="1.6" fill="#eaf8ff" opacity="0.95"/>
    {/* 顶部高光 */}
    <path d="M8 27.4h16M40 27.4h16" stroke="#aeb9c4" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
  </>),
  v_camera: (<>
    {sh(20, 54)}
    {/* 机身（饰皮） */}
    <rect x="9" y="21" width="46" height="28" rx="4.5" fill="url(#iaLeather)" stroke="#1f130c" strokeWidth="1.4"/>
    {/* 顶部金属板 */}
    <path d="M9 25.5a4.5 4.5 0 0 1 4.5-4.5h37a4.5 4.5 0 0 1 4.5 4.5V28.5H9z" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="1"/>
    {/* 取景器与红标 */}
    <rect x="22" y="15" width="13" height="7" rx="1.8" fill="url(#iaSteel)" stroke="#1f242a" strokeWidth="1"/>
    <rect x="42" y="16.5" width="8" height="5" rx="1.4" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.8"/>
    {/* 饰皮颗粒 */}
    {[15, 20, 46, 51].map((x) => <circle key={x} cx={x} cy="40" r="0.9" fill="#2c1c12" opacity="0.6" />)}
    {/* 镜头 */}
    <circle cx="32" cy="37" r="10.5" fill="url(#iaIron)" stroke="#101318" strokeWidth="1.4"/>
    <circle cx="32" cy="37" r="7.2" fill="url(#iaLens)" stroke="#0e2531" strokeWidth="1.2"/>
    <circle cx="32" cy="37" r="3" fill="#0b1c28"/>
    <circle cx="29.4" cy="34.4" r="1.9" fill="#eaf8ff" opacity="0.95"/>
  </>),
  v_perfume: (<>
    {sh(13, 57)}
    {/* 金喷头 */}
    <rect x="27" y="8" width="10" height="6" rx="1.6" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.9"/>
    <rect x="29.5" y="14" width="5" height="5" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    {/* 玻璃瓶身 */}
    <path d="M24 19h16l5.5 9.5V47a8 8 0 0 1-8 8h-11a8 8 0 0 1-8-8V28.5z" fill="#d98bb1" opacity="0.92" stroke="#8a4a68" strokeWidth="1.3"/>
    <path d="M24 19h16l5.5 9.5h-27z" fill="#eab1cb" opacity="0.85"/>
    {/* 液体 */}
    <path d="M20.6 36h22.8v11a6 6 0 0 1-6 6h-10.8a6 6 0 0 1-6-6z" fill="#b85c8a" opacity="0.72"/>
    {/* 高光 */}
    <path d="M23.5 30c-1.2 5-1.2 11 0 16" stroke="#ffe9f3" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" fill="none"/>
    {/* 标牌 */}
    <ellipse cx="32" cy="40" rx="6.5" ry="4.4" fill="url(#iaPaper)" stroke="#c9a24a" strokeWidth="0.8"/>
    <path d="M28.5 40h7" stroke="#a58440" strokeWidth="1"/>
  </>),
  // ===== 蓝 =====
  v_ring: (<>
    {sh(15, 56)}
    {/* 戒圈 */}
    <circle cx="32" cy="40" r="12.5" fill="none" stroke="url(#iaGoldV)" strokeWidth="6"/>
    <circle cx="32" cy="40" r="12.5" fill="none" stroke="#fff3c2" strokeWidth="1.3" opacity="0.6" strokeDasharray="18 62" strokeDashoffset="-6"/>
    {/* 镶托 */}
    <path d="M27 24.5h10l-2 4h-6z" fill="url(#iaSilver)" stroke="#6e7883" strokeWidth="0.8"/>
    {/* 钻石 */}
    <path d="M25 14.5h14l4.5 6.5-11.5 12-11.5-12z" fill="url(#iaGemC)" stroke="#5e97b4" strokeWidth="1"/>
    <path d="M25 14.5l3.5 6.5 3.5-6.5 3.5 6.5 3.5-6.5M20.5 21h23M28.5 21L32 33l3.5-12" fill="none" stroke="#eafcff" strokeWidth="0.9" opacity="0.95"/>
    {/* 星光 */}
    <path d="M46 10l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#ffffff"/>
  </>),
  v_chip: (<>
    {sh(17, 56)}
    {/* 针脚 */}
    {[22, 28, 34, 40].map((y) => (<g key={y}>
      <rect x="11" y={y} width="7" height="2.8" rx="1" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.5"/>
      <rect x="46" y={y} width="7" height="2.8" rx="1" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.5"/>
    </g>))}
    {[22, 28, 34, 40].map((x) => (<g key={x}>
      <rect x={x} y="11" width="2.8" height="7" rx="1" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.5"/>
      <rect x={x} y="46" width="2.8" height="7" rx="1" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.5"/>
    </g>))}
    {/* 基板 */}
    <rect x="17" y="17" width="30" height="30" rx="3" fill="#175c3a" stroke="#0b2e1d" strokeWidth="1.4"/>
    {/* 走线 */}
    <path d="M21 21.5h5.5v5.5M43 42.5h-5.5v-5.5M21 42.5v-5h5" stroke="#d8b13c" strokeWidth="0.9" fill="none" opacity="0.85"/>
    {/* 核心 die */}
    <rect x="25" y="25" width="14" height="14" rx="1.6" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.9"/>
    <rect x="25" y="25" width="14" height="4.4" rx="1.6" fill="#ffffff" opacity="0.35"/>
    <path d="M28 32h8M28 34.8h5" stroke="#6e7883" strokeWidth="1"/>
  </>),
  v_gpu: (<>
    {sh(22, 55)}
    {/* 金手指 */}
    <rect x="13" y="46.5" width="28" height="4.4" rx="1" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.7"/>
    {[17, 23, 29, 35].map((x) => <line key={x} x1={x} y1="47" x2={x} y2="50.4" stroke="#7d5410" strokeWidth="0.8" />)}
    {/* 外壳 */}
    <rect x="7" y="19" width="50" height="27" rx="3.5" fill="url(#iaIron)" stroke="#101318" strokeWidth="1.5"/>
    <path d="M7 25.5a3.5 3.5 0 0 1 3.5-3.5h43a3.5 3.5 0 0 1 3.5 3.5V27H7z" fill="#454e59" opacity="0.9"/>
    <path d="M10.5 20.6h28" stroke="#7d8894" strokeWidth="1.2" opacity="0.7" strokeLinecap="round"/>
    {/* 双风扇 */}
    {[22, 42].map((cx) => (<g key={cx}>
      <circle cx={cx} cy="35" r="8" fill="#14171c" stroke="#3c434c" strokeWidth="1.4"/>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d={`M${cx} 35l3.6-1.4a5.4 5.4 0 0 0-1.2-4.6z`} fill="#5b6670" transform={`rotate(${a} ${cx} 35)`} />
      ))}
      <circle cx={cx} cy="35" r="2.2" fill="url(#iaSilver)"/>
    </g>))}
    {/* 灯条 */}
    <rect x="10" y="29.5" width="6" height="1.8" rx="0.9" fill="#68d0f0" opacity="0.95"/>
  </>),
  v_medal: (<>
    {sh(14, 57)}
    {/* 绶带 */}
    <path d="M23 6l9 16 9-16 6.5 4-10.5 19h-10L16.5 10z" fill="url(#iaRedSilk)" stroke="#5e150d" strokeWidth="1.1"/>
    <path d="M28 6.5l4 8.5 4-8.5" fill="none" stroke="url(#iaGoldV)" strokeWidth="2.2"/>
    <path d="M21.5 9l8 14.5" stroke="#e88a6a" strokeWidth="1.3" opacity="0.6"/>
    {/* 奖章 */}
    <circle cx="32" cy="39" r="13.5" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.4"/>
    <circle cx="32" cy="39" r="9.6" fill="none" stroke="#f8e29a" strokeWidth="1.2" opacity="0.85"/>
    <path d="M32 32l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill="url(#iaGoldV)" stroke="#a3741a" strokeWidth="0.7"/>
    <path d="M24.5 31a12 12 0 0 1 7-4.4" stroke="#fff6cf" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.9"/>
  </>),
  // ===== 紫 =====
  v_goldbar: (<>
    {sh(21, 55)}
    {/* 下排两根 */}
    <path d="M9 45l4.5-9h17l4.5 9z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.2"/>
    <path d="M13.5 36h17l2.2 4.4H15.7z" fill="#f8dc7e" opacity="0.85"/>
    <path d="M29 45l4.5-9h17l4.5 9z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.2"/>
    <path d="M33.5 36h17l2.2 4.4H35.7z" fill="#f8dc7e" opacity="0.85"/>
    {/* 顶上一根 */}
    <path d="M19 34l4.5-9h17l4.5 9z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.2"/>
    <path d="M23.5 25h17l2.2 4.4H25.7z" fill="#fdf0b6" opacity="0.95"/>
    <path d="M26.5 29.6h11" stroke="#c99422" strokeWidth="1.1"/>
    <path d="M24 26.6h7" stroke="#fffbe0" strokeWidth="1.6" strokeLinecap="round"/>
  </>),
  v_intel: (<>
    {sh(15, 58)}
    {/* 文件 */}
    <rect x="17" y="8" width="30" height="46" rx="2.2" fill="url(#iaPaper)" stroke="#9a8a64" strokeWidth="1.2"/>
    {/* 折角 */}
    <path d="M40 8l7 7h-7z" fill="#c9b888" stroke="#9a8a64" strokeWidth="0.9"/>
    <path d="M22 16h14M22 21h18M22 26h18M22 31h11" stroke="#a3946e" strokeWidth="1.6"/>
    {/* 密级红条 */}
    <rect x="17" y="37" width="30" height="8" fill="url(#iaRedSilk)"/>
    <text x="32" y="43.2" fontSize="5.6" fill="#f8ecd8" textAnchor="middle" fontWeight="bold" letterSpacing="1">机密</text>
    {/* 火漆印 */}
    <circle cx="41" cy="49" r="5" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.9"/>
    <circle cx="39.4" cy="47.4" r="1.4" fill="#ffb3b8" opacity="0.85"/>
  </>),
  v_necklace: (<>
    {sh(16, 57, 3, 0.22)}
    <path d="M13 12c4.5 24 33.5 24 38 0" fill="none" stroke="#cbbd9b" strokeWidth="1.6"/>
    {[16, 22.5, 29, 35, 41.5, 48].map((x, i) => {
      const ys = [30.4, 33.8, 35.2, 35.2, 33.8, 30.4]
      return (<g key={x}>
        <circle cx={x} cy={ys[i]} r="3.6" fill="url(#iaPearl)" stroke="#9aa8b5" strokeWidth="0.7"/>
        <circle cx={x - 1.2} cy={ys[i] - 1.2} r="1" fill="#ffffff" opacity="0.95"/>
      </g>)
    })}
    {/* 吊坠 */}
    <path d="M32 35.4v2.8" stroke="#cbbd9b" strokeWidth="1.4"/>
    <circle cx="32" cy="43" r="5" fill="url(#iaPearl)" stroke="#9aa8b5" strokeWidth="0.8"/>
    <circle cx="30.3" cy="41.3" r="1.5" fill="#ffffff"/>
  </>),
  v_relic: (<>
    {sh(16, 56)}
    {/* 双耳 */}
    <path d="M22 15v-4a3 3 0 0 1 6 0v4M36 15v-4a3 3 0 0 1 6 0v4" fill="none" stroke="url(#iaBronze)" strokeWidth="3"/>
    {/* 器身 */}
    <path d="M17 17h30l-3.5 24h-23z" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1.3"/>
    <path d="M17 17h30l-1.6 8H18.6z" fill="#d9a06a" opacity="0.5"/>
    {/* 纹饰带 */}
    <rect x="21" y="28" width="22" height="4" fill="#5e3a1a" opacity="0.65"/>
    <path d="M23.5 30h3.5M30.2 30h3.5M37 30h3.5" stroke="#c9965e" strokeWidth="1.1"/>
    {/* 铜绿锈斑 */}
    <path d="M20.5 35c2 1 3 3 2.5 5M41.5 33c-1.5 2-1 4 0.5 5.5" stroke="#5e8a6a" strokeWidth="1.6" fill="none" opacity="0.75" strokeLinecap="round"/>
    {/* 双足 */}
    <path d="M22 41h5l-2.5 10h-5zM37 41h5l2.5 10h-5z" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1"/>
    {/* 高光 */}
    <path d="M21 19.2h13" stroke="#f2cf9e" strokeWidth="1.6" strokeLinecap="round" opacity="0.9"/>
  </>),
  // ===== 青 =====
  v_jade: (<>
    {sh(14, 57)}
    {/* 身 */}
    <path d="M21 53V32a11 11 0 0 1 22 0v21z" fill="url(#iaJade)" stroke="#134a2c" strokeWidth="1.3"/>
    {/* 头 */}
    <circle cx="32" cy="21" r="8.6" fill="url(#iaJade)" stroke="#134a2c" strokeWidth="1.3"/>
    {/* 衣纹 */}
    <path d="M21 36.5h22M26 42h12M26 47h12" stroke="#1d5e3c" strokeWidth="1.5" opacity="0.8"/>
    <path d="M27 15.5a8 8 0 0 1 5.8-2.6" stroke="#c8f2d8" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.9"/>
    <ellipse cx="29" cy="28" rx="2.4" ry="4" fill="#8fd4b4" opacity="0.55"/>
  </>),
  v_vase: (<>
    {sh(14, 57)}
    {/* 瓶口 */}
    <rect x="26" y="7" width="12" height="5" rx="1.8" fill="url(#iaPorce)" stroke="#3a2456" strokeWidth="1.1"/>
    {/* 瓶身 */}
    <path d="M28 12h8v5l7.5 9.5v19a10 10 0 0 1-10 10h-3a10 10 0 0 1-10-10v-19L28 17z" fill="url(#iaPorce)" stroke="#3a2456" strokeWidth="1.3"/>
    {/* 纹饰 */}
    <path d="M22 30c5-3 15-3 20 0M23 38c4.5-2.5 13.5-2.5 18 0M25 46c3.5-2 10.5-2 14 0" stroke="#d9ccf2" strokeWidth="1.3" fill="none" opacity="0.85"/>
    <circle cx="32" cy="34" r="2.2" fill="#d9ccf2" opacity="0.85"/>
    {/* 釉面高光 */}
    <path d="M25.5 28c-1.6 6-1.6 13 0 19" stroke="#efe6fb" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" fill="none"/>
  </>),
  v_diamond: (<>
    {sh(16, 58, 3, 0.2)}
    <path d="M19 16h26l9 11-22 27L10 27z" fill="url(#iaGemC)" stroke="#4e8aa8" strokeWidth="1.2"/>
    {/* 刻面 */}
    <path d="M19 16l6.5 11L32 16l6.5 11L45 16M10 27h44M25.5 27L32 54l6.5-27" fill="none" stroke="#eafcff" strokeWidth="1.1" opacity="0.95"/>
    <path d="M19 16l6.5 11h-12zM45 16l-6.5 11h12z" fill="#ffffff" opacity="0.45"/>
    <path d="M25.5 27L32 54 21.5 27z" fill="#8fd0e4" opacity="0.45"/>
    {/* 闪光 */}
    <path d="M49 11l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#ffffff"/>
    <path d="M13.5 13.5l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z" fill="#ffffff" opacity="0.9"/>
  </>),
  v_painting: (<>
    {sh(20, 56)}
    {/* 鎏金外框 */}
    <rect x="10" y="12" width="44" height="40" rx="2.2" fill="url(#iaGoldV)" stroke="#6e4a0c" strokeWidth="1.4"/>
    <rect x="13.5" y="15.5" width="37" height="33" rx="1" fill="none" stroke="#f8e29a" strokeWidth="1" opacity="0.7"/>
    {/* 画面 */}
    <rect x="16" y="18" width="32" height="28" fill="#2c4a60"/>
    <rect x="16" y="18" width="32" height="28" fill="url(#iaLapis)" opacity="0.5"/>
    <circle cx="39" cy="26" r="3.8" fill="url(#iaGlowO)"/>
    <path d="M16 46l9.5-12 6 7.5 7-10.5L48 46z" fill="#3f6b45"/>
    <path d="M16 46l9.5-12 3 3.6-4.6 8.4z" fill="#57875c"/>
    <path d="M33 42h11M36 44.6h7" stroke="#e8c95a" strokeWidth="1" opacity="0.7"/>
    {/* 玻璃斜光 */}
    <path d="M19.5 20.5l7-2M18.5 26.5l11-3.2" stroke="#ffffff" strokeWidth="1.5" opacity="0.35" strokeLinecap="round"/>
  </>),
  // ===== 红（常规大红） =====
  v_crown: (<>
    {sh(20, 56)}
    {/* 冠体 */}
    <path d="M13 43l-3.5-21 11.5 8.5L32 14l11 16.5L54.5 22 51 43z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.4"/>
    {/* 尖顶珠 */}
    <circle cx="9.5" cy="20" r="2.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    <circle cx="32" cy="12" r="2.8" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    <circle cx="54.5" cy="20" r="2.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    {/* 宝石 */}
    <circle cx="21" cy="37" r="3.2" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.8"/>
    <circle cx="32" cy="34.5" r="3.6" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="0.8"/>
    <circle cx="43" cy="37" r="3.2" fill="url(#iaGemG)" stroke="#12512c" strokeWidth="0.8"/>
    {/* 底圈 */}
    <rect x="12" y="43" width="40" height="8" rx="2.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.2"/>
    <path d="M16 47h32" stroke="#f8e29a" strokeWidth="1.3" opacity="0.85"/>
    <path d="M18 25.5l3.6 2.8M46 25.5l-3.6 2.8" stroke="#fff3c2" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
  </>),
  v_super: (<>
    {sh(15, 58)}
    <rect x="17" y="8" width="30" height="48" rx="3" fill="url(#iaIron)" stroke="#0e1013" strokeWidth="1.5"/>
    {/* 顶部面板 */}
    <path d="M17 11a3 3 0 0 1 3-3h24a3 3 0 0 1 3 3v6H17z" fill="#39424c"/>
    <rect x="21" y="11" width="12" height="3.6" rx="1.2" fill="#68d0f0" opacity="0.95"/>
    <circle cx="41" cy="12.8" r="1.6" fill="#5ff0a0"/>
    {/* 服务器槽位 */}
    {[23, 30.5, 38, 45.5].map((y) => (<g key={y}>
      <rect x="21" y={y} width="22" height="5" rx="1.2" fill="#23282f" stroke="#3c434c" strokeWidth="0.8"/>
      <rect x="23" y={y + 1.6} width="12" height="1.8" rx="0.9" fill="#4a545f"/>
      <circle cx="40" cy={y + 2.5} r="1.4" fill="#5ff0a0" opacity="0.95"/>
    </g>))}
    {/* 侧光 */}
    <rect x="18.6" y="20" width="2" height="34" rx="1" fill="#68d0f0" opacity="0.22"/>
  </>),
  v_scarab: (<>
    {sh(15, 56)}
    {/* 腿 */}
    <path d="M20 29l-8-6M19 37l-9 1M21 44l-7 7M44 29l8-6M45 37l9 1M43 44l7 7" stroke="url(#iaGoldV)" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
    {/* 头 */}
    <circle cx="32" cy="18" r="6" fill="url(#iaGoldV)" stroke="#6e4a0c" strokeWidth="1.1"/>
    {/* 翡翠鞘翅 */}
    <ellipse cx="32" cy="36" rx="12.5" ry="14.5" fill="url(#iaGemG)" stroke="#0e3d24" strokeWidth="1.4"/>
    <path d="M32 23.5V49" stroke="#0e3d24" strokeWidth="1.6"/>
    <path d="M24 30c2-2.5 5-4 8-4s6 1.5 8 4" fill="none" stroke="#8fe0b0" strokeWidth="1.1" opacity="0.7"/>
    <ellipse cx="26.5" cy="29" rx="2.6" ry="4.4" fill="#c8f2d8" opacity="0.6" transform="rotate(-18 26.5 29)"/>
    {/* 头顶宝石 */}
    <circle cx="32" cy="11.8" r="2.6" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.7"/>
  </>),
  v_egg: (<>
    {sh(13, 56)}
    <path d="M32 8c10.5 0 15.5 14 15.5 25a15.5 15.5 0 0 1-31 0C16.5 22 21.5 8 32 8z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.4"/>
    {/* 饰带 */}
    <path d="M19 39c7 4 19 4 26 0" fill="none" stroke="#b3811c" strokeWidth="2" opacity="0.8"/>
    {[24, 32, 40].map((x) => <circle key={x} cx={x} cy="41.2" r="1.5" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.5" />)}
    {/* 大高光 */}
    <path d="M23.5 32c-1.5-8 .5-16 4.8-20.3" stroke="#fff6cf" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85"/>
    <ellipse cx="38" cy="46.5" rx="5" ry="2" fill="#8a5f0e" opacity="0.3"/>
  </>),
  v_safe: (<>
    {sh(20, 57)}
    <rect x="9" y="13" width="46" height="42" rx="4.5" fill="url(#iaSteel)" stroke="#22262c" strokeWidth="1.6"/>
    {/* 门 */}
    <rect x="15" y="19" width="34" height="30" rx="2.8" fill="url(#iaIron)" stroke="#14171c" strokeWidth="1.3"/>
    <rect x="15" y="19" width="34" height="30" rx="2.8" fill="none" stroke="#5f6873" strokeWidth="0.8" opacity="0.6"/>
    {/* 铰链 */}
    <rect x="10.6" y="23" width="3.6" height="7" rx="1.6" fill="url(#iaSilver)" stroke="#3c434c" strokeWidth="0.7"/>
    <rect x="10.6" y="38" width="3.6" height="7" rx="1.6" fill="url(#iaSilver)" stroke="#3c434c" strokeWidth="0.7"/>
    {/* 密码盘 */}
    <circle cx="30" cy="34" r="8.4" fill="url(#iaSilver)" stroke="#333a42" strokeWidth="1.3"/>
    <circle cx="30" cy="34" r="5.4" fill="url(#iaIron)"/>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <line key={a} x1="30" y1="27.4" x2="30" y2="29.6" stroke="#22262c" strokeWidth="0.9" transform={`rotate(${a} 30 34)`} />
    ))}
    <circle cx="30" cy="34" r="1.8" fill="url(#iaSilver)"/>
    {/* 把手 */}
    <rect x="42" y="29.5" width="3" height="9" rx="1.5" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    {/* 顶部高光 */}
    <path d="M13 15.4h26" stroke="#aeb9c4" strokeWidth="1.6" strokeLinecap="round" opacity="0.75"/>
  </>),
  v_dragon: (<>
    {sh(18, 57)}
    {/* 盘绕龙身 */}
    <path d="M19 51c-6-4-8-12-4-18 3-5 9-6 14-4-1-6 3-11 10-11 5 0 9 3 10 7" fill="none" stroke="url(#iaGoldV)" strokeWidth="7.5" strokeLinecap="round"/>
    <path d="M18.5 50.5c-5.5-4-7.5-11-4-16.5" fill="none" stroke="#fff3c2" strokeWidth="1.8" strokeLinecap="round" opacity="0.7"/>
    {/* 背鳍 */}
    <path d="M13.5 38l-4.5-4M17 29.5l-5-3.5M28 21.5l-2-6" stroke="url(#iaGoldV)" strokeWidth="2.6" strokeLinecap="round" fill="none"/>
    {/* 龙首 */}
    <circle cx="48" cy="24" r="7.8" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.2"/>
    {/* 角 */}
    <path d="M45 17.5l-2.5-7M51.5 18l4-6.5" stroke="url(#iaGoldV)" strokeWidth="2.8" strokeLinecap="round" fill="none"/>
    {/* 眼 */}
    <circle cx="50" cy="22.5" r="1.8" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.5"/>
    {/* 须 */}
    <path d="M54 27c4 1 6 4 7 7M52.5 30c3 2 5 5 5 8" fill="none" stroke="#e8c04a" strokeWidth="1.6" strokeLinecap="round"/>
    {/* 宝珠 */}
    <circle cx="24" cy="51" r="2.8" fill="url(#iaGemC)" stroke="#4e8aa8" strokeWidth="0.7"/>
  </>),
  v_phoenix: (<>
    {sh(16, 60, 3, 0.24)}
    {[-26, -13, 0, 13, 26].map((a) => (
      <g key={a} transform={`rotate(${a} 32 50)`}>
        <path d="M32 50c-5-11-5-24 0-34 5 10 5 23 0 34z" fill={a === 0 ? 'url(#iaGemR)' : 'url(#iaGlowO)'} stroke="#6e2408" strokeWidth="0.9"/>
        <path d="M32 47V19" stroke="#8a3c08" strokeWidth="1" opacity="0.7"/>
        <path d="M30.6 26c-1 5-1 10 0 15" stroke="#ffd98f" strokeWidth="0.9" opacity="0.75" fill="none"/>
      </g>
    ))}
    {/* 冠座 */}
    <path d="M17 50h30l-3.5 8h-23z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.2"/>
    <circle cx="32" cy="53.6" r="2.6" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="0.7"/>
    <circle cx="23" cy="53.6" r="1.6" fill="url(#iaGemG)"/>
    <circle cx="41" cy="53.6" r="1.6" fill="url(#iaGemG)"/>
  </>),
  v_amber: (<>
    {sh(15, 58, 3, 0.22)}
    <path d="M32 9c12.5 0 18.5 10 18.5 22S44.5 54 32 54 13.5 44 13.5 31 19.5 9 32 9z" fill="url(#iaAmber)" stroke="#7a4a08" strokeWidth="1.3" opacity="0.96"/>
    {/* 虫影 */}
    <ellipse cx="32" cy="35" rx="4.4" ry="6.4" fill="#4a2c08" opacity="0.85"/>
    <path d="M28.5 31l-4.5-4M35.5 31l4.5-4M28.5 39l-4.5 4M35.5 39l4.5 4M32 28.5v-4" stroke="#4a2c08" strokeWidth="1.4" strokeLinecap="round" opacity="0.85"/>
    {/* 气泡 */}
    <circle cx="25" cy="24" r="1.3" fill="#ffe9bd" opacity="0.8"/>
    <circle cx="40" cy="30" r="0.9" fill="#ffe9bd" opacity="0.7"/>
    {/* 表面光泽 */}
    <path d="M21.5 21.5a14 14 0 0 1 9.5-8.3" stroke="#ffe9bd" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.9"/>
  </>),
  v_scroll: (<>
    {sh(20, 56)}
    {/* 卷纸 */}
    <path d="M17 15h30v34c0 3-2 5-5 5H17z" fill="url(#iaPaper)" stroke="#9a8a64" strokeWidth="1.2"/>
    {/* 文字 */}
    <path d="M23 23h16M23 29h16M23 35h16M23 41h9" stroke="#8a744a" strokeWidth="1.6"/>
    {/* 印章 */}
    <circle cx="40" cy="44" r="4" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.8"/>
    <path d="M38.6 44h2.8M40 42.6v2.8" stroke="#7a1420" strokeWidth="0.8"/>
    {/* 卷边 */}
    <path d="M44 15.5V48" stroke="#b8a878" strokeWidth="1.3" opacity="0.8"/>
    {/* 木轴 */}
    <rect x="11" y="11" width="7" height="42" rx="3.2" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.1"/>
    <circle cx="14.5" cy="11" r="3.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    <circle cx="14.5" cy="53" r="3.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
  </>),
  v_cup: (<>
    {sh(18, 57)}
    {/* 双耳 */}
    <path d="M19 15c-7 0-8.5 10.5 0 12.5M45 15c7 0 8.5 10.5 0 12.5" fill="none" stroke="url(#iaGoldV)" strokeWidth="3.4"/>
    {/* 杯身 */}
    <path d="M19 12h26v11a13 13 0 0 1-26 0z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.3"/>
    <path d="M19 12h26v3.6H19z" fill="#f8dc7e" opacity="0.85"/>
    {/* 纹饰 */}
    <path d="M23 19.5h18" stroke="#b3811c" strokeWidth="1.3" opacity="0.85"/>
    {[27, 32, 37].map((x) => <circle key={x} cx={x} cy="23.8" r="1.6" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="0.5" />)}
    {/* 足 */}
    <rect x="29" y="35" width="6" height="7" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.9"/>
    <rect x="21" y="42" width="22" height="6.5" rx="2.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.1"/>
    <path d="M23.5 14.6c4-1.6 13-1.6 17 0" stroke="#fff6cf" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.9"/>
  </>),
  v_meteor: (<>
    {sh(17, 57)}
    {/* 岩体 */}
    <path d="M17 19l14-8 16 5.5 7 14-8 14.5-16 6.5-14.5-8-4.5-14z" fill="url(#iaRock)" stroke="#241f18" strokeWidth="1.4"/>
    {/* 岩面 */}
    <path d="M20 22l7-4M44 21l5 6M22 44l6 3" stroke="#6e6656" strokeWidth="1.6" strokeLinecap="round" opacity="0.8"/>
    {/* 熔岩裂纹 */}
    <path d="M26 26l8 6-4 9M38 22l2.5 8 8 4.5" fill="none" stroke="#f28c1e" strokeWidth="2.6" strokeLinecap="round"/>
    <path d="M26 26l8 6-4 9M38 22l2.5 8 8 4.5" fill="none" stroke="#ffd27a" strokeWidth="1" strokeLinecap="round" opacity="0.9"/>
    {/* 核心 */}
    <circle cx="30" cy="35" r="3.4" fill="url(#iaGlowO)"/>
    <circle cx="30" cy="35" r="1.4" fill="#ffe9bd"/>
  </>),
  v_pearl: (<>
    {sh(14, 57, 3, 0.2)}
    {/* 晕光 */}
    <circle cx="32" cy="31" r="21" fill="#9fdcf0" opacity="0.14"/>
    <circle cx="32" cy="31" r="17.5" fill="none" stroke="#bdeaf8" strokeWidth="1" opacity="0.35"/>
    {/* 珠体 */}
    <circle cx="32" cy="31" r="15" fill="url(#iaPearl)"/>
    <circle cx="32" cy="31" r="15" fill="none" stroke="#a8d4e4" strokeWidth="1.2" opacity="0.8"/>
    {/* 虹彩 */}
    <path d="M22 38a12 12 0 0 0 20 1" fill="none" stroke="#f2c2e0" strokeWidth="1.6" opacity="0.6"/>
    <path d="M21 33a12 12 0 0 0 4 6" fill="none" stroke="#c2e8b0" strokeWidth="1.4" opacity="0.55"/>
    {/* 高光 */}
    <ellipse cx="25.5" cy="23.5" rx="5.4" ry="3.6" fill="#ffffff" opacity="0.95" transform="rotate(-24 25.5 23.5)"/>
  </>),
  v_ruby: (<>
    {sh(16, 58, 3, 0.2)}
    <path d="M19 16h26l9 11-22 27L10 27z" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="1.2"/>
    <path d="M19 16l6.5 11L32 16l6.5 11L45 16M10 27h44M25.5 27L32 54l6.5-27" fill="none" stroke="#ff9aa4" strokeWidth="1.1" opacity="0.9"/>
    <path d="M19 16l6.5 11h-12zM45 16l-6.5 11h12z" fill="#ffccd0" opacity="0.5"/>
    <path d="M32 54L25.5 27h13z" fill="#8a1220" opacity="0.4"/>
    <path d="M49 11l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" fill="#ffffff"/>
  </>),
  v_fang: (<>
    {sh(12, 58, 3, 0.22)}
    {/* 狼牙 */}
    <path d="M24 10c13 4 21 15.5 19 29-1.5 9.5-6.5 15.5-12 17.5 3.5-10 1.5-19.5-4.5-27.5-4-5.5-5.5-12-2.5-19z" fill="url(#iaIvory)" stroke="#8a7a58" strokeWidth="1.2"/>
    <path d="M27.5 14.5c7.5 5 12.5 13.5 12.5 22.5" fill="none" stroke="#c8b89a" strokeWidth="1.6" strokeLinecap="round" opacity="0.9"/>
    <path d="M31 51c3-1.5 5.5-4.5 6.5-8" stroke="#fdf8ec" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.8"/>
    {/* 血珀珠 */}
    <circle cx="22" cy="12" r="5" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.9"/>
    <circle cx="20.3" cy="10.3" r="1.4" fill="#ffb3b8" opacity="0.9"/>
    {/* 系绳 */}
    <path d="M22 7c0-3 2-4.5 4-4.5" stroke="#7a5a3a" strokeWidth="1.6" fill="none"/>
  </>),
  v_compass: (<>
    {sh(15, 57)}
    {/* 吊环 */}
    <path d="M27 11.5a5 5 0 0 1 10 0" fill="none" stroke="url(#iaGoldV)" strokeWidth="2.6"/>
    <rect x="29" y="9" width="6" height="5" rx="1.6" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    {/* 外壳 */}
    <circle cx="32" cy="35" r="19" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.4"/>
    <circle cx="32" cy="35" r="14" fill="url(#iaPaper)" stroke="#b8a878" strokeWidth="1"/>
    {/* 刻度 */}
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <line key={a} x1="32" y1="23.6" x2="32" y2="26" stroke="#8a744a" strokeWidth="1" transform={`rotate(${a} 32 35)`} />
    ))}
    {/* 指针 */}
    <path d="M32 23.8l3.4 11.2-3.4 11.2-3.4-11.2z" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.7"/>
    <path d="M32 23.8l3.4 11.2h-6.8z" fill="#e88a92" opacity="0.8"/>
    <circle cx="32" cy="35" r="2.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.7"/>
    {/* 玻璃反光 */}
    <path d="M22.5 27a13 13 0 0 1 8.3-5" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.7"/>
  </>),
  v_seal: (<>
    {sh(15, 57)}
    {/* 兽钮 */}
    <path d="M24 32c0-9.5 2.5-15 8-15s8 5.5 8 15z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.2"/>
    <circle cx="32" cy="21" r="3.2" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.8"/>
    <path d="M27 26c1.5-3 8.5-3 10 0" stroke="#b3811c" strokeWidth="1.2" fill="none"/>
    {/* 印台 */}
    <rect x="17" y="32" width="30" height="19" rx="2.6" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.3"/>
    <rect x="17" y="32" width="30" height="5" rx="2.4" fill="#f8dc7e" opacity="0.8"/>
    {/* 刻纹 */}
    <path d="M22 41h20M22 45.5h20" stroke="#a3741a" strokeWidth="1.6"/>
    <path d="M20 33.6h14" stroke="#fff6cf" strokeWidth="1.4" strokeLinecap="round" opacity="0.9"/>
  </>),
  v_flute: (<>
    {sh(20, 55, 3, 0.2)}
    {/* 箫身（斜置） */}
    <g transform="rotate(-18 32 32)">
      <rect x="8" y="28" width="48" height="8" rx="4" fill="url(#iaJade)" stroke="#134a2c" strokeWidth="1.2"/>
      <rect x="9.5" y="29.2" width="45" height="2.2" rx="1.1" fill="#c8f2d8" opacity="0.5"/>
      {/* 音孔 */}
      {[24, 31, 38, 45].map((x) => <circle key={x} cx={x} cy="32" r="1.7" fill="#0f3a24" />)}
      {/* 金丝箍 */}
      <rect x="12" y="27.4" width="3.4" height="9.2" rx="1.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.7"/>
      <rect x="50" y="27.4" width="3.4" height="9.2" rx="1.4" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.7"/>
    </g>
    {/* 流苏 */}
    <path d="M50.5 21c3-2 6-1.5 7 1M51 24.5c3-1 5.5 0 6.5 2" stroke="#c0392b" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
  </>),
  v_mask: (<>
    {sh(15, 58)}
    {/* 头巾 */}
    <path d="M18 10h28v14l-5.5 26h-17L18 24z" fill="url(#iaGoldR)" stroke="#6e4a0c" strokeWidth="1.3"/>
    {/* 青金条纹 */}
    <path d="M18 15.5h28M18 20.5h28M18 25.5h28" stroke="url(#iaLapis)" strokeWidth="2.6"/>
    {/* 脸 */}
    <path d="M25 24h14v12l-3.5 10h-7L25 36z" fill="#e8bd52" stroke="#a3741a" strokeWidth="0.9"/>
    {/* 眉眼 */}
    <rect x="27" y="29" width="4" height="1.8" rx="0.9" fill="#16303e"/>
    <rect x="34" y="29" width="4" height="1.8" rx="0.9" fill="#16303e"/>
    <path d="M30.5 31v4l1.5 1.5" stroke="#a3741a" strokeWidth="1" fill="none"/>
    {/* 假胡须 */}
    <path d="M31 46h2l1 6h-4z" fill="url(#iaLapis)" stroke="#0f2c46" strokeWidth="0.7"/>
    {/* 高光 */}
    <path d="M21 12.6h12" stroke="#fff3c2" strokeWidth="1.6" strokeLinecap="round" opacity="0.9"/>
  </>),
  // ===== 红（巨型红货） =====
  v_tank: (<>
    {sh(21, 55)}
    {/* 履带 */}
    <rect x="9" y="36" width="46" height="13" rx="6.5" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1.3"/>
    {[18, 28, 38, 48].map((x) => <circle key={x} cx={x} cy="42.5" r="3.4" fill="#4a3319" stroke="#7a5a30" strokeWidth="0.9" />)}
    {/* 车体 */}
    <path d="M14 36v-6a4 4 0 0 1 4-4h24a6 6 0 0 1 6 6v4z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.2"/>
    {/* 炮塔 */}
    <path d="M22 26v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.1"/>
    {/* 炮管 */}
    <rect x="38" y="21.5" width="17" height="4" rx="2" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.9"/>
    <circle cx="26" cy="22" r="1.8" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.5"/>
    <path d="M17 28.4h14" stroke="#fff3c2" strokeWidth="1.5" strokeLinecap="round" opacity="0.9"/>
  </>),
  v_engine: (<>
    {sh(20, 57)}
    {/* 燃烧室 */}
    <path d="M13 25h25l11 6.5v9L38 47H13z" fill="url(#iaSteel)" stroke="#22262c" strokeWidth="1.3"/>
    {/* 加强筋 */}
    <path d="M21 25v22M29 25v22M37 27.5v18" stroke="#39424c" strokeWidth="1.8"/>
    <path d="M15 26.6h20" stroke="#aeb9c4" strokeWidth="1.4" strokeLinecap="round" opacity="0.7"/>
    {/* 进气口 */}
    <ellipse cx="13" cy="36" rx="5" ry="11" fill="url(#iaIron)" stroke="#14171c" strokeWidth="1.2"/>
    <ellipse cx="13" cy="36" rx="2.2" ry="6.5" fill="#0e1013"/>
    {/* 尾喷口 */}
    <path d="M49 31.5l6-3v15l-6-3z" fill="url(#iaIron)" stroke="#14171c" strokeWidth="1.1"/>
    <ellipse cx="55" cy="36" rx="2.6" ry="6.8" fill="url(#iaGlowO)"/>
    <ellipse cx="55" cy="36" rx="1.1" ry="3.4" fill="#ffe9bd"/>
    {/* 顶部管路 */}
    <rect x="24" y="17" width="11" height="7" rx="2.2" fill="url(#iaSteel)" stroke="#22262c" strokeWidth="1"/>
    <path d="M26 17v-3h7v3" fill="none" stroke="#565e68" strokeWidth="2"/>
  </>),
  v_reactor: (<>
    {sh(15, 58)}
    <rect x="17" y="13" width="30" height="41" rx="5" fill="url(#iaSteel)" stroke="#22262c" strokeWidth="1.4"/>
    <path d="M17 18a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v4H17z" fill="#6e7887" opacity="0.9"/>
    <path d="M20.5 14.6h15" stroke="#aeb9c4" strokeWidth="1.4" strokeLinecap="round" opacity="0.8"/>
    {/* 散热片 */}
    <path d="M17 26h30M17 31h30" stroke="#2c3138" strokeWidth="1.6" opacity="0.8"/>
    {/* 辐射标志 */}
    <circle cx="32" cy="40" r="10.5" fill="#e8c93a" stroke="#22262c" strokeWidth="1.2"/>
    <path d="M32 40l-3.6-6.2a4.2 4.2 0 0 1 7.2 0zM32 40l7 .8a4.2 4.2 0 0 1-3.6 6.4zM32 40l-3.4 6.8a4.2 4.2 0 0 1-3.6-6z" fill="#1c1f24"/>
    <circle cx="32" cy="40" r="2" fill="#1c1f24"/>
    <circle cx="32" cy="40" r="10.5" fill="none" stroke="#f8ec9a" strokeWidth="0.8" opacity="0.6"/>
  </>),
  v_bell: (<>
    {sh(16, 57)}
    {/* 钟钮 */}
    <path d="M28 9a4 4 0 0 1 8 0v4h-8z" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1.1"/>
    {/* 钟体 */}
    <path d="M32 12c10 0 15.5 8 15.5 18v10l5.5 8H11l5.5-8V30c0-10 5.5-18 15.5-18z" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1.4"/>
    {/* 弦纹 */}
    <path d="M18 34h28M16.5 40h31" stroke="#5e3a1a" strokeWidth="1.8" opacity="0.75"/>
    {/* 铜绿 */}
    <path d="M20 26c-1 5-0.5 9 1 13" stroke="#5e8a6a" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6"/>
    {/* 高光 */}
    <path d="M22.5 26c0-7 3.5-11.5 8.8-13" fill="none" stroke="#f2cf9e" strokeWidth="2.6" strokeLinecap="round" opacity="0.9"/>
    {/* 钟锤 */}
    <circle cx="32" cy="52" r="3.8" fill="url(#iaIron)" stroke="#14171c" strokeWidth="1"/>
  </>),
  v_warrior: (<>
    {sh(15, 57)}
    {/* 头 */}
    <circle cx="32" cy="16" r="7.4" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1.2"/>
    {/* 头盔 */}
    <path d="M24.5 14a7.6 7.6 0 0 1 15 0v3.5h-15z" fill="#6e4620" stroke="#4a2c12" strokeWidth="0.9"/>
    <path d="M32 5.5v4" stroke="#8a5a2a" strokeWidth="2.4" strokeLinecap="round"/>
    {/* 面部 */}
    <rect x="28" y="15.5" width="2.6" height="1.6" fill="#2c1a0c"/>
    <rect x="33.4" y="15.5" width="2.6" height="1.6" fill="#2c1a0c"/>
    {/* 铠甲 */}
    <path d="M21 26h22l3 12-4.5 14h-19L18 38z" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1.2"/>
    {/* 甲片 */}
    <path d="M25.5 29v19M32 29v20M38.5 29v19M21.5 34h21M23 40h18" stroke="#5e3a1a" strokeWidth="1.3" opacity="0.8"/>
    {/* 铜绿斑 */}
    <path d="M24 43c2 1.5 2.5 4 1.5 6" stroke="#5e8a6a" strokeWidth="1.6" fill="none" opacity="0.7" strokeLinecap="round"/>
    {/* 高光 */}
    <path d="M24 28.5l1.5 8" stroke="#f2cf9e" strokeWidth="1.8" strokeLinecap="round" opacity="0.8"/>
  </>),
  v_cannon: (<>
    {sh(21, 57)}
    {/* 木轮 */}
    <circle cx="19" cy="48" r="7.5" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.2"/>
    <path d="M19 41.5v13M12.5 48h13" stroke="#3d2712" strokeWidth="1.1"/>
    <circle cx="19" cy="48" r="2.2" fill="#3d2712"/>
    <circle cx="41" cy="48" r="7.5" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.2"/>
    <path d="M41 41.5v13M34.5 48h13" stroke="#3d2712" strokeWidth="1.1"/>
    <circle cx="41" cy="48" r="2.2" fill="#3d2712"/>
    {/* 炮身 */}
    <path d="M7 27h33l14 5v8l-14 5H7z" fill="url(#iaRust)" stroke="#33210f" strokeWidth="1.3"/>
    {/* 炮箍 */}
    <path d="M16 27v18M30 27.8v16.4" stroke="#3a3f46" strokeWidth="2.6"/>
    <path d="M16 27v4M30 27.8v4" stroke="#6e7883" strokeWidth="1" opacity="0.8"/>
    {/* 炮口与尾钮 */}
    <ellipse cx="54" cy="36" rx="2.8" ry="6" fill="#241a10" stroke="#14100a" strokeWidth="1"/>
    <circle cx="7" cy="36" r="4" fill="url(#iaRust)" stroke="#33210f" strokeWidth="1"/>
    {/* 锈痕 */}
    <path d="M20 32c4-1.5 8-1 11 1.5" stroke="#8a5a30" strokeWidth="1.4" fill="none" opacity="0.8"/>
  </>),
  v_piano: (<>
    {sh(20, 58, 3, 0.26)}
    {/* 鎏金琴腿 */}
    <path d="M15 47v7M31 49v7M45 42v8" stroke="url(#iaGoldV)" strokeWidth="3" strokeLinecap="round"/>
    {/* 漆面琴身 */}
    <path d="M9 21c14-6.5 31-6.5 37 1.5 5 6.5 2 14-6.5 16L16 47c-6 2-8.5-2-8.5-8V25a4 4 0 0 1 1.5-4z" fill="url(#iaObsidian)" stroke="#05070a" strokeWidth="1.4"/>
    {/* 鎏金边 */}
    <path d="M13 23.5c12-5 26-5 31.5 1" fill="none" stroke="url(#iaGoldV)" strokeWidth="2.6" strokeLinecap="round"/>
    {/* 漆面反光 */}
    <path d="M12 30c8-5 20-6.5 27-4" fill="none" stroke="#7d8894" strokeWidth="1.8" strokeLinecap="round" opacity="0.55"/>
    {/* 键盘 */}
    <rect x="11" y="37" width="23" height="8" rx="1.4" fill="url(#iaIvory)" stroke="#8a7a58" strokeWidth="0.9"/>
    {[15.5, 19.5, 23.5, 27.5].map((x) => <rect key={x} x={x} y="37" width="2.2" height="4.8" fill="#10131a" />)}
  </>),
  v_sarc: (<>
    {sh(15, 59)}
    <path d="M23 7h18l8 11v33l-6.5 7h-21L15 51V18z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.4"/>
    <path d="M23 7h18l8 11H15z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1"/>
    {/* 头饰条纹 */}
    <path d="M18 22h28M19 27h26" stroke="url(#iaLapis)" strokeWidth="2.4"/>
    {/* 脸 */}
    <circle cx="32" cy="26" r="6.4" fill="#f0c75e" stroke="#a3741a" strokeWidth="1"/>
    <rect x="28.6" y="23.5" width="2.6" height="1.7" fill="#16303e"/>
    <rect x="32.8" y="23.5" width="2.6" height="1.7" fill="#16303e"/>
    <path d="M30.5 30.5h3" stroke="#a3741a" strokeWidth="0.9"/>
    {/* 铭文 */}
    <path d="M24 36h16M24 41h16M24 46h16M24 51h16" stroke="#a3741a" strokeWidth="1.5"/>
    <path d="M32 31v4" stroke="#a3741a" strokeWidth="1.4"/>
    {/* 圣甲虫饰 */}
    <ellipse cx="32" cy="55" rx="3" ry="2" fill="url(#iaGemG)" stroke="#12512c" strokeWidth="0.6"/>
    {/* 高光 */}
    <path d="M19 10.5l8-1.6" stroke="#fff6cf" strokeWidth="1.8" strokeLinecap="round" opacity="0.9"/>
  </>),
  v_sat: (<>
    {sh(20, 58, 3, 0.2)}
    {/* 太阳能板 */}
    <rect x="3" y="25" width="18" height="13" rx="1.6" fill="url(#iaLapis)" stroke="#0f2c46" strokeWidth="1.2"/>
    <rect x="43" y="25" width="18" height="13" rx="1.6" fill="url(#iaLapis)" stroke="#0f2c46" strokeWidth="1.2"/>
    <path d="M9 25.8v11.4M15 25.8v11.4M49 25.8v11.4M55 25.8v11.4" stroke="#68a8d8" strokeWidth="1.1"/>
    <path d="M3 31.5h18M43 31.5h18" stroke="#68a8d8" strokeWidth="1.1"/>
    <path d="M5 27.2h8M45 27.2h8" stroke="#c9e6f8" strokeWidth="1.4" strokeLinecap="round" opacity="0.85"/>
    {/* 主体 */}
    <rect x="23" y="23" width="18" height="18" rx="2.4" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="1.2"/>
    <path d="M23 27.5h18" stroke="#8a929c" strokeWidth="1"/>
    {/* 光学窗 */}
    <circle cx="32" cy="33" r="4.4" fill="url(#iaLens)" stroke="#0e2531" strokeWidth="1"/>
    <circle cx="30.6" cy="31.6" r="1.3" fill="#eaf8ff"/>
    {/* 天线 */}
    <path d="M32 41v8" stroke="#8a929c" strokeWidth="2.2"/>
    <circle cx="32" cy="52" r="3.2" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.9"/>
    <circle cx="25" cy="25.4" r="1.4" fill="url(#iaGemR)"/>
  </>),
  // ===== Boss 专属红 =====
  v_core: (<>
    {sh(17, 58, 3, 0.24)}
    {/* 光晕 */}
    <circle cx="32" cy="32" r="24" fill="#f28c1e" opacity="0.12"/>
    {/* 外环 */}
    <circle cx="32" cy="32" r="20" fill="url(#iaIron)" stroke="#0e1013" strokeWidth="1.6"/>
    <circle cx="32" cy="32" r="20" fill="none" stroke="#525a64" strokeWidth="0.9" opacity="0.7"/>
    {/* 固定爪 */}
    {[0, 90, 180, 270].map((a) => (
      <rect key={a} x="29" y="8.5" width="6" height="7.5" rx="1.6" fill="url(#iaSteel)" stroke="#14171c" strokeWidth="0.9" transform={`rotate(${a} 32 32)`} />
    ))}
    {/* 内环 */}
    <circle cx="32" cy="32" r="13" fill="#15181d" stroke="#333a42" strokeWidth="1.2"/>
    {/* 核心 */}
    <circle cx="32" cy="32" r="8.4" fill="url(#iaGlowO)"/>
    <circle cx="32" cy="32" r="4" fill="#ffe9bd"/>
    <circle cx="32" cy="32" r="1.8" fill="#fffdf4"/>
    {/* 能量纹 */}
    {[30, 150, 270].map((a) => (
      <path key={a} d="M32 19.5v4" stroke="#f2a54a" strokeWidth="1.4" opacity="0.85" transform={`rotate(${a} 32 32)`} />
    ))}
  </>),
  v_blueprint: (<>
    {sh(17, 58)}
    <rect x="13" y="10" width="38" height="44" rx="2.6" fill="#24507e" stroke="#0f2c46" strokeWidth="1.3"/>
    <rect x="13" y="10" width="38" height="44" rx="2.6" fill="url(#iaLapis)" opacity="0.5"/>
    {/* 折角 */}
    <path d="M43 10l8 8h-8z" fill="#4d8fd1" stroke="#0f2c46" strokeWidth="0.9"/>
    {/* 边框线 */}
    <path d="M19 16h26M19 48h26M19 16v32M45 16v32" stroke="#4d8fd1" strokeWidth="0.7" opacity="0.6"/>
    {/* 发射塔图 */}
    <path d="M26 45V30l6-9 6 9v15z" fill="none" stroke="#c9e6f8" strokeWidth="1.6"/>
    <path d="M29 21l3-5 3 5M36 33h6M36 38h6M26 45h20" stroke="#c9e6f8" strokeWidth="1.2"/>
    <path d="M29 33h-3M29 38h-3" stroke="#9fd0f0" strokeWidth="1"/>
    {/* 标题栏 */}
    <path d="M18 13.6h12" stroke="#eaf6ff" strokeWidth="1.8" opacity="0.9"/>
  </>),
  v_scepter: (<>
    {sh(12, 58, 3, 0.22)}
    {/* 杖身 */}
    <rect x="29" y="20" width="6" height="31" rx="3" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.1"/>
    <path d="M29 27h6M29 40h6" stroke="#a3741a" strokeWidth="1.2"/>
    {/* 爪托 */}
    <path d="M23 23l-4.5 5M41 23l4.5 5" stroke="url(#iaGoldV)" strokeWidth="2.8" strokeLinecap="round"/>
    {/* 顶珠 */}
    <circle cx="32" cy="14" r="8.2" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.2"/>
    <circle cx="32" cy="14" r="4.2" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.9"/>
    <circle cx="30.4" cy="12.2" r="1.3" fill="#ffb3b8"/>
    {/* 底饰 */}
    <rect x="26.5" y="50" width="11" height="5.5" rx="2.2" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
  </>),
  v_sharktooth: (<>
    {sh(15, 58, 3, 0.2)}
    {/* 皮绳 */}
    <path d="M13 10c6 17 32 17 38 0" fill="none" stroke="#6e4a2c" strokeWidth="2.4"/>
    {/* 红珠 */}
    {[19, 26, 38, 45].map((x, i) => (
      <circle key={x} cx={x} cy={[21.5, 25, 25, 21.5][i]} r="2.4" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.7" />
    ))}
    {/* 主牙 */}
    <path d="M28 27c-2 10.5 0 20.5 6.5 27 3-8.5 3-18.5-1-27z" fill="url(#iaIvory)" stroke="#8a7a58" strokeWidth="1.1"/>
    <path d="M30.5 30c-1 7 0 14 3 19" fill="none" stroke="#c8b89a" strokeWidth="1.3" opacity="0.9"/>
    {/* 侧牙 */}
    <path d="M22 25c-1.5 6-0.5 11.5 3 16 1.5-5.5 1-11-1-16z" fill="url(#iaIvory)" stroke="#8a7a58" strokeWidth="0.9"/>
    <path d="M40 25c1.5 6 0.5 11.5-3 16-1.5-5.5-1-11 1-16z" fill="url(#iaIvory)" stroke="#8a7a58" strokeWidth="0.9"/>
  </>),
  v_wolfcamo: (<>
    {sh(17, 56, 3, 0.2)}
    {/* 布料 */}
    <path d="M13 15h38v33c-6 3.5-12-2-19 1s-13-3.5-19-1z" fill="url(#iaCamo)" stroke="#7d8894" strokeWidth="1.3"/>
    {/* 迷彩斑块 */}
    <path d="M13 25c8-6 12 2.5 20-3s12 3 18-2v-5H13z" fill="#b6c1ca" opacity="0.9"/>
    <path d="M13 38c7-5 14 2.5 22-3 6.5-4.5 10 1 16-2v15.5c-6 3-11.5-2-18.5 1S20 46 13 48.5z" fill="#93a1ad" opacity="0.9"/>
    <path d="M20 45c6-4 12 2 18-2" fill="none" stroke="#6b7885" strokeWidth="1.8"/>
    {/* 狼爪标 */}
    <path d="M41 19.5l4-3.5 3.5 4-4 2.5z" fill="#f4f7f9" stroke="#aeb9c2" strokeWidth="0.7"/>
    {/* 折痕 */}
    <path d="M17 17v28" stroke="#ffffff" strokeWidth="1.6" opacity="0.55"/>
    <path d="M46 16.5v6" stroke="#ffffff" strokeWidth="1.2" opacity="0.5"/>
  </>),
  // ===== 战役章节纪念 =====
  g_c1l1: (<>
    {sh(19, 56)}
    {/* 折叠地图 */}
    <path d="M11 14l14-3 14 3 14-3v39l-14 3-14-3-14 3z" fill="url(#iaPaper)" stroke="#9a8a64" strokeWidth="1.2"/>
    <path d="M25 11v39M39 14v39" stroke="#b8a878" strokeWidth="1.1"/>
    {/* 地形线 */}
    <path d="M14 22c6-3 10 2 16-1M28 41c6-4 12 1 18-3" stroke="#a89468" strokeWidth="1.2" fill="none"/>
    {/* 布防路线 */}
    <path d="M17 42c6-10 12-4 18-12s8 2 12-4" fill="none" stroke="#b03024" strokeWidth="1.8" strokeDasharray="4 3"/>
    {/* 目标点 */}
    <circle cx="45" cy="22" r="3.4" fill="none" stroke="#b03024" strokeWidth="1.4"/>
    <path d="M43.4 20.4l3.2 3.2M46.6 20.4l-3.2 3.2" stroke="#b03024" strokeWidth="1.4"/>
    <path d="M14.5 17.5h8" stroke="#6e5a3a" strokeWidth="2.2"/>
  </>),
  g_c1l2: (<>
    {sh(15, 58)}
    {/* 夹板 */}
    <rect x="17" y="10" width="30" height="44" rx="3" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.2"/>
    {/* 纸 */}
    <rect x="21" y="15" width="22" height="35" rx="1.4" fill="url(#iaPaper)" stroke="#b8a878" strokeWidth="0.8"/>
    {/* 金属夹 */}
    <rect x="26" y="7.5" width="12" height="7" rx="2.6" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="1"/>
    <circle cx="32" cy="10.5" r="1.8" fill="#565e68"/>
    {/* 记录 */}
    <path d="M25 21h14M25 26h14M25 31h9" stroke="#8a8578" strokeWidth="1.6"/>
    {/* 验收勾 */}
    <path d="M25 40.5l4 4 8.5-8.5" fill="none" stroke="#b03024" strokeWidth="2.2" strokeLinecap="round"/>
    {/* 雷管 */}
    <rect x="36" y="33" width="5" height="10" rx="1.6" fill="url(#iaRedSilk)" stroke="#5e150d" strokeWidth="0.7" transform="rotate(14 38.5 38)"/>
  </>),
  g_c1l3: (<>
    {sh(16, 57)}
    {/* 交叉短刃 */}
    <path d="M18 14l27 27" stroke="url(#iaWood)" strokeWidth="4.6" strokeLinecap="round"/>
    <path d="M46 14L19 41" stroke="url(#iaWood)" strokeWidth="4.6" strokeLinecap="round"/>
    <path d="M14 10l10-2.5L26.5 18z" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="1"/>
    <path d="M50 10L40 7.5 37.5 18z" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="1"/>
    <path d="M16.5 12.5l5-1.2" stroke="#f7fafc" strokeWidth="1.1" opacity="0.85"/>
    {/* 爪痕徽记 */}
    <circle cx="32" cy="28" r="7" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.1"/>
    <path d="M28 25.5l2 2.5M32 24.5v3M36 25.5l-2 2.5" stroke="#7a1420" strokeWidth="1.8" strokeLinecap="round"/>
    {/* 铭牌 */}
    <rect x="14" y="44" width="36" height="8.5" rx="2.2" fill="url(#iaIron)" stroke="#14171c" strokeWidth="1.1"/>
    <path d="M20 48.5h24" stroke="#8a929c" strokeWidth="1.4" opacity="0.9"/>
  </>),
  g_c2l1: (<>
    {sh(15, 58)}
    {/* 皮面 */}
    <rect x="17" y="9" width="30" height="46" rx="3" fill="url(#iaLeather)" stroke="#241510" strokeWidth="1.3"/>
    {/* 书脊 */}
    <rect x="17" y="9" width="8.5" height="46" rx="3" fill="#332014" stroke="#241510" strokeWidth="1"/>
    <path d="M21.5 12.5v39" stroke="#1d110a" strokeWidth="1.2" opacity="0.8"/>
    {/* 标签 */}
    <rect x="29" y="16" width="13" height="9" rx="1" fill="url(#iaPaper)" stroke="#b8a878" strokeWidth="0.7"/>
    <path d="M31 19.5h9M31 22.2h6" stroke="#8a744a" strokeWidth="1.1"/>
    {/* 压印 */}
    <path d="M29 34h13M29 39h13M29 44h9" stroke="#5a3c2a" strokeWidth="1.5"/>
    {/* 铜包角 */}
    <path d="M17 12a3 3 0 0 1 3-3h3.5v3.5zM43.5 9H47a3 3 0 0 1 0 3h-3.5z" fill="url(#iaGoldV)" opacity="0.9"/>
    {/* 火漆 */}
    <circle cx="40" cy="49" r="4.2" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.8"/>
    <circle cx="38.6" cy="47.6" r="1.2" fill="#ffb3b8" opacity="0.85"/>
  </>),
  g_c2l2: (<>
    {sh(20, 56)}
    {/* 档案盒 */}
    <rect x="11" y="17" width="42" height="34" rx="3" fill="#5e5648" stroke="#33301f" strokeWidth="1.3"/>
    <rect x="11" y="17" width="42" height="34" rx="3" fill="url(#iaIron)" opacity="0.3"/>
    {/* 盒盖 */}
    <path d="M11 20a3 3 0 0 1 3-3h36a3 3 0 0 1 3 3v9H11z" fill="#6e6656" stroke="#33301f" strokeWidth="1.1"/>
    <rect x="26" y="21.5" width="12" height="3.8" rx="1.9" fill="#3d382c"/>
    <path d="M15 19.2h20" stroke="#9a927e" strokeWidth="1.4" strokeLinecap="round" opacity="0.8"/>
    {/* 封条 */}
    <rect x="11" y="33" width="42" height="6.5" fill="url(#iaPaper)" stroke="#b8a878" strokeWidth="0.7"/>
    <path d="M15 36.2h16" stroke="#8a744a" strokeWidth="1.4"/>
    {/* 火漆 */}
    <circle cx="44" cy="36.2" r="5" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.9"/>
    <circle cx="42.3" cy="34.5" r="1.4" fill="#ffb3b8" opacity="0.85"/>
    {/* 火箭签 */}
    <path d="M20 45.5v-3.5l2-2.5 2 2.5v3.5z" fill="none" stroke="#c9b888" strokeWidth="1.2"/>
  </>),
  g_c2l3: (<>
    {sh(15, 56)}
    {/* 挂环 */}
    <path d="M22 13l10 7 10-7" fill="none" stroke="url(#iaSteel)" strokeWidth="3.2" strokeLinecap="round"/>
    {/* 章体 */}
    <circle cx="32" cy="35" r="15" fill="url(#iaSilver)" stroke="#4a525c" strokeWidth="1.3"/>
    <circle cx="32" cy="35" r="10.6" fill="url(#iaSteel)" stroke="#39424c" strokeWidth="1"/>
    {/* 五角星 */}
    <path d="M32 26.5l2.6 5.3 5.8.9-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.9z" fill="url(#iaSilver)" stroke="#333a42" strokeWidth="0.8"/>
    <circle cx="32" cy="35" r="13" fill="none" stroke="#7d8894" strokeWidth="0.8" opacity="0.7"/>
    {/* 高光 */}
    <path d="M23.5 26a13.5 13.5 0 0 1 7.6-4.4" stroke="#f7fafc" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.85"/>
  </>),
  g_c3l1: (<>
    {sh(17, 56)}
    {[22, 28, 34, 40].map((y) => (<g key={y}>
      <rect x="11" y={y} width="7" height="2.8" rx="1" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.5"/>
      <rect x="46" y={y} width="7" height="2.8" rx="1" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.5"/>
    </g>))}
    {[22, 28, 34, 40].map((x) => (<g key={x}>
      <rect x={x} y="11" width="2.8" height="7" rx="1" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.5"/>
      <rect x={x} y="46" width="2.8" height="7" rx="1" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.5"/>
    </g>))}
    {/* 基板 */}
    <rect x="17" y="17" width="30" height="30" rx="3" fill="#1d3d5c" stroke="#0d2033" strokeWidth="1.4"/>
    {/* 雷达屏 */}
    <circle cx="32" cy="32" r="8.5" fill="url(#iaLens)" stroke="#0e2531" strokeWidth="1"/>
    <path d="M32 32l6-6" stroke="#d9f2fb" strokeWidth="1.4"/>
    <path d="M32 25.5a6.5 6.5 0 0 1 6.5 6.5" fill="none" stroke="#a8e6f8" strokeWidth="1" opacity="0.9"/>
    <circle cx="32" cy="32" r="1.5" fill="#eaf8ff"/>
    <circle cx="37.6" cy="27.8" r="1.1" fill="#5ff0a0"/>
  </>),
  g_c3l2: (<>
    {sh(15, 57)}
    <rect x="16" y="11" width="32" height="42" rx="2.6" fill="url(#iaCamo)" stroke="#7d8894" strokeWidth="1.2"/>
    {/* 瞄准分划 */}
    <circle cx="32" cy="30" r="11" fill="none" stroke="#4a5560" strokeWidth="1.6"/>
    <circle cx="32" cy="30" r="5.5" fill="none" stroke="#4a5560" strokeWidth="1.1"/>
    <path d="M32 15.5v7.5M32 37v7.5M17.5 30h7.5M39 30h7.5" stroke="#4a5560" strokeWidth="1.4"/>
    <circle cx="32" cy="30" r="1.6" fill="url(#iaGemR)"/>
    {/* 命中记录 */}
    <path d="M21 44.5l2 2 3.5-3.5M21 49.5l2 2 3.5-3.5" fill="none" stroke="#8a1f1f" strokeWidth="1.4" strokeLinecap="round"/>
    <path d="M29 46h13M29 51h9" stroke="#8a98a3" strokeWidth="1.4"/>
    <path d="M19 13.6h12" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7"/>
  </>),
  g_c3l3: (<>
    {sh(19, 54)}
    {/* 机身 */}
    <rect x="12" y="23" width="40" height="19" rx="8" fill="url(#iaSteel)" stroke="#14171c" strokeWidth="1.4"/>
    <rect x="27" y="26.5" width="10" height="12" rx="2.4" fill="url(#iaIron)" stroke="#101318" strokeWidth="1"/>
    {/* 目镜 */}
    <circle cx="21" cy="32.5" r="6.4" fill="url(#iaLens)" stroke="#0e2531" strokeWidth="1.2"/>
    <circle cx="19.3" cy="30.5" r="1.9" fill="#eaf8ff" opacity="0.95"/>
    {/* 激光窗 */}
    <circle cx="43" cy="32.5" r="5" fill="#1c2126" stroke="#0e1013" strokeWidth="1.2"/>
    <circle cx="43" cy="32.5" r="2.2" fill="url(#iaGemR)"/>
    <circle cx="43" cy="32.5" r="0.8" fill="#ffd9de"/>
    {/* 挂带 */}
    <path d="M32 23v-6" stroke="#3c434c" strokeWidth="3"/>
    <path d="M16 25.4h14" stroke="#aeb9c4" strokeWidth="1.5" strokeLinecap="round" opacity="0.8"/>
  </>),
  g_c4l1: (<>
    {sh(13, 58, 3, 0.22)}
    {/* 安卡符 */}
    <path d="M32 8a7 7 0 0 1 7 7c0 5-4.5 8-7 9-2.5-1-7-4-7-9a7 7 0 0 1 7-7z" fill="none" stroke="url(#iaGoldV)" strokeWidth="4.6"/>
    <path d="M32 24.5V51M22 31h20" stroke="url(#iaGoldV)" strokeWidth="5" strokeLinecap="round"/>
    {/* 嵌宝石 */}
    <circle cx="32" cy="31" r="2.8" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="0.8"/>
    <circle cx="32" cy="15" r="2" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.6"/>
    {/* 底饰 */}
    <rect x="27" y="50" width="10" height="4.5" rx="1.8" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.9"/>
    <path d="M27.5 10.5a6 6 0 0 1 3.6-1.8" stroke="#fff6cf" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.9"/>
  </>),
  g_c4l2: (<>
    {sh(16, 58)}
    <path d="M17 13h30l4.5 14-8.5 25H21l-8.5-25z" fill="url(#iaPorce)" stroke="#3a2456" strokeWidth="1.3"/>
    {/* 额饰 */}
    <path d="M21 21h22l2 7H19z" fill="#5d4385" opacity="0.85"/>
    <path d="M21 21h22" stroke="#b99fe0" strokeWidth="1.2" opacity="0.8"/>
    {/* 宝石眼 */}
    <circle cx="26" cy="32" r="3.6" fill="url(#iaGemC)" stroke="#4e8aa8" strokeWidth="0.8"/>
    <circle cx="38" cy="32" r="3.6" fill="url(#iaGemC)" stroke="#4e8aa8" strokeWidth="0.8"/>
    <circle cx="24.8" cy="30.8" r="1.1" fill="#ffffff"/>
    <circle cx="36.8" cy="30.8" r="1.1" fill="#ffffff"/>
    {/* 鼻与口 */}
    <path d="M29 40h6l-3 6.5z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    <path d="M27 50h10" stroke="#3a2456" strokeWidth="1.8"/>
    <path d="M20 15.6h12" stroke="#e4d6f6" strokeWidth="1.6" strokeLinecap="round" opacity="0.85"/>
  </>),
  g_c4l3: (<>
    {sh(12, 58, 3, 0.22)}
    {/* 杖身 */}
    <rect x="29" y="16" width="6" height="34" rx="3" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.1"/>
    <path d="M29 24h6M29 33h6M29 42h6" stroke="#a3741a" strokeWidth="1.1"/>
    {/* 顶钻 */}
    <path d="M32 3.5l7.5 8.5L32 20.5 24.5 12z" fill="url(#iaGemC)" stroke="#4e8aa8" strokeWidth="1.1"/>
    <path d="M24.5 12h15M32 3.5v17" stroke="#eafcff" strokeWidth="0.9" opacity="0.9"/>
    {/* 环饰 */}
    <path d="M22 25.5c4 4.5 16 4.5 20 0" fill="none" stroke="url(#iaGoldR)" strokeWidth="3"/>
    {/* 底 */}
    <rect x="26.5" y="50" width="11" height="5" rx="2" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="0.9"/>
    {/* 星光 */}
    <path d="M44.5 5.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffffff"/>
  </>),
  // ===== 常驻 Boss 红 =====
  c_claw: (<>
    {sh(16, 59)}
    {/* 盾 */}
    <path d="M32 6l19 8v14.5c0 14.5-8.5 23-19 27.5-10.5-4.5-19-13-19-27.5V14z" fill="url(#iaIron)" stroke="#0e1013" strokeWidth="1.6"/>
    <path d="M32 6l19 8v14.5c0 14.5-8.5 23-19 27.5-10.5-4.5-19-13-19-27.5V14z" fill="none" stroke="#525a64" strokeWidth="0.9" opacity="0.6"/>
    {/* 爪痕 */}
    <path d="M23 21l8.5 8.5M32 19.5V31M41 21l-8.5 8.5" stroke="url(#iaGemR)" strokeWidth="3.6" strokeLinecap="round"/>
    <path d="M23 21l8.5 8.5M32 19.5V31M41 21l-8.5 8.5" stroke="#ff8a92" strokeWidth="1.2" strokeLinecap="round" opacity="0.6"/>
    {/* 铆接线 */}
    <path d="M25 41l7-5.5 7 5.5" fill="none" stroke="#7d8894" strokeWidth="2.2"/>
    {/* 高光 */}
    <path d="M17.5 15.5l13-5.8" stroke="#8d97a2" strokeWidth="1.6" strokeLinecap="round" opacity="0.75"/>
  </>),
  c_keys: (<>
    {sh(16, 57, 3, 0.22)}
    {/* 钥匙圈 */}
    <circle cx="26" cy="15" r="7.5" fill="none" stroke="url(#iaGoldV)" strokeWidth="3.4"/>
    <path d="M21.5 9.8a7.5 7.5 0 0 1 5-2.4" stroke="#fff3c2" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.9"/>
    {/* 金钥匙 */}
    <path d="M30 21l17 17M40 31l5-5M44 35l5-5" stroke="url(#iaGoldV)" strokeWidth="4" strokeLinecap="round" fill="none"/>
    <circle cx="28" cy="19" r="4.6" fill="none" stroke="url(#iaGoldV)" strokeWidth="3.2"/>
    {/* 银钥匙 */}
    <path d="M22 22l-12 12M15 29l-4 4M18 32l-4 4" stroke="url(#iaSilver)" strokeWidth="3.6" strokeLinecap="round" fill="none"/>
    <circle cx="24" cy="20" r="4" fill="none" stroke="url(#iaSilver)" strokeWidth="3"/>
    {/* 红绳牌 */}
    <rect x="38" y="44" width="12" height="8" rx="2" fill="url(#iaRedSilk)" stroke="#5e150d" strokeWidth="1" transform="rotate(-8 44 48)"/>
    <circle cx="41" cy="47" r="1.1" fill="#f8ecd8"/>
  </>),
  c_wolf: (<>
    {sh(18, 54, 3, 0.2)}
    {/* 眼眶 */}
    <path d="M11 32c8.5-12.5 33.5-12.5 42 0-8.5 12.5-33.5 12.5-42 0z" fill="url(#iaCamo)" stroke="#7d8894" strokeWidth="1.3"/>
    {/* 虹膜 */}
    <circle cx="32" cy="32" r="9.5" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="1.2"/>
    {/* 竖瞳 */}
    <ellipse cx="32" cy="32" rx="2.4" ry="5.4" fill="#0a0d12"/>
    {/* 高光 */}
    <circle cx="28.8" cy="28.8" r="1.9" fill="#eaf8ff"/>
    <circle cx="35.5" cy="36" r="0.9" fill="#bdeaf8" opacity="0.9"/>
    {/* 白毛 */}
    <path d="M15 23l-5-4M49 23l5-4M13 30l-5-1M51 30l5-1" stroke="#aeb9c2" strokeWidth="2.2" strokeLinecap="round"/>
    <path d="M20 21c4-2.5 20-2.5 24 0" stroke="#f4f7f9" strokeWidth="1.4" fill="none" opacity="0.8"/>
  </>),
  c_scarab: (<>
    {sh(15, 57)}
    {/* 腿 */}
    <path d="M20 29l-8-6M19 37l-9 1M21 44l-7 7M44 29l8-6M45 37l9 1M43 44l7 7" stroke="url(#iaBronze)" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
    {/* 头 */}
    <circle cx="32" cy="18" r="6" fill="url(#iaBronze)" stroke="#4a2c12" strokeWidth="1.1"/>
    {/* 黄金鞘翅 */}
    <ellipse cx="32" cy="36" rx="12.5" ry="14.5" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1.4"/>
    <path d="M32 23.5V49" stroke="#a3741a" strokeWidth="1.6"/>
    <path d="M24 30c2-2.5 5-4 8-4s6 1.5 8 4" fill="none" stroke="#f8e29a" strokeWidth="1.1" opacity="0.85"/>
    <ellipse cx="26.5" cy="29" rx="2.6" ry="4.4" fill="#fff6cf" opacity="0.65" transform="rotate(-18 26.5 29)"/>
    {/* 头顶宝石 */}
    <circle cx="32" cy="11.5" r="3" fill="url(#iaGemR)" stroke="#5e0f18" strokeWidth="0.8"/>
    <circle cx="31" cy="10.4" r="0.9" fill="#ffb3b8"/>
  </>),
  // ===== 冰湖垂钓渔获 =====
  v_fish1: fishArt('url(#iaFishW)', '#9db4c0'),
  v_fish2: fishArt('url(#iaFishG)', '#4c7d5c'),
  v_fish3: fishArt('url(#iaFishB)', '#3a6a98'),
  v_fish4: fishArt('url(#iaFishP)', '#c99422'),
  v_fish5: fishArt('url(#iaFishR)', '#a02818'),
  // ===== 守夜人的口风琴 =====
  v_harmonica: (<>
    {sh(17, 48, 3, 0.26)}
    {/* 黑檀琴身 */}
    <rect x="8" y="24" width="48" height="16" rx="4" fill="url(#iaObsidian)" stroke="#05070a" strokeWidth="1.4"/>
    {/* 鎏金上下盖板 */}
    <path d="M8 28a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v2H8z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    <path d="M8 36h48v0a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    {/* 吹孔格 */}
    {[13, 19, 25, 31, 37, 43].map((x) => (
      <rect key={x} x={x} y="30" width="3.6" height="6" rx="1" fill="#c8cdd4" opacity="0.9"/>
    ))}
    {/* 刻印 */}
    <circle cx="51" cy="27" r="1.4" fill="#5e0f18" stroke="#f8e29a" strokeWidth="0.5"/>
    {/* 高光 */}
    <path d="M12 25.5h24" stroke="#fff3c2" strokeWidth="1.4" strokeLinecap="round" opacity="0.85"/>
  </>),
  // ===== 官方活动收集品（手绘藏品风） =====
  v_butterfly: (<>
    {sh(15, 55, 3, 0.22)}
    {/* 后翅 */}
    <ellipse cx="23" cy="41" rx="8.5" ry="6" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="1" transform="rotate(18 23 41)"/>
    <ellipse cx="41" cy="41" rx="8.5" ry="6" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="1" transform="rotate(-18 41 41)"/>
    {/* 前翅 */}
    <path d="M30 30C22 15 10 13 9 23.5c-1 8.5 8 14.5 21 12.5z" fill="url(#iaBflyC)" stroke="#1a6a9a" strokeWidth="1.2"/>
    <path d="M34 30C42 15 54 13 55 23.5c1 8.5-8 14.5-21 12.5z" fill="url(#iaBflyC)" stroke="#1a6a9a" strokeWidth="1.2"/>
    {/* 翅脉高光 */}
    <path d="M27 27c-5-5.5-11-7.5-15-5.5M37 27c5-5.5 11-7.5 15-5.5" stroke="#e8fbff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.85"/>
    {/* 翅斑 */}
    <circle cx="18" cy="24" r="2" fill="#e8fbff" opacity="0.9"/>
    <circle cx="46" cy="24" r="2" fill="#e8fbff" opacity="0.9"/>
    {/* 身体与触角 */}
    <ellipse cx="32" cy="34" rx="2.6" ry="9.5" fill="url(#iaObsidian)" stroke="#05070a" strokeWidth="0.8"/>
    <circle cx="32" cy="23.5" r="2.7" fill="url(#iaObsidian)" stroke="#05070a" strokeWidth="0.8"/>
    <path d="M30.4 21.6c-2-3.6-5-5.2-7.6-5.8M33.6 21.6c2-3.6 5-5.2 7.6-5.8" stroke="#0e1013" strokeWidth="1" fill="none" strokeLinecap="round"/>
    <circle cx="22.4" cy="15.4" r="1.1" fill="#56c8e8"/>
    <circle cx="41.6" cy="15.4" r="1.1" fill="#56c8e8"/>
  </>),
  v_butterfly_dazzle: (<>
    {sh(15, 55, 3, 0.22)}
    <ellipse cx="23" cy="41" rx="8.5" ry="6" fill="url(#iaBflyD)" stroke="#6a4a9a" strokeWidth="1" transform="rotate(18 23 41)"/>
    <ellipse cx="41" cy="41" rx="8.5" ry="6" fill="url(#iaBflyD)" stroke="#6a4a9a" strokeWidth="1" transform="rotate(-18 41 41)"/>
    <path d="M30 30C22 15 10 13 9 23.5c-1 8.5 8 14.5 21 12.5z" fill="url(#iaBflyD)" stroke="#7a5ab0" strokeWidth="1.2"/>
    <path d="M34 30C42 15 54 13 55 23.5c1 8.5-8 14.5-21 12.5z" fill="url(#iaBflyD)" stroke="#7a5ab0" strokeWidth="1.2"/>
    <path d="M27 27c-5-5.5-11-7.5-15-5.5M37 27c5-5.5 11-7.5 15-5.5" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.9"/>
    <ellipse cx="32" cy="34" rx="2.6" ry="9.5" fill="url(#iaObsidian)" stroke="#05070a" strokeWidth="0.8"/>
    <circle cx="32" cy="23.5" r="2.7" fill="url(#iaObsidian)" stroke="#05070a" strokeWidth="0.8"/>
    <path d="M30.4 21.6c-2-3.6-5-5.2-7.6-5.8M33.6 21.6c2-3.6 5-5.2 7.6-5.8" stroke="#0e1013" strokeWidth="1" fill="none" strokeLinecap="round"/>
    <circle cx="22.4" cy="15.4" r="1.1" fill="#ffd27a"/>
    <circle cx="41.6" cy="15.4" r="1.1" fill="#ffd27a"/>
    {/* 炫彩星闪 */}
    <path d="M50 8l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#ffffff"/>
    <path d="M12 9.5l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z" fill="#fff6cf" opacity="0.95"/>
  </>),
  ev_turingbrick: (<>
    {sh(17, 55)}
    {/* 顶部拼图凸榫 */}
    <path d="M26 19v-2.6a6 4.6 0 0 1 12 0V19z" fill="url(#iaObsidian)" stroke="#0a0d12" strokeWidth="1.2"/>
    {/* 砖体 */}
    <rect x="10" y="18" width="44" height="30" rx="3" fill="url(#iaObsidian)" stroke="#0a0d12" strokeWidth="1.5"/>
    {/* 电路走线 */}
    <path d="M26 30h-9M26 36h-9M38 30h9M38 36h9M17 30v-5.5h-4.5M17 36v5.5h-4.5M47 30v-5.5h4.5M47 36v5.5h4.5" stroke="#59f2e0" strokeWidth="1.1" fill="none" opacity="0.9"/>
    <circle cx="12.5" cy="24.5" r="1.5" fill="#59f2e0"/>
    <circle cx="12.5" cy="41.5" r="1.5" fill="#59f2e0"/>
    <circle cx="51.5" cy="24.5" r="1.5" fill="#59f2e0"/>
    <circle cx="51.5" cy="41.5" r="1.5" fill="#59f2e0"/>
    {/* 核心芯片 */}
    <rect x="26" y="26" width="12" height="14" rx="1.6" fill="url(#iaSteel)" stroke="#68d0f0" strokeWidth="1"/>
    <circle cx="30" cy="31" r="1.1" fill="#9fe8ff"/><circle cx="34" cy="31" r="1.1" fill="#9fe8ff"/>
    <circle cx="30" cy="35.5" r="1.1" fill="#9fe8ff"/><circle cx="34" cy="35.5" r="1.1" fill="#9fe8ff"/>
    {/* 边缘铆钉 */}
    <circle cx="14.5" cy="22.5" r="1.3" fill="url(#iaSilver)"/>
    <circle cx="49.5" cy="22.5" r="1.3" fill="url(#iaSilver)"/>
    <circle cx="14.5" cy="43.5" r="1.3" fill="url(#iaSilver)"/>
    <circle cx="49.5" cy="43.5" r="1.3" fill="url(#iaSilver)"/>
    {/* 高光 */}
    <path d="M13.5 20.5h28" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.3"/>
  </>),
  ev_actionbox: (<>
    {sh(19, 55)}
    {/* 顶部提手 */}
    <path d="M24 21.5a8 6.5 0 0 1 16 0" stroke="#333940" strokeWidth="2.6" fill="none"/>
    {/* 箱盖 */}
    <path d="M8 27a3 3 0 0 1 3-3h42a3 3 0 0 1 3 3v4H8z" fill="url(#iaIron)" stroke="#20242a" strokeWidth="1.2"/>
    {/* 箱体 */}
    <rect x="8" y="31" width="48" height="17" rx="2.4" fill="url(#iaSteel)" stroke="#20242a" strokeWidth="1.5"/>
    {/* 警示斜纹 */}
    <path d="M13 35l4.5 9M21 35l4.5 9M29 35l4.5 9M37 35l4.5 9M45 35l4.5 9" stroke="#e0a02e" strokeWidth="2.4" opacity="0.85"/>
    {/* 中央锁扣 */}
    <rect x="27" y="27" width="10" height="9.5" rx="1.6" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
    <circle cx="32" cy="31.5" r="1.8" fill="#4a3410"/>
    {/* 包角 */}
    <path d="M8 43h6v5h-3.4a2.6 2.6 0 0 1-2.6-2.6zM56 43h-6v5h3.4a2.6 2.6 0 0 0 2.6-2.6z" fill="url(#iaIron)"/>
    {/* 状态灯 */}
    <circle cx="51" cy="28" r="1.6" fill="#5ff0a0"/>
    {/* 高光 */}
    <path d="M12 26h22" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.35"/>
  </>),
  // ===== 影之刃零联动限定收集品（原创造型，写实藏品风） =====
  v_yzbl_lion: (<>
    {sh(15, 56, 3, 0.24)}
    {/* 狮鬃：赤金双色瓣环绕 */}
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <ellipse key={a} cx={32 + 13.5 * Math.cos(a * Math.PI / 180)} cy={30 + 13.5 * Math.sin(a * Math.PI / 180)}
        rx="6.4" ry="4.6" fill={a % 90 === 0 ? 'url(#iaGoldR)' : '#b02838'} stroke="#6e0f1d" strokeWidth="0.9"
        transform={`rotate(${a} ${32 + 13.5 * Math.cos(a * Math.PI / 180)} ${30 + 13.5 * Math.sin(a * Math.PI / 180)})`}/>
    ))}
    {/* 狮面 */}
    <circle cx="32" cy="30" r="12.5" fill="url(#iaGoldR)" stroke="#8a5a10" strokeWidth="1.2"/>
    {/* 额头火纹 */}
    <path d="M32 19.5c-2.4 2.8-2.4 5 0 7 2.4-2 2.4-4.2 0-7z" fill="#b02838" stroke="#6e0f1d" strokeWidth="0.7"/>
    {/* 眉眼 */}
    <path d="M23.5 27.5q4-3 7.5-1M33 27.5q4-3 7.5-1" stroke="#3a1a0c" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
    <circle cx="26.5" cy="30.5" r="2.1" fill="#161310"/><circle cx="37.5" cy="30.5" r="2.1" fill="#161310"/>
    <circle cx="27.2" cy="29.8" r="0.7" fill="#fff6cf"/><circle cx="38.2" cy="29.8" r="0.7" fill="#fff6cf"/>
    {/* 鼻与嘴 */}
    <path d="M30 33.5h4l-2 2.6z" fill="#8a1f2b" stroke="#5e0f18" strokeWidth="0.6"/>
    <path d="M27 38q5 3.4 10 0" stroke="#5e3a10" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    {/* 獠牙 */}
    <path d="M28.5 38.5l1 2.8 1.2-2.6zM34.3 38.7l1 2.8 1.2-2.6z" fill="#fdf6e3" stroke="#b8a06a" strokeWidth="0.5"/>
    {/* 绒球耳环 */}
    <circle cx="19" cy="39" r="2.6" fill="url(#iaGemR)" stroke="#6e0f1d" strokeWidth="0.8"/>
    <circle cx="45" cy="39" r="2.6" fill="url(#iaGemR)" stroke="#6e0f1d" strokeWidth="0.8"/>
    {/* 高光 */}
    <path d="M24 22.5q5-3.5 11-2.6" stroke="#fff3c2" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.85"/>
  </>),
  v_yzbl_coin: (<>
    {sh(15, 55, 3, 0.22)}
    {/* 币身 */}
    <circle cx="32" cy="31" r="17" fill="url(#iaBronze)" stroke="#5e3a16" strokeWidth="1.4"/>
    <circle cx="32" cy="31" r="13.2" fill="none" stroke="#7c4f26" strokeWidth="1" opacity="0.9"/>
    {/* 方孔 */}
    <rect x="27.6" y="26.6" width="8.8" height="8.8" rx="1" fill="#241608" stroke="#e5b787" strokeWidth="0.9"/>
    {/* 刃形缺口的赤芒（破空之意） */}
    <path d="M44 15.5l3.2-4.2-1.4 5.4 4.6-2-3.4 4.4" stroke="#d81f2e" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
    {/* 币面刃纹刻痕 */}
    <path d="M20.5 24.5l6 3.4M20.5 37.5l6-3.4M43.5 24.5l-6 3.4M43.5 37.5l-6-3.4" stroke="#5e3a16" strokeWidth="1.1" strokeLinecap="round"/>
    {/* 上下篆点 */}
    <circle cx="32" cy="21" r="1.3" fill="#3a2410"/>
    <circle cx="32" cy="41" r="1.3" fill="#3a2410"/>
    {/* 边缘磨损高光 */}
    <path d="M19 22.5a15 15 0 0 1 9-6.5" stroke="#ffe9c2" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.85"/>
    <path d="M45 39.5a15 15 0 0 1-7 5.5" stroke="#2a1a0a" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.6"/>
  </>),
  // ===== S12 换新图灵砖·微光（黑曜砖体 + 暖金微光电路） =====
  ev_turingbrick2: (<>
    {sh(17, 55)}
    {/* 微光晕环 */}
    <circle cx="32" cy="33" r="21" fill="#ffd27a" opacity="0.1"/>
    {/* 顶部拼图凸榫 */}
    <path d="M26 19v-2.6a6 4.6 0 0 1 12 0V19z" fill="url(#iaObsidian)" stroke="#0a0d12" strokeWidth="1.2"/>
    {/* 砖体 */}
    <rect x="10" y="18" width="44" height="30" rx="3" fill="url(#iaObsidian)" stroke="#0a0d12" strokeWidth="1.5"/>
    {/* 微光电路走线（暖金） */}
    <path d="M26 30h-9M26 36h-9M38 30h9M38 36h9M17 30v-5.5h-4.5M17 36v5.5h-4.5M47 30v-5.5h4.5M47 36v5.5h4.5" stroke="#ffce6a" strokeWidth="1.1" fill="none" opacity="0.95"/>
    <circle cx="12.5" cy="24.5" r="1.5" fill="#ffce6a"/>
    <circle cx="12.5" cy="41.5" r="1.5" fill="#ffce6a"/>
    <circle cx="51.5" cy="24.5" r="1.5" fill="#ffce6a"/>
    <circle cx="51.5" cy="41.5" r="1.5" fill="#ffce6a"/>
    {/* 核心烛焰芯片（微光主题） */}
    <rect x="26" y="26" width="12" height="14" rx="1.6" fill="url(#iaSteel)" stroke="#ffce6a" strokeWidth="1"/>
    <path d="M32 29.2c-2 2.4-2 4.2 0 6 2-1.8 2-3.6 0-6z" fill="url(#iaGoldR)" stroke="#d88a1a" strokeWidth="0.7"/>
    <circle cx="32" cy="33.8" r="0.9" fill="#fff3c2"/>
    {/* 边缘铆钉 */}
    <circle cx="14.5" cy="22.5" r="1.3" fill="url(#iaSilver)"/>
    <circle cx="49.5" cy="22.5" r="1.3" fill="url(#iaSilver)"/>
    <circle cx="14.5" cy="43.5" r="1.3" fill="url(#iaSilver)"/>
    <circle cx="49.5" cy="43.5" r="1.3" fill="url(#iaSilver)"/>
    {/* 星闪 */}
    <path d="M52 9l1.1 2.8 2.8 1.1-2.8 1.1-1.1 2.8-1.1-2.8-2.8-1.1 2.8-1.1z" fill="#fff6cf"/>
    {/* 高光 */}
    <path d="M13.5 20.5h28" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.3"/>
  </>),
  // ===== 巴克什阵营顶级信物（原创造型） =====
  v_charm_asara: (<>
    {sh(14, 56, 3, 0.22)}
    {/* 挂绳 */}
    <path d="M26 8q6 5 12 0" stroke="#7a5a2a" strokeWidth="2" fill="none" strokeLinecap="round"/>
    <path d="M32 8v6" stroke="#7a5a2a" strokeWidth="2.2" strokeLinecap="round"/>
    {/* 金框挂坠 */}
    <path d="M32 13l13 9v13l-13 9-13-9V22z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.3"/>
    {/* 绿宝石主石（卫队之绿） */}
    <path d="M32 18.5l8.5 6v9l-8.5 6-8.5-6v-9z" fill="url(#iaGemG)" stroke="#12512c" strokeWidth="1.1"/>
    {/* 刻面 */}
    <path d="M32 18.5v21M23.5 24.5l17 9M40.5 24.5l-17 9" stroke="#c8f2cd" strokeWidth="0.8" opacity="0.7"/>
    {/* 三星等级錾刻 */}
    <path d="M32 21.2l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="#f8e29a"/>
    {/* 底部流苏 */}
    <path d="M30 44v5M32 44v6M34 44v5" stroke="#b84a2a" strokeWidth="1.4" strokeLinecap="round"/>
    {/* 高光 */}
    <path d="M25 21.5l5.5-4" stroke="#fff3c2" strokeWidth="1.5" strokeLinecap="round" opacity="0.9"/>
  </>),
  v_charm_havk: (<>
    {sh(15, 56, 3, 0.24)}
    {/* 挂带 */}
    <path d="M24 6h16v6H24z" fill="#2a4a6a" stroke="#16283c" strokeWidth="1"/>
    <path d="M27 6v-2.4a5 4 0 0 1 10 0V6" stroke="#16283c" strokeWidth="1.6" fill="none"/>
    {/* 工卡本体：钢蓝硬卡 */}
    <rect x="14" y="12" width="36" height="40" rx="3.4" fill="url(#iaSteel)" stroke="#20242a" strokeWidth="1.5"/>
    <rect x="16.5" y="14.5" width="31" height="35" rx="2.2" fill="#1d2733" stroke="#3c4a5c" strokeWidth="0.9"/>
    {/* 卡头企业色带（哈夫克工业黄黑） */}
    <path d="M16.5 19.5a2.2 2.2 0 0 1 2.2-2.2h26.6a2.2 2.2 0 0 1 2.2 2.2v3h-31z" fill="#e0a02e"/>
    <path d="M19 17.3l3 5.2M25 17.3l3 5.2M31 17.3l3 5.2M37 17.3l3 5.2M43 17.3l3 5.2" stroke="#20242a" strokeWidth="1.6" opacity="0.8"/>
    {/* 照片位与信息条 */}
    <rect x="20" y="26" width="10" height="12" rx="1" fill="url(#iaLens)" stroke="#0f3d68" strokeWidth="0.8"/>
    <circle cx="25" cy="30.5" r="2.4" fill="#0f3d68"/>
    <path d="M21.5 37.5a3.5 3.5 0 0 1 7 0z" fill="#0f3d68"/>
    <rect x="33" y="27" width="11" height="2" rx="1" fill="#8fa2b8"/>
    <rect x="33" y="31" width="11" height="2" rx="1" fill="#8fa2b8" opacity="0.7"/>
    <rect x="33" y="35" width="8" height="2" rx="1" fill="#8fa2b8" opacity="0.5"/>
    {/* 芯片 */}
    <rect x="20" y="41.5" width="7" height="5.4" rx="1" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.7"/>
    <path d="M21.5 44.2h4M23.5 41.5v5.4" stroke="#7d5410" strokeWidth="0.6"/>
    {/* 三级权限星 */}
    {[34, 38.5, 43].map((x) => (
      <path key={x} d={`M${x} 42l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z`} fill="#ffce6a" stroke="#b8841a" strokeWidth="0.5"/>
    ))}
    {/* 高光 */}
    <path d="M18.5 15.5v24" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.28"/>
  </>),
  // ===== 2026-11-06 公告批次（手绘藏品风） =====
  v_landeng: (<>
    {sh(15, 57, 3, 0.25)}
    {/* 吉他（斜抱） */}
    <g transform="rotate(-24 40 44)">
      <ellipse cx="40" cy="46" rx="9" ry="7.4" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.2"/>
      <ellipse cx="40" cy="46" rx="3.2" ry="2.7" fill="#2a1a0c"/>
      <rect x="40" y="42.4" width="16" height="3" rx="1.4" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1"/>
      <rect x="53" y="41.6" width="5" height="4.6" rx="1" fill="url(#iaBronze)" stroke="#5e3a1a" strokeWidth="0.8"/>
      <path d="M42 44.2h12M42 46h12M42 47.8h12" stroke="#d8c9a4" strokeWidth="0.5" opacity="0.8"/>
    </g>
    {/* 娃娃身体（陶土裙） */}
    <path d="M24 40c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5l1.6 12H22.4z" fill="url(#iaTerra)" stroke="#5e2a12" strokeWidth="1.2"/>
    <path d="M24.5 45h15M25.5 49h13" stroke="#f2dd9a" strokeWidth="1" opacity="0.55"/>
    {/* 头 */}
    <circle cx="32" cy="24" r="8.6" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1.1"/>
    <circle cx="28.6" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <circle cx="35.4" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <path d="M29 27.6c1.8 1.6 4.2 1.6 6 0" stroke="#7e3a1c" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
    <circle cx="26.8" cy="26" r="1.6" fill="#e8935c" opacity="0.7"/>
    <circle cx="37.2" cy="26" r="1.6" fill="#e8935c" opacity="0.7"/>
    {/* 宽檐草帽 */}
    <ellipse cx="32" cy="18.6" rx="13.5" ry="4.2" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1.1"/>
    <path d="M25.5 18.4a6.5 5.2 0 0 1 13 0z" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1"/>
    <path d="M21 18.2h22" stroke="#3f9e6b" strokeWidth="1.6" opacity="0.9"/>
    <path d="M24.5 17l1.4-1.4M39.5 17l-1.4-1.4" stroke="#f2dd9a" strokeWidth="1" opacity="0.8"/>
    {/* 高光 */}
    <path d="M27 21.5c-1.5 1-2.4 2.4-2.7 4" stroke="#fff6cf" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.75"/>
  </>),
  ev_hongyun: (<>
    {sh(18, 55)}
    {/* 箱体 */}
    <rect x="9" y="22" width="46" height="26" rx="3" fill="url(#iaRedSilk)" stroke="#4a0f08" strokeWidth="1.5"/>
    {/* 盖 */}
    <path d="M9 25a3 3 0 0 1 3-3h40a3 3 0 0 1 3 3v4H9z" fill="url(#iaBronze)" stroke="#5e3a1a" strokeWidth="1.1"/>
    {/* 鎏金云纹 */}
    <path d="M15 34c3-3.4 6.5-3.4 8.5-1s5.5 2.4 8.5 0 6.5-3.4 8.5-1" stroke="url(#iaGoldV)" strokeWidth="1.6" fill="none" opacity="0.95"/>
    <path d="M15 40.5c3-3.4 6.5-3.4 8.5-1s5.5 2.4 8.5 0 6.5-3.4 8.5-1" stroke="url(#iaGoldV)" strokeWidth="1.6" fill="none" opacity="0.8"/>
    {/* 中央铜锁 */}
    <rect x="27" y="26" width="10" height="10" rx="1.8" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
    <circle cx="32" cy="31" r="2" fill="#4a3410"/>
    <rect x="31" y="31" width="2" height="3.6" fill="#4a3410"/>
    {/* 包角铆钉 */}
    <circle cx="14" cy="27" r="1.3" fill="url(#iaGoldV)"/>
    <circle cx="50" cy="27" r="1.3" fill="url(#iaGoldV)"/>
    <circle cx="14" cy="43" r="1.3" fill="url(#iaGoldV)"/>
    <circle cx="50" cy="43" r="1.3" fill="url(#iaGoldV)"/>
    {/* 星闪 */}
    <path d="M52 12l1.1 2.7 2.7 1.1-2.7 1.1-1.1 2.7-1.1-2.7-2.7-1.1 2.7-1.1z" fill="#fff6cf"/>
    <path d="M11.5 13.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#ffffff" opacity="0.9"/>
    {/* 高光 */}
    <path d="M13 23.5h24" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.3"/>
  </>),
  // ===== 官方 11/12 公告「大红砖返场」批次（原创绘制） =====
  ev_bigredbrick: (<>
    {sh(18, 56)}
    {/* 红晕底光 */}
    <circle cx="32" cy="33" r="22" fill="#ff5a4a" opacity="0.12"/>
    {/* 砖体：赤红晶钢 */}
    <rect x="9" y="17" width="46" height="32" rx="3" fill="url(#iaGemR)" stroke="#4a0a10" strokeWidth="1.6"/>
    {/* 顶部斜切棱面 */}
    <path d="M9 20a3 3 0 0 1 3-3h40a3 3 0 0 1 3 3v4H9z" fill="#ff8a7a" opacity="0.35"/>
    {/* 鎏金电路走线 */}
    <path d="M26 31h-9M26 37h-9M38 31h9M38 37h9M17 31v-5h-4M17 37v5h-4M47 31v-5h4M47 37v5h4" stroke="url(#iaGoldV)" strokeWidth="1.2" fill="none" opacity="0.95"/>
    <circle cx="13" cy="26" r="1.5" fill="url(#iaGoldV)"/>
    <circle cx="13" cy="42" r="1.5" fill="url(#iaGoldV)"/>
    <circle cx="51" cy="26" r="1.5" fill="url(#iaGoldV)"/>
    <circle cx="51" cy="42" r="1.5" fill="url(#iaGoldV)"/>
    {/* 核心赤晶：四面切角宝石 */}
    <path d="M32 25l6 4.5v7L32 41l-6-4.5v-7z" fill="url(#iaGemR)" stroke="#ffd0c8" strokeWidth="1"/>
    <path d="M32 25v16M26 29.5l12 7M38 29.5l-12 7" stroke="#ffb3ab" strokeWidth="0.7" opacity="0.8"/>
    <circle cx="32" cy="33" r="1.8" fill="#fff0ee"/>
    {/* 包角铆钉 */}
    <circle cx="13.5" cy="21.5" r="1.3" fill="url(#iaGoldV)"/>
    <circle cx="50.5" cy="21.5" r="1.3" fill="url(#iaGoldV)"/>
    <circle cx="13.5" cy="44.5" r="1.3" fill="url(#iaGoldV)"/>
    <circle cx="50.5" cy="44.5" r="1.3" fill="url(#iaGoldV)"/>
    {/* 星闪 */}
    <path d="M52 9l1.1 2.8 2.8 1.1-2.8 1.1-1.1 2.8-1.1-2.8-2.8-1.1 2.8-1.1z" fill="#fff6cf"/>
    <path d="M11 11l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#ffd9d4"/>
    {/* 高光 */}
    <path d="M13 19.5h26" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.4"/>
  </>),
  v_egg_dazzle: (<>
    {sh(13, 57, 3, 0.24)}
    {/* 虹彩晕环 */}
    <circle cx="32" cy="36" r="19" fill="#ffd27a" opacity="0.12"/>
    {/* 蛋体：虹彩釉面 */}
    <path d="M32 14c7.5 0 12.5 8.6 12.5 17.4 0 8.3-5 13.6-12.5 13.6S19.5 39.7 19.5 31.4C19.5 22.6 24.5 14 32 14z" fill="url(#iaBflyD)" stroke="#6b4a12" strokeWidth="1.3"/>
    {/* 釉光渐变覆层（体积感） */}
    <path d="M32 14c7.5 0 12.5 8.6 12.5 17.4 0 8.3-5 13.6-12.5 13.6S19.5 39.7 19.5 31.4C19.5 22.6 24.5 14 32 14z" fill="url(#iaGoldR)" opacity="0.18"/>
    {/* 麦穗纹（鎏金錾刻） */}
    <path d="M32 24v13" stroke="#f8e29a" strokeWidth="1.2" strokeLinecap="round"/>
    <path d="M32 26.5l-4-2.6M32 26.5l4-2.6M32 30.5l-4.4-2.8M32 30.5l4.4-2.8M32 34.5l-4.6-3M32 34.5l4.6-3" stroke="#f8e29a" strokeWidth="1.1" strokeLinecap="round"/>
    {/* 底托小金座 */}
    <path d="M25 44.5h14l1.6 4.4H23.4z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
    {/* 星闪 */}
    <path d="M46 13l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffffff"/>
    <path d="M18.5 20l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="#fff6cf"/>
    {/* 镜面高光 */}
    <path d="M26.5 20c-2.4 2.2-3.8 5-4.2 8.4" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.8"/>
  </>),
  v_circle_dazzle: (<>
    {sh(15, 57, 3, 0.24)}
    {/* 虹彩晕环 */}
    <circle cx="32" cy="33" r="20" fill="#9ad8ff" opacity="0.12"/>
    {/* 环体：虹彩玉璧 */}
    <path d="M32 13a19 19 0 1 1 0 38 19 19 0 0 1 0-38zm0 9.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19z" fill="url(#iaBflyD)" stroke="#3a2a5e" strokeWidth="1.3" fillRule="evenodd"/>
    {/* 内圈鎏金 */}
    <circle cx="32" cy="32" r="9.5" fill="none" stroke="url(#iaGoldV)" strokeWidth="1.6"/>
    {/* 外圈刻纹 */}
    <circle cx="32" cy="32" r="16.5" fill="none" stroke="#ffffff" strokeWidth="0.7" strokeDasharray="2.4 2.2" opacity="0.55"/>
    {/* 环心悬浮赤晶 */}
    <path d="M32 27.5l4 4.5-4 4.5-4-4.5z" fill="url(#iaGemR)" stroke="#ffd0c8" strokeWidth="0.8"/>
    {/* 星闪 */}
    <path d="M49 12l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffffff"/>
    <path d="M15 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="#e8f6ff"/>
    {/* 镜面高光 */}
    <path d="M20.5 20.5c2.6-3 6-4.8 9.8-5.2" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.85"/>
  </>),
  v_landeng_dazzle: (<>
    {sh(15, 57, 3, 0.25)}
    {/* 虹彩晕环 */}
    <circle cx="32" cy="35" r="21" fill="#ffb3e2" opacity="0.14"/>
    {/* 吉他（斜抱，虹彩漆面） */}
    <g transform="rotate(-24 40 44)">
      <ellipse cx="40" cy="46" rx="9" ry="7.4" fill="url(#iaBflyD)" stroke="#3d2712" strokeWidth="1.2"/>
      <ellipse cx="40" cy="46" rx="3.2" ry="2.7" fill="#2a1a0c"/>
      <rect x="40" y="42.4" width="16" height="3" rx="1.4" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1"/>
      <rect x="53" y="41.6" width="5" height="4.6" rx="1" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
      <path d="M42 44.2h12M42 46h12M42 47.8h12" stroke="#f8e29a" strokeWidth="0.5" opacity="0.9"/>
    </g>
    {/* 娃娃身体（虹彩陶裙） */}
    <path d="M24 40c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5l1.6 12H22.4z" fill="url(#iaBflyD)" stroke="#4a2a5e" strokeWidth="1.2"/>
    <path d="M24.5 45h15M25.5 49h13" stroke="#fff6cf" strokeWidth="1" opacity="0.7"/>
    {/* 头 */}
    <circle cx="32" cy="24" r="8.6" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1.1"/>
    <circle cx="28.6" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <circle cx="35.4" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <path d="M29 27.6c1.8 1.6 4.2 1.6 6 0" stroke="#7e3a1c" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
    <circle cx="26.8" cy="26" r="1.6" fill="#ff9fb0" opacity="0.8"/>
    <circle cx="37.2" cy="26" r="1.6" fill="#ff9fb0" opacity="0.8"/>
    {/* 宽檐草帽（虹彩帽带） */}
    <ellipse cx="32" cy="18.6" rx="13.5" ry="4.2" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1.1"/>
    <path d="M25.5 18.4a6.5 5.2 0 0 1 13 0z" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1"/>
    <path d="M21 18.2h22" stroke="url(#iaBflyD)" strokeWidth="1.8" opacity="0.95"/>
    {/* 星闪 */}
    <path d="M50 10l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffffff"/>
    <path d="M13 12l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#ffd9f0"/>
    {/* 高光 */}
    <path d="M27 21.5c-1.5 1-2.4 2.4-2.7 4" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.85"/>
  </>),
  // ===== 官方 11/12「本周活动」补录：烽火寻宝（佐小娅 / 炫彩佐小娅 / 荣耀WIN2手机，原创绘制） =====
  v_zuoxiaoya: (<>
    {sh(15, 57, 3, 0.25)}
    {/* 身体：青白医护斗篷 */}
    <path d="M24 40c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5l1.6 12H22.4z" fill="url(#iaSteel)" stroke="#2a3d4a" strokeWidth="1.2"/>
    <path d="M24.5 45h15M25.5 49h13" stroke="#9ad8c8" strokeWidth="1" opacity="0.6"/>
    {/* 胸前十字徽章 */}
    <circle cx="32" cy="41" r="3.4" fill="url(#iaGemR)" stroke="#4a0a10" strokeWidth="0.9"/>
    <path d="M32 39.2v3.6M30.2 41h3.6" stroke="#fff" strokeWidth="1.1" strokeLinecap="round"/>
    {/* 医疗挎包 */}
    <rect x="40" y="44" width="8.6" height="7.4" rx="1.6" fill="url(#iaLeather)" stroke="#3d2712" strokeWidth="1"/>
    <path d="M44.3 46v3.4M42.6 47.7h3.4" stroke="#fff6cf" strokeWidth="1.1" strokeLinecap="round"/>
    {/* 头 */}
    <circle cx="32" cy="24" r="8.6" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1.1"/>
    <circle cx="28.6" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <circle cx="35.4" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <path d="M29 27.6c1.8 1.6 4.2 1.6 6 0" stroke="#7e3a1c" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
    {/* 白色兜帽 */}
    <path d="M22.4 26.5c-1.2-8 3-14.5 9.6-14.5s10.8 6 9.6 14.5c-1.2-3.4-4.2-5.2-9.6-5.2s-8.4 1.8-9.6 5.2z" fill="url(#iaPearl)" stroke="#8fa2b8" strokeWidth="1.1"/>
    {/* 帽徽：青色菱形 */}
    <path d="M32 13.4l2.2 2.6-2.2 2.6-2.2-2.6z" fill="url(#iaGemC)" stroke="#0e4a44" strokeWidth="0.7"/>
    {/* 高光 */}
    <path d="M26.5 17.5c-1.4 1.2-2.2 2.6-2.5 4.2" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.8"/>
  </>),
  v_zuoxiaoya_dazzle: (<>
    {sh(15, 57, 3, 0.25)}
    {/* 虹彩晕环 */}
    <circle cx="32" cy="35" r="21" fill="#9ad8ff" opacity="0.14"/>
    {/* 身体：虹彩医护斗篷 */}
    <path d="M24 40c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5l1.6 12H22.4z" fill="url(#iaBflyD)" stroke="#3a2a5e" strokeWidth="1.2"/>
    <path d="M24.5 45h15M25.5 49h13" stroke="#fff6cf" strokeWidth="1" opacity="0.7"/>
    {/* 胸前十字徽章（虹彩底座） */}
    <circle cx="32" cy="41" r="3.4" fill="url(#iaGemR)" stroke="#ffd0c8" strokeWidth="0.9"/>
    <path d="M32 39.2v3.6M30.2 41h3.6" stroke="#fff" strokeWidth="1.1" strokeLinecap="round"/>
    {/* 医疗挎包（鎏金） */}
    <rect x="40" y="44" width="8.6" height="7.4" rx="1.6" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1"/>
    <path d="M44.3 46v3.4M42.6 47.7h3.4" stroke="#4a3410" strokeWidth="1.1" strokeLinecap="round"/>
    {/* 头 */}
    <circle cx="32" cy="24" r="8.6" fill="url(#iaStraw)" stroke="#8a6526" strokeWidth="1.1"/>
    <circle cx="28.6" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <circle cx="35.4" cy="23.4" r="1.5" fill="#2a1a0c"/>
    <path d="M29 27.6c1.8 1.6 4.2 1.6 6 0" stroke="#7e3a1c" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
    {/* 白色兜帽（虹彩滚边） */}
    <path d="M22.4 26.5c-1.2-8 3-14.5 9.6-14.5s10.8 6 9.6 14.5c-1.2-3.4-4.2-5.2-9.6-5.2s-8.4 1.8-9.6 5.2z" fill="url(#iaPearl)" stroke="url(#iaBflyD)" strokeWidth="1.4"/>
    {/* 帽徽：虹彩菱形 */}
    <path d="M32 13.4l2.2 2.6-2.2 2.6-2.2-2.6z" fill="url(#iaBflyD)" stroke="#fff" strokeWidth="0.7"/>
    {/* 星闪 */}
    <path d="M50 10l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#ffffff"/>
    <path d="M13 12l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#ffd9f0"/>
    {/* 高光 */}
    <path d="M26.5 17.5c-1.4 1.2-2.2 2.6-2.5 4.2" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.85"/>
  </>),
  v_honor_win2: (<>
    {sh(16, 56, 3, 0.25)}
    {/* 机身（斜放战术手机） */}
    <g transform="rotate(-14 32 34)">
      <rect x="21" y="12" width="22" height="42" rx="4" fill="url(#iaObsidian)" stroke="#10151c" strokeWidth="1.5"/>
      {/* 防撞护角 */}
      <path d="M21 16a4 4 0 0 1 4-4h4v5h-8z" fill="url(#iaSteel)"/>
      <path d="M43 12h-4v5h8v-1a4 4 0 0 0-4-4z" fill="url(#iaSteel)" transform="translate(-4 0)"/>
      {/* 屏幕 */}
      <rect x="24" y="17" width="16" height="30" rx="2" fill="url(#iaGemB)" stroke="#0e2531" strokeWidth="1"/>
      {/* 屏幕地图：定位钉 + 航线 */}
      <path d="M26 40l5-4 4 3 4-6" stroke="#9ad8ff" strokeWidth="1" fill="none" opacity="0.85"/>
      <path d="M32 24c-2 0-3.4 1.5-3.4 3.3 0 2.4 3.4 5.7 3.4 5.7s3.4-3.3 3.4-5.7c0-1.8-1.4-3.3-3.4-3.3z" fill="url(#iaGlowO)" stroke="#7d3a10" strokeWidth="0.7"/>
      <circle cx="32" cy="27.2" r="1.2" fill="#fff6cf"/>
      {/* 顶部听筒与信号灯 */}
      <rect x="28.5" y="14" width="7" height="1.4" rx="0.7" fill="#2a3d4a"/>
      <circle cx="39.5" cy="14.7" r="1" fill="url(#iaGlowO)"/>
      {/* 侧边橙色按键 */}
      <rect x="43" y="24" width="1.8" height="6" rx="0.9" fill="url(#iaGlowO)"/>
      {/* 背刻 W2 铭文 */}
      <text x="32" y="51.6" textAnchor="middle" fontSize="4.4" fontWeight="bold" fill="#8fa2b8" fontFamily="monospace">W2</text>
    </g>
    {/* 信号波纹 */}
    <path d="M47 12a9 9 0 0 1 4.5 7.5M50 8.5a13.5 13.5 0 0 1 6.5 11" stroke="#9ad8ff" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.8"/>
    {/* 星闪 */}
    <path d="M12 12l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#ffffff" opacity="0.9"/>
    {/* 高光 */}
    <path d="M24 15.5c-1.6 2-2.5 4.4-2.7 7" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.6"/>
  </>),
  // ===== 官方 11/16 公告：烽火世界杯·赛事中心（赛事补给包 / 精锐制式装备券，原创绘制） =====
  ev_randwpn_pack: (<>
    {sh(16, 56, 3.2, 0.28)}
    {/* 箱体：斜放军规武器箱 */}
    <g transform="rotate(-6 32 36)">
      <rect x="13" y="24" width="38" height="24" rx="4" fill="url(#iaIron)" stroke="#141a20" strokeWidth="1.4"/>
      {/* 箱盖 */}
      <path d="M13 30a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v2.5H13z" fill="url(#iaSteel)" stroke="#141a20" strokeWidth="1.1"/>
      {/* 警示斜纹带 */}
      <path d="M15 44h34v2.6H15z" fill="url(#iaGoldV)" opacity="0.92"/>
      <path d="M18 44l4 2.6h-4zm9 0l4 2.6h-4zm9 0l4 2.6h-4zm9 0l4 2.6h-4z" fill="#141a20" opacity="0.85"/>
      {/* 中央锁扣 */}
      <rect x="29" y="23" width="6" height="7" rx="1.6" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.9"/>
      <circle cx="32" cy="26.5" r="1.4" fill="#7d5410"/>
      {/* 正面枪械剪影 */}
      <g fill="#0c1117" opacity="0.92">
        <rect x="21" y="34.6" width="23" height="3" rx="1.3"/>
        <path d="M21 34.6l-4.4 3.6 2 1.9 4.4-2.4z"/>
        <path d="M31 37.6l2 4.4 3-.6-1.6-3.8z"/>
        <rect x="25" y="32.4" width="6.6" height="2.2" rx="1"/>
      </g>
      {/* 包角铆钉 */}
      <circle cx="16.5" cy="27.5" r="1.1" fill="url(#iaSilver)"/>
      <circle cx="47.5" cy="27.5" r="1.1" fill="url(#iaSilver)"/>
    </g>
    {/* 星闪 */}
    <path d="M50 12l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#ffffff" opacity="0.9"/>
    {/* 高光 */}
    <path d="M18 25.5c2-1.6 4.4-2.5 7-2.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.6"/>
  </>),
  ev_dfi_pack: (<>
    {sh(17, 56, 3.2, 0.28)}
    {/* 包体：斜放战术软包 */}
    <g transform="rotate(-8 32 34)">
      <rect x="16" y="22" width="32" height="26" rx="5" fill="url(#iaLapis)" stroke="#122c46" strokeWidth="1.4"/>
      {/* 包盖折边 */}
      <path d="M16 30a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v3H16z" fill="url(#iaSteel)" stroke="#122c46" strokeWidth="1.1"/>
      {/* 纵向织带 */}
      <rect x="22.5" y="22" width="4" height="26" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
      <rect x="37.5" y="22" width="4" height="26" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
      {/* 中央奖章：桂冠星 */}
      <circle cx="32" cy="38" r="6.4" fill="url(#iaGoldR)" stroke="#6e4a0e" strokeWidth="1.1"/>
      <path d="M32 33.6l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.5-2.6 1.5.5-3-2.2-2.1 3-.4z" fill="#fff6cf" stroke="#8a5f10" strokeWidth="0.6"/>
      {/* 包角铆钉 */}
      <circle cx="19.5" cy="26" r="1.1" fill="url(#iaSilver)"/>
      <circle cx="44.5" cy="26" r="1.1" fill="url(#iaSilver)"/>
    </g>
    {/* 星闪 */}
    <path d="M50 12l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#ffffff" opacity="0.9"/>
    {/* 高光 */}
    <path d="M20 25.5c2-1.8 4.6-2.8 7.4-3" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.65"/>
  </>),
  v_dfi_ticket: (<>
    {sh(14, 55, 2.6, 0.25)}
    {/* 券体：打孔票根（斜放） */}
    <g transform="rotate(-12 32 32)">
      <path d="M18 22h28v7a2.6 2.6 0 0 0 0 6v7H18v-7a2.6 2.6 0 0 0 0-6z" fill="url(#iaPaper)" stroke="#8a713a" strokeWidth="1.2"/>
      {/* 金边内框 */}
      <path d="M21 25h22v14H21z" fill="none" stroke="url(#iaGoldV)" strokeWidth="1.3"/>
      {/* 撕裂虚线 */}
      <path d="M38.5 22.5v19" stroke="#8a713a" strokeWidth="0.9" strokeDasharray="1.6 1.8"/>
      {/* 左侧徽章：盾形星 */}
      <path d="M29.5 26.8c2.2.8 3.6.8 5 .4v4.6c0 2.6-2.2 4.2-5 5.4-2.8-1.2-5-2.8-5-5.4v-4.6c1.4.4 2.8.4 5-.4z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.9"/>
      <path d="M29.5 28.8l1.1 2.2 2.4.3-1.8 1.7.4 2.4-2.1-1.2-2.1 1.2.4-2.4-1.8-1.7 2.4-.3z" fill="#fff6cf"/>
      {/* 右侧券文 */}
      <rect x="40.4" y="27.2" width="4.4" height="1.4" rx="0.7" fill="#8a713a"/>
      <rect x="40.4" y="30.2" width="3.2" height="1.2" rx="0.6" fill="#b09a5e"/>
      <rect x="40.4" y="33" width="4" height="1.2" rx="0.6" fill="#b09a5e"/>
    </g>
    {/* 高光 */}
    <path d="M21.5 24.6c1.8-1.2 4-1.9 6.2-2" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7"/>
  </>),
  // ===== 官方 2026-11-25 公告 · 合金装备Δ食蛇者联动道具（原创手绘，材质渐变 + 镜面高光 + 软阴影） =====
  ev_mgs_box: (<>
    {sh(17, 56, 3.2, 0.28)}
    {/* 牛皮纸箱：箱身微斜，顶盖半开 */}
    <g transform="rotate(-5 32 36)">
      {/* 箱体正面 */}
      <path d="M14 26h36v24a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.4"/>
      {/* 顶盖翻开的箱舌 */}
      <path d="M14 26l6-7h24l6 7z" fill="#a87c4e" stroke="#3d2712" strokeWidth="1.2"/>
      <path d="M20 19h24l3 4H17z" fill="#c09468" opacity="0.85"/>
      {/* 横向封箱胶带 */}
      <rect x="14" y="35" width="36" height="5" fill="url(#iaPaper)" opacity="0.55"/>
      <rect x="14" y="35" width="36" height="1.2" fill="#8a713a" opacity="0.5"/>
      {/* 纵向军绿胶带 */}
      <rect x="28" y="26" width="8" height="27" fill="#5a6b3c" stroke="#3a4726" strokeWidth="0.8" opacity="0.95"/>
      {/* 胶带上的警示贴纸：感叹号徽记 */}
      <circle cx="32" cy="38.5" r="4.6" fill="url(#iaGoldR)" stroke="#6e4a0e" strokeWidth="1"/>
      <rect x="31.1" y="35.6" width="1.8" height="3.6" rx="0.9" fill="#4a2f06"/>
      <circle cx="32" cy="41" r="1" fill="#4a2f06"/>
      {/* 印刷唛头：双向箭头与回收纹 */}
      <path d="M18 44h6m-2-2l2 2-2 2m6-4h-0.01" stroke="#4a3018" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7"/>
      <path d="M41 44l3 0 0 3m3-3l-3 0 0 3" stroke="#4a3018" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7"/>
    </g>
    {/* 星闪 */}
    <path d="M50 13l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#ffffff" opacity="0.9"/>
    {/* 高光 */}
    <path d="M17 27.5c2.2-1.8 5-2.8 8-3" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.6"/>
  </>),
  v_mgs_figurine: (<>
    {sh(15, 56, 3, 0.3)}
    {/* 展示底座：双层圆台 */}
    <ellipse cx="32" cy="51" rx="13" ry="4" fill="url(#iaObsidian)" stroke="#0a0c0f" strokeWidth="1.2"/>
    <ellipse cx="32" cy="48.5" rx="13" ry="4" fill="url(#iaSteel)" stroke="#1c2126" strokeWidth="1"/>
    {/* Q 版兵人手办：站姿 */}
    <g>
      {/* 腿 */}
      <path d="M28 36v9m8-9v9" stroke="#2c3324" strokeWidth="4.6" strokeLinecap="round"/>
      {/* 战术背心躯干 */}
      <path d="M25 24c0-3 3-5 7-5s7 2 7 5v9c0 2-2 4-7 4s-7-2-7-4z" fill="#4a5537" stroke="#232a18" strokeWidth="1.2"/>
      {/* 背心织带 */}
      <path d="M25.5 27h13m-13 4h13" stroke="#2c331f" strokeWidth="1.3" opacity="0.8"/>
      {/* 手臂 */}
      <path d="M25 25.5l-3.5 6m14-6l3 6" stroke="#3d4a2c" strokeWidth="3.4" strokeLinecap="round"/>
      {/* 头部 */}
      <circle cx="32" cy="14.5" r="7" fill="#d8b08a" stroke="#6e4a26" strokeWidth="1.1"/>
      {/* 头巾：束带 + 飘结 */}
      <path d="M25 12.5c2-2.2 12-2.2 14 0l-.4 2.6c-4.4-1.6-8.8-1.6-13.2 0z" fill="#6b3a22" stroke="#3d1f10" strokeWidth="0.9"/>
      <path d="M38.6 13.4l4.4-1.8-1.2 3.4 2.6 1.2-4.4 1z" fill="#6b3a22" stroke="#3d1f10" strokeWidth="0.8"/>
      {/* 眉眼 */}
      <path d="M28.6 15.6h2.6m4.8 0h2.6" stroke="#2a1a0c" strokeWidth="1.1" strokeLinecap="round"/>
      <circle cx="30" cy="17.4" r="0.85" fill="#241608"/>
      <circle cx="37" cy="17.4" r="0.85" fill="#241409"/>
      {/* 面部高光 */}
      <path d="M27.5 11.5c1.4-1.8 3.4-2.7 5.6-2.8" stroke="#ffe8cc" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7"/>
    </g>
    {/* 星闪 */}
    <path d="M47 10l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#ffffff" opacity="0.9"/>
  </>),
  v_mgs_figurine_eva: (<>
    {sh(15, 56, 3, 0.3)}
    {/* 展示底座：双层圆台（与裸蛇手办同系列藏品规格） */}
    <ellipse cx="32" cy="51" rx="13" ry="4" fill="url(#iaObsidian)" stroke="#0a0c0f" strokeWidth="1.2"/>
    <ellipse cx="32" cy="48.5" rx="13" ry="4" fill="url(#iaSteel)" stroke="#1c2126" strokeWidth="1"/>
    {/* Q 版女兵手办：站姿 */}
    <g>
      {/* 腿 */}
      <path d="M28 36v9m8-9v9" stroke="#262b38" strokeWidth="4.6" strokeLinecap="round"/>
      {/* 深色连体潜行服躯干 */}
      <path d="M25 24c0-3 3-5 7-5s7 2 7 5v9c0 2-2 4-7 4s-7-2-7-4z" fill="#39404f" stroke="#1a1e28" strokeWidth="1.2"/>
      {/* 前襟拉链与浅色领口内衬 */}
      <path d="M32 20.5v14" stroke="#161a22" strokeWidth="1.1"/>
      <path d="M28.5 21.5l3.5 2.6 3.5-2.6" fill="none" stroke="#cfd6e0" strokeWidth="1.3" strokeLinecap="round"/>
      {/* 手臂 */}
      <path d="M25 25.5l-3.5 6m14-6l3 6" stroke="#2f3543" strokeWidth="3.4" strokeLinecap="round"/>
      {/* 肩后长发 */}
      <path d="M24.5 13c-1.6 6-1 12 .8 15.4l3-.6c-1.4-3.4-1.8-8-1-12.8z" fill="#3a2a20"/>
      <path d="M39.5 13c1.6 6 1 12-.8 15.4l-3-.6c1.4-3.4 1.8-8 1-12.8z" fill="#3a2a20"/>
      {/* 头部 */}
      <circle cx="32" cy="14.5" r="7" fill="#e2b795" stroke="#7a5230" strokeWidth="1.1"/>
      {/* 额发与垂脸侧发 */}
      <path d="M25 13.2c1.8-3 5-4.4 7-4.4s5.2 1.4 7 4.4c-2.2-1.2-4.6-1.7-7-1.4-2.4-.3-4.8.2-7 1.4z" fill="#4a352a" stroke="#2c1e14" strokeWidth="0.8"/>
      <path d="M25.2 13.5c-.8 2.6-.6 5 .4 7l2-.5c-.8-2-.9-4.2-.4-6.2z" fill="#4a352a"/>
      <path d="M38.8 13.5c.8 2.6.6 5-.4 7l-2-.5c.8-2 .9-4.2.4-6.2z" fill="#4a352a"/>
      {/* 眉眼与微笑 */}
      <path d="M28.4 15.4h2.6m5.2 0h2.6" stroke="#33200f" strokeWidth="1" strokeLinecap="round"/>
      <circle cx="29.8" cy="17.2" r="0.85" fill="#241608"/>
      <circle cx="36.6" cy="17.2" r="0.85" fill="#241608"/>
      <path d="M30.6 19.6c.9.8 1.9.8 2.8 0" stroke="#8a4a34" strokeWidth="0.9" strokeLinecap="round" fill="none"/>
      {/* 面部高光 */}
      <path d="M27.5 11.5c1.4-1.8 3.4-2.7 5.6-2.8" stroke="#ffe8cc" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7"/>
    </g>
    {/* 星闪 */}
    <path d="M47 10l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#ffffff" opacity="0.9"/>
  </>),
  // ===== 摸金乐园 · 官方大红图鉴（原创手绘，材质渐变 + 镜面高光 + 软阴影） =====
  v_lp_african: (<>
    {sh(15, 56, 3.1, 0.3)}
    {/* 心形红宝石：左右弧面 + 尖底刻面 */}
    <path d="M32 52C24 44 15 37 15 27c0-7 5-12 11-12 3.5 0 5.5 1.6 6 3.8.5-2.2 2.5-3.8 6-3.8 6 0 11 5 11 12 0 10-9 17-17 21z" fill="url(#iaGemR)" stroke="#5d0b18" strokeWidth="1.5"/>
    <path d="M32 18L24 29l8 23 8-23z" fill="#ff8a96" opacity="0.28"/>
    <path d="M18 28c1.6-5.4 5.4-8.7 10.5-9.2" stroke="#fff0f2" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.75"/>
    <path d="M24 29h16M28 42l8 0" stroke="#7f1222" strokeWidth="1" opacity="0.55"/>
    <circle cx="25" cy="23" r="2" fill="#ffffff" opacity="0.85"/>
  </>),
  v_lp_gazelle: (<>
    {sh(17, 56, 3.2, 0.28)}
    {/* 黄金瞪羚侧面像：躯干、长颈、弯角 */}
    <path d="M17 42c5-8 15-11 24-7 5 2.2 8 5.6 9 10l-5 2c-2-4-5-6.6-10-7.6-6.5-1.3-12 .8-15 5z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.2"/>
    <path d="M39 35c1.5-7 4.5-13 9-17l2 2c-3.8 4.2-6 9.4-7 15z" fill="url(#iaGoldR)" stroke="#7d5410" strokeWidth="1"/>
    <path d="M46 18c4.5-5 8-6 11-5.5-2.2 2-4.7 4.2-6.7 7M43 19c2-5 4.5-8 8-10-.3 3-1.4 6-3.5 9" fill="none" stroke="url(#iaBronze)" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="49" cy="22" r="1.1" fill="#1b1208"/>
    <path d="M25 46l-2 8M39 45l3 9" stroke="url(#iaGoldV)" strokeWidth="3" strokeLinecap="round"/>
    <path d="M20 39c5-3.5 12-4.5 18-2.5" stroke="#fff3c2" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.75"/>
  </>),
  v_lp_musket: (<>
    {sh(20, 55, 3, 0.26)}
    {/* 滑膛枪展品：胡桃木枪托 + 长枪管 + 展示架 */}
    <path d="M10 43c7 1 12-1 16-6l25-24 3 3-24 25c-4 5-10 7-20 5z" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.2"/>
    <path d="M27 36L53 10l3 2-25 27z" fill="url(#iaSteel)" stroke="#252a31" strokeWidth="1"/>
    <path d="M45 17l7-7M49 21l7-7" stroke="#d5dde5" strokeWidth="1.1" opacity="0.75"/>
    <path d="M29 37c2 2 5 2 7 0" fill="none" stroke="url(#iaGoldV)" strokeWidth="1.6"/>
    <path d="M18 49h28M24 45v8M44 25v29" stroke="url(#iaIron)" strokeWidth="2.2" strokeLinecap="round"/>
    <circle cx="28" cy="39" r="2.2" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
  </>),
  v_lp_bust: (<>
    {sh(16, 56, 3.4, 0.32)}
    {/* 古典半身像：象牙石材质 + 卷发与肩座 */}
    <path d="M25 21c0-7 4-11 8-11s8 4 8 11c0 5-2 9-5 11l1 5h-10l1-5c-3-2-3-6-3-11z" fill="url(#iaIvory)" stroke="#8f8878" strokeWidth="1.2"/>
    <path d="M23 18c-3 1-4 4-3 7M43 18c3 1 4 4 3 7M27 12c2-3 8-3 10 0" fill="none" stroke="#9d9687" strokeWidth="2" strokeLinecap="round"/>
    <path d="M25 38h14l6 10H19z" fill="url(#iaPorce)" stroke="#8f8878" strokeWidth="1.2"/>
    <rect x="18" y="47" width="28" height="6" rx="1.4" fill="url(#iaSteel)" stroke="#454b52" strokeWidth="1"/>
    <path d="M27 22c2-1 4-1 6 0M28 28c2 1.5 5 1.5 7 0" stroke="#6f695e" strokeWidth="1" strokeLinecap="round" fill="none"/>
    <path d="M25 15c2-3 6-4.5 10-3" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity="0.65"/>
  </>),
  v_lp_gramo: (<>
    {sh(18, 56, 3.4, 0.3)}
    {/* 留声机：黄铜喇叭 + 木箱 + 唱片 */}
    <path d="M30 27C39 17 48 12 56 12c1 9-3 18-13 26l-9 4z" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="1.3"/>
    <path d="M36 29c6-6 12-9 17-10" stroke="#fff3c2" strokeWidth="1.7" strokeLinecap="round" opacity="0.75"/>
    <rect x="13" y="38" width="28" height="14" rx="2.2" fill="url(#iaWood)" stroke="#3d2712" strokeWidth="1.2"/>
    <circle cx="27" cy="40" r="7.5" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1"/>
    <circle cx="27" cy="40" r="2" fill="url(#iaGoldR)"/>
    <path d="M35 36l6-8" stroke="url(#iaBronze)" strokeWidth="2.4" strokeLinecap="round"/>
    <path d="M17 45h20" stroke="#b98a58" strokeWidth="1" opacity="0.65"/>
  </>),
  v_lp_ifv: (<>
    {sh(19, 56, 3.2, 0.3)}
    {/* 步战车模型：装甲车身、炮塔、六轮 */}
    <path d="M12 34l6-8h25l8 8v9H12z" fill="url(#iaCamo)" stroke="#29342b" strokeWidth="1.3"/>
    <path d="M27 24h13l3 6H24z" fill="url(#iaSteel)" stroke="#293038" strokeWidth="1"/>
    <path d="M39 26l14-3" stroke="url(#iaIron)" strokeWidth="3" strokeLinecap="round"/>
    <path d="M15 33h34" stroke="#d8e0d0" strokeWidth="1.4" opacity="0.5"/>
    {[18, 26, 34, 42].map(x => <circle key={x} cx={x} cy="44" r="4" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1"/>)}
    {[18, 26, 34, 42].map(x => <circle key={`${x}h`} cx={x} cy="44" r="1.5" fill="url(#iaSilver)"/>)}
    <path d="M17 29c6-3 16-4 25-1" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.45"/>
  </>),
  v_lp_radar: (<>
    {sh(17, 56, 3.2, 0.3)}
    {/* 便携军用雷达：三脚架 + 旋转碟面 */}
    <path d="M32 28L22 53M32 28l10 24M32 28v24" stroke="url(#iaIron)" strokeWidth="2.6" strokeLinecap="round"/>
    <ellipse cx="32" cy="23" rx="15" ry="10" fill="url(#iaSteel)" stroke="#30363e" strokeWidth="1.3" transform="rotate(-18 32 23)"/>
    <ellipse cx="32" cy="23" rx="9" ry="5.5" fill="url(#iaLens)" opacity="0.85" transform="rotate(-18 32 23)"/>
    <path d="M20 21c4-4 10-6 16-5" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.65"/>
    <path d="M43 15c4 1.5 7 4 8.5 8M46 10c6 2.5 10 7 12 13" stroke="#3ce0d2" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.75"/>
    <circle cx="32" cy="28" r="3" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
  </>),
  v_lp_topsec: (<>
    {sh(17, 57, 3.4, 0.32)}
    {/* 绝密服务器：立式黑金主机，红色加密环 */}
    <rect x="22" y="8" width="20" height="45" rx="3" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1.4"/>
    <rect x="25" y="12" width="14" height="7" rx="1" fill="url(#iaSteel)"/>
    <rect x="25" y="22" width="14" height="3" rx="1" fill="url(#iaLapis)"/>
    <rect x="25" y="28" width="14" height="3" rx="1" fill="url(#iaLapis)"/>
    <rect x="25" y="34" width="14" height="3" rx="1" fill="url(#iaLapis)"/>
    <circle cx="32" cy="45" r="5" fill="none" stroke="url(#iaGemR)" strokeWidth="2"/>
    <path d="M32 42v3l2 2" stroke="#ffb3b8" strokeWidth="1.3" strokeLinecap="round"/>
    <path d="M25 11c2-1.5 5-2.2 9-2" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
  </>),
  v_lp_disk: (<>
    {sh(18, 56, 3.2, 0.3)}
    {/* 高速磁盘阵列：三层盘仓 + 状态灯 */}
    {[15, 27, 39].map((y, i) => <g key={y}><rect x="14" y={y} width="36" height="10" rx="2" fill={i === 1 ? 'url(#iaSteel)' : 'url(#iaIron)'} stroke="#20242a" strokeWidth="1"/><circle cx="19" cy={y + 5} r="1.5" fill={i === 0 ? '#3ce0d2' : '#d4af37'}/><path d={`M25 ${y + 3.2}h18M25 ${y + 6.5}h18`} stroke="#aab4bf" strokeWidth="0.9" opacity="0.65"/></g>)}
    <path d="M17 16c5-2 10-2.5 16-1.5" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.45"/>
  </>),
  v_lp_cloud: (<>
    {sh(17, 56, 3.2, 0.3)}
    {/* 云存储阵列：机柜上的立体云 */}
    <rect x="17" y="28" width="30" height="23" rx="3" fill="url(#iaSteel)" stroke="#30363e" strokeWidth="1.3"/>
    <path d="M22 26c0-6 4-10 9-10 4 0 7 2 8 5 4 0 7 2.5 7 6 0 4-3 6-7 6H26c-3 0-5-2.5-5-5 0-1 .7-1.8 1-2z" fill="url(#iaGemC)" stroke="#5c93ad" strokeWidth="1.2"/>
    {[34, 38, 42].map(y => <path key={y} d={`M22 ${y}h20`} stroke="#b7c1ca" strokeWidth="1.1" opacity="0.7"/>)}
    <circle cx="43" cy="47" r="1.8" fill="#3ce0d2"/>
    <path d="M24 20c2-3 6-4.5 10-3.5" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.75"/>
  </>),
  v_lp_blade: (<>
    {sh(13, 56, 3, 0.3)}
    {/* 刀片服务器：细长抽屉式刀匣 */}
    <g transform="rotate(4 32 32)">
      <rect x="26" y="7" width="12" height="45" rx="2" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1.2"/>
      {[14, 22, 30, 38, 46].map(y => <rect key={y} x="28" y={y} width="8" height="4" rx="0.8" fill="url(#iaSteel)" stroke="#454c55" strokeWidth="0.6"/>)}
      <path d="M29 11c2-1 4-1.3 6-1" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.5"/>
      <circle cx="35" cy="50" r="1.2" fill="#3ce0d2"/>
    </g>
  </>),
  v_lp_blackbox: (<>
    {sh(15, 55, 3, 0.3)}
    {/* 飞行记录仪：橙色抗毁方盒 + 黑胶带与接口 */}
    <rect x="17" y="20" width="30" height="28" rx="5" fill="url(#iaTerra)" stroke="#6e3218" strokeWidth="1.3"/>
    <rect x="17" y="29" width="30" height="5" fill="url(#iaObsidian)" opacity="0.9"/>
    <circle cx="25" cy="41" r="4" fill="url(#iaIron)" stroke="#1a1d20" strokeWidth="0.8"/>
    <path d="M35 39h8M35 43h8" stroke="#ffd0a0" strokeWidth="1.2" strokeLinecap="round"/>
    <path d="M21 23c3-1.8 7-2.5 12-2" stroke="#fff0d0" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.7"/>
  </>),
  v_lp_laptop: (<>
    {sh(18, 55, 3, 0.28)}
    {/* 笔记本电脑：半开屏幕 + 发光键盘 */}
    <path d="M18 16h28v24H18z" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1.3"/>
    <rect x="21" y="19" width="22" height="16" rx="1" fill="url(#iaLens)" opacity="0.9"/>
    <path d="M14 43h36l5 7H9z" fill="url(#iaSteel)" stroke="#30363e" strokeWidth="1.2"/>
    {[22, 27, 32, 37, 42].map(x => <rect key={x} x={x} y="45" width="3" height="1.5" rx="0.5" fill="#20242a"/>)}
    <path d="M23 21c4-1.5 9-1.5 14 0" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.55"/>
  </>),
  v_lp_terminal: (<>
    {sh(16, 56, 3.1, 0.3)}
    {/* 军用信息终端：加固平板 + 天线 */}
    <rect x="18" y="16" width="28" height="34" rx="3" fill="url(#iaIron)" stroke="#20242a" strokeWidth="1.4"/>
    <rect x="22" y="21" width="20" height="17" rx="1" fill="url(#iaLens)"/>
    <path d="M24 25h16M24 29h12M24 33h15" stroke="#9be8f0" strokeWidth="1.1" opacity="0.75"/>
    <path d="M42 16l6-8" stroke="url(#iaSteel)" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="48" cy="8" r="2" fill="#3ce0d2"/>
    {[24, 30, 36].map(x => <circle key={x} cx={x} cy="44" r="1.7" fill="url(#iaGoldV)"/>)}
    <path d="M21 18c3-1.5 7-2 12-1.5" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.45"/>
  </>),
  v_lp_radio: (<>
    {sh(16, 56, 3.1, 0.3)}
    {/* 军用电台：旋钮、扬声器网与折叠天线 */}
    <rect x="18" y="18" width="28" height="32" rx="3" fill="url(#iaCamo)" stroke="#29342b" strokeWidth="1.3"/>
    <path d="M22 18l-5-11" stroke="url(#iaSteel)" strokeWidth="2.2" strokeLinecap="round"/>
    <circle cx="17" cy="7" r="1.8" fill="url(#iaSilver)"/>
    {[25, 30, 35, 40].map(y => <path key={y} d={`M24 ${y}h12`} stroke="#151a16" strokeWidth="1.2" opacity="0.8"/>)}
    <circle cx="40" cy="25" r="3.2" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.8"/>
    <circle cx="40" cy="34" r="2.3" fill="url(#iaSilver)" stroke="#565e68" strokeWidth="0.7"/>
    <path d="M21 21c3-1.4 7-2 12-1.6" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.45"/>
  </>),
  v_lp_array: (<>
    {sh(17, 57, 3.3, 0.32)}
    {/* 阵列服务器：三机并排长机柜 */}
    {[20, 29, 38].map((x, i) => <g key={x}><rect x={x} y="10" width="7" height="42" rx="1.5" fill={i === 1 ? 'url(#iaSteel)' : 'url(#iaIron)'} stroke="#20242a" strokeWidth="0.9"/><path d={`M${x + 1.5} 17v27`} stroke="#6f7a86" strokeWidth="0.8" opacity="0.7"/><circle cx={x + 3.5} cy="47" r="1" fill={i === 1 ? '#d4af37' : '#3ce0d2'}/></g>)}
    <path d="M19 24h28M19 32h28M19 40h28" stroke="#161a1f" strokeWidth="1" opacity="0.7"/>
    <path d="M22 12c4-1.4 9-1.7 15-1" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.45"/>
  </>),
  v_lp_ctrl: (<>
    {sh(17, 56, 3.1, 0.3)}
    {/* 军用控制终端：斜面控制台 + 扳杆 */}
    <path d="M15 39l6-18h25l5 18v9H15z" fill="url(#iaSteel)" stroke="#30363e" strokeWidth="1.3"/>
    <rect x="23" y="25" width="18" height="9" rx="1" fill="url(#iaLens)"/>
    <path d="M25 26h14M25 29h10" stroke="#9be8f0" strokeWidth="1" opacity="0.8"/>
    <path d="M42 20l6-8" stroke="url(#iaIron)" strokeWidth="2.5" strokeLinecap="round"/>
    <circle cx="48" cy="12" r="2.3" fill="url(#iaGemR)"/>
    {[22, 29, 36].map(x => <circle key={x} cx={x} cy="42" r="2" fill="url(#iaGoldV)" stroke="#7d5410" strokeWidth="0.5"/>)}
    <path d="M22 24c4-2 10-2.5 16-1" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.5"/>
  </>),
  v_lp_vent: (<>
    {sh(17, 57, 3.4, 0.32)}
    {/* 复苏呼吸机：主机、波纹管与面罩 */}
    <rect x="17" y="16" width="26" height="34" rx="4" fill="url(#iaPorce)" stroke="#7c858d" strokeWidth="1.3"/>
    <rect x="21" y="20" width="18" height="10" rx="1.5" fill="url(#iaLens)"/>
    <path d="M23 25h14" stroke="#9be8f0" strokeWidth="1.2"/>
    <circle cx="25" cy="39" r="3" fill="url(#iaSilver)" stroke="#606873" strokeWidth="0.8"/>
    <path d="M43 35c8 0 10 4 10 8 0 5-4 8-9 7" fill="none" stroke="url(#iaSteel)" strokeWidth="3" strokeLinecap="round"/>
    <ellipse cx="45" cy="50" rx="6" ry="4" fill="url(#iaGemC)" stroke="#5c93ad" strokeWidth="1"/>
    <path d="M21 18c3-1.6 7-2.2 12-1.8" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.7"/>
  </>),
  v_lp_ecmo: (<>
    {sh(18, 57, 3.5, 0.33)}
    {/* ECMO 体外膜肺：双泵车 + 环形管路 */}
    <rect x="16" y="18" width="30" height="32" rx="4" fill="url(#iaSteel)" stroke="#30363e" strokeWidth="1.3"/>
    <circle cx="25" cy="30" r="6" fill="url(#iaGemR)" stroke="#6e0f1d" strokeWidth="1"/>
    <circle cx="38" cy="30" r="6" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="1"/>
    <path d="M25 36c0 8 13 8 13 0" fill="none" stroke="url(#iaSilver)" strokeWidth="2.2"/>
    <path d="M31 18v-7M31 10c-4-4-9-4-12 0M31 10c4-4 9-4 12 0" fill="none" stroke="url(#iaGemR)" strokeWidth="1.8" strokeLinecap="round"/>
    <rect x="22" y="42" width="18" height="4" rx="1" fill="url(#iaObsidian)"/>
    <circle cx="23" cy="52" r="2.5" fill="url(#iaObsidian)"/><circle cx="39" cy="52" r="2.5" fill="url(#iaObsidian)"/>
    <path d="M20 21c4-2 10-2.6 17-1.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.5"/>
  </>),
  v_lp_aed: (<>
    {sh(16, 56, 3.1, 0.3)}
    {/* 自动体外除颤器：醒目橙箱 + 电极片 */}
    <rect x="17" y="18" width="30" height="31" rx="5" fill="url(#iaTerra)" stroke="#6e3218" strokeWidth="1.3"/>
    <rect x="22" y="23" width="20" height="11" rx="2" fill="url(#iaPaper)" stroke="#b8a878" strokeWidth="0.8"/>
    <path d="M32 24l-4 6h4l-3 6 8-8h-4l3-4z" fill="url(#iaGoldV)" stroke="#8a5f0e" strokeWidth="0.7"/>
    <circle cx="25" cy="41" r="3.4" fill="url(#iaSilver)" stroke="#606873" strokeWidth="0.8"/>
    <circle cx="39" cy="41" r="3.4" fill="url(#iaSilver)" stroke="#606873" strokeWidth="0.8"/>
    <path d="M22 20c4-1.5 9-2 15-1.5" stroke="#fff0d0" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.75"/>
  </>),
  v_lp_breath: (<>
    {sh(16, 56, 3.1, 0.3)}
    {/* 呼吸机：圆润主机 + 透明气囊 */}
    <rect x="19" y="22" width="25" height="27" rx="6" fill="url(#iaGemC)" stroke="#5c93ad" strokeWidth="1.3"/>
    <rect x="23" y="26" width="17" height="8" rx="1.5" fill="url(#iaLens)"/>
    <path d="M25 30h13" stroke="#9be8f0" strokeWidth="1"/>
    <path d="M44 35c7 1 9 5 8 9" fill="none" stroke="url(#iaSteel)" strokeWidth="2.6" strokeLinecap="round"/>
    <ellipse cx="50" cy="46" rx="5" ry="6" fill="url(#iaPearl)" stroke="#8aa5b5" strokeWidth="1"/>
    <circle cx="27" cy="41" r="3" fill="url(#iaSilver)"/>
    <path d="M23 24c3-1.2 7-1.7 12-1.4" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.75"/>
  </>),
  v_lp_shell: (<>
    {sh(12, 57, 3, 0.32)}
    {/* 军用炮弹：铜壳 + 钢弹头 */}
    <g transform="rotate(-10 32 32)">
      <path d="M27 18c0-5 2-8 5-10 3 2 5 5 5 10v7H27z" fill="url(#iaSteel)" stroke="#30363e" strokeWidth="1.2"/>
      <path d="M27 25h10v25a5 5 0 0 1-10 0z" fill="url(#iaBronze)" stroke="#6b3e1d" strokeWidth="1.2"/>
      <path d="M27 31h10M27 44h10" stroke="#7c4f26" strokeWidth="1"/>
      <path d="M30 14c1-2 2-3.5 3.5-4.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.55"/>
    </g>
  </>),
  v_lp_carbon: (<>
    {sh(17, 56, 3.2, 0.3)}
    {/* 强化碳纤维板：斜纹编织 + 银色包边 */}
    <g transform="rotate(-8 32 34)">
      <rect x="15" y="20" width="34" height="28" rx="2" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1.3"/>
      {[22, 28, 34, 40].map(y => <path key={y} d={`M17 ${y}l30 -8M17 ${y + 6}l30 -8`} stroke="#4b5563" strokeWidth="1" opacity="0.75"/>)}
      <rect x="17" y="22" width="30" height="24" rx="1" fill="none" stroke="url(#iaSilver)" strokeWidth="1.2"/>
      <path d="M20 23c5-2 12-2.5 20-1.5" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.4"/>
    </g>
  </>),
  v_lp_robo: (<>
    {sh(18, 56, 3.3, 0.3)}
    {/* 扫拖一体机器人：圆形机身 + 激光雷达 */}
    <ellipse cx="32" cy="42" rx="20" ry="10" fill="url(#iaPorce)" stroke="#7c858d" strokeWidth="1.3"/>
    <ellipse cx="32" cy="38" rx="17" ry="8" fill="url(#iaPearl)" stroke="#9aa8b5" strokeWidth="1"/>
    <circle cx="32" cy="35" r="5" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1"/>
    <circle cx="32" cy="35" r="2" fill="url(#iaGemB)"/>
    <path d="M19 39c4-3 10-4.5 18-3.5" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity="0.7"/>
    <path d="M17 45c5 3 25 3 30 0" stroke="#6f7a86" strokeWidth="1.2" fill="none" opacity="0.7"/>
    <circle cx="22" cy="48" r="2" fill="url(#iaSteel)"/><circle cx="42" cy="48" r="2" fill="url(#iaSteel)"/>
  </>),
  v_lp_vacuum: (<>
    {sh(17, 56, 3.2, 0.3)}
    {/* 强力吸尘器：罐体、弯管与地刷 */}
    <ellipse cx="26" cy="38" rx="10" ry="14" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="1.3"/>
    <ellipse cx="23" cy="32" rx="4" ry="7" fill="#ffffff" opacity="0.25"/>
    <path d="M31 28c8-8 15-8 18-2" fill="none" stroke="url(#iaSteel)" strokeWidth="3" strokeLinecap="round"/>
    <path d="M49 26l4 14" stroke="url(#iaIron)" strokeWidth="3" strokeLinecap="round"/>
    <rect x="44" y="40" width="13" height="5" rx="2" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1"/>
    <circle cx="22" cy="51" r="3" fill="url(#iaObsidian)"/><circle cx="31" cy="51" r="3" fill="url(#iaObsidian)"/>
    <path d="M21 27c2-3 5-5 9-5" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.65"/>
  </>),
  v_lp_camera2: (<>
    {sh(17, 55, 3, 0.28)}
    {/* 摄影机：机身、镜头与顶部手柄 */}
    <rect x="15" y="25" width="28" height="18" rx="3" fill="url(#iaIron)" stroke="#20242a" strokeWidth="1.3"/>
    <circle cx="43" cy="34" r="8" fill="url(#iaObsidian)" stroke="#111418" strokeWidth="1.2"/>
    <circle cx="43" cy="34" r="5" fill="url(#iaLens)"/>
    <circle cx="43" cy="34" r="2" fill="#0b1a24"/>
    <path d="M22 25v-6h14v6" fill="none" stroke="url(#iaSteel)" strokeWidth="2.2"/>
    <rect x="19" y="20" width="7" height="4" rx="1" fill="url(#iaSilver)"/>
    <path d="M19 27c4-1.5 9-2 15-1" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.5"/>
  </>),
  v_lp_drone: (<>
    {sh(18, 56, 3.1, 0.28)}
    {/* 军用无人机：X 机架 + 四旋翼 + 光电吊舱 */}
    <path d="M18 22l28 20M46 22L18 42" stroke="url(#iaIron)" strokeWidth="3" strokeLinecap="round"/>
    <rect x="27" y="28" width="10" height="8" rx="2" fill="url(#iaCamo)" stroke="#29342b" strokeWidth="1"/>
    <circle cx="32" cy="39" r="4" fill="url(#iaLens)" stroke="#0f3d68" strokeWidth="0.8"/>
    {[18, 46].map(x => [22, 42].map(y => <g key={`${x}-${y}`}><circle cx={x} cy={y} r="3" fill="url(#iaSteel)"/><ellipse cx={x} cy={y} rx="9" ry="2" fill="#9aa8b5" opacity="0.55"/></g>))}
    <path d="M28 29c2-1 5-1.3 8-.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.5"/>
  </>),
  v_lp_tear: (<>
    {sh(14, 56, 3.2, 0.32)}
    {/* 海洋之泪：深蓝水滴宝石，内含潮汐光纹 */}
    <path d="M32 8c8 11 14 19 14 28 0 9-6 15-14 15s-14-6-14-15c0-9 6-17 14-28z" fill="url(#iaGemB)" stroke="#0f3d68" strokeWidth="1.5"/>
    <path d="M24 35c4-4 12-4 16 0M26 42c4-3 9-3 12 0" stroke="#9be8f0" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7"/>
    <path d="M25 24c2-5 5-8.5 9-11" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.75"/>
    <circle cx="27" cy="25" r="2.2" fill="#ffffff" opacity="0.85"/>
    <path d="M32 14l2 4 4 .6-3 3 .7 4.2-3.7-2-3.7 2 .7-4.2-3-3 4-.6z" fill="#dff7ff" opacity="0.75"/>
  </>),
  // ===== 官方 12/3 公告：烽火世界杯·冠军庆典 / 战术甲胄（原创手绘，材质渐变 + 镜面高光 + 软阴影） =====
  ev_dfi_cup: (<>
    {sh(17, 56, 3.2, 0.28)}
    {/* 冠军纪念箱：黑曜箱体配鎏金包边（斜放） */}
    <g transform="rotate(-7 32 34)">
      <rect x="14" y="22" width="36" height="27" rx="4.5" fill="url(#iaObsidian)" stroke="#0a0e14" strokeWidth="1.4"/>
      {/* 箱盖 */}
      <path d="M14 29a4.5 4.5 0 0 1 4.5-4.5h27a4.5 4.5 0 0 1 4.5 4.5v2.5H14z" fill="url(#iaSteel)" stroke="#0a0e14" strokeWidth="1.1"/>
      {/* 鎏金上下包边 */}
      <rect x="14" y="30.8" width="36" height="1.8" fill="url(#iaGoldV)"/>
      <rect x="14" y="45.5" width="36" height="1.8" fill="url(#iaGoldV)" opacity="0.9"/>
      {/* 中央奖杯浮雕：杯身+双耳+底座 */}
      <g stroke="#6e4a0e" strokeWidth="0.7">
        <path d="M28 33.5h8v3.2a4 4 0 0 1-8 0z" fill="url(#iaGoldR)"/>
        <path d="M28 34.2h-2.6a2.6 2.6 0 0 0 2.8 3M36 34.2h2.6a2.6 2.6 0 0 1-2.8 3" fill="none"/>
        <rect x="31" y="40.6" width="2" height="1.8" fill="url(#iaGoldV)"/>
        <rect x="28.6" y="42.4" width="6.8" height="1.7" rx="0.8" fill="url(#iaGoldV)"/>
      </g>
      {/* 桂冠环绕 */}
      <path d="M23.5 42.5c-1.4-2.8-1.2-5.8.4-8.4m.4 8.2l-2.2-.4m1.4-2.6l-2-1m1.9-2.4l-1.6-1.6" stroke="url(#iaGoldV)" strokeWidth="1" fill="none" strokeLinecap="round"/>
      <path d="M40.5 42.5c1.4-2.8 1.2-5.8-.4-8.4m-.4 8.2l2.2-.4m-1.4-2.6l2-1m-1.9-2.4l1.6-1.6" stroke="url(#iaGoldV)" strokeWidth="1" fill="none" strokeLinecap="round"/>
      {/* 包角铆钉 */}
      <circle cx="17.5" cy="25.8" r="1.1" fill="url(#iaGoldV)"/>
      <circle cx="46.5" cy="25.8" r="1.1" fill="url(#iaGoldV)"/>
    </g>
    {/* 星闪 */}
    <path d="M50 11l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#ffffff" opacity="0.9"/>
    <path d="M13 15l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="#ffe9a8" opacity="0.85"/>
    {/* 高光 */}
    <path d="M18 25c2-1.7 4.6-2.6 7.4-2.8" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.6"/>
  </>),
  v_armor_token: (<>
    {sh(14, 55, 2.6, 0.25)}
    {/* 古铜甲片纹圆币（微斜） */}
    <g transform="rotate(-10 32 32)">
      <circle cx="32" cy="32" r="15" fill="url(#iaBronze)" stroke="#4a2f10" strokeWidth="1.5"/>
      <circle cx="32" cy="32" r="12.4" fill="none" stroke="url(#iaGoldV)" strokeWidth="1"/>
      {/* 鳞甲纹：三排交叠甲片 */}
      <g fill="none" stroke="#5a3a14" strokeWidth="0.9" opacity="0.85">
        <path d="M24.5 26.5a4.2 4.2 0 0 0 5 0m2.6 0a4.2 4.2 0 0 0 5 0"/>
        <path d="M22 32a4.2 4.2 0 0 0 5 0m2.6 0a4.2 4.2 0 0 0 5 0m2.6 0a4.2 4.2 0 0 0 5 0"/>
        <path d="M24.5 37.5a4.2 4.2 0 0 0 5 0m2.6 0a4.2 4.2 0 0 0 5 0"/>
      </g>
      {/* 中央兜鍪浮雕：盔体+盔缨 */}
      <path d="M32 22.6c3.4 0 5.4 2.4 5.4 5.4v2.2h-10.8V28c0-3 2-5.4 5.4-5.4z" fill="url(#iaGoldR)" stroke="#6e4a0e" strokeWidth="0.8"/>
      <path d="M32 22.6v-2.4m0 0c1.6-1 3.2-1.2 4.6-.6" stroke="#8a2a1a" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      <rect x="26.6" y="30.2" width="10.8" height="1.6" rx="0.8" fill="url(#iaGoldV)" stroke="#6e4a0e" strokeWidth="0.6"/>
      {/* 齿边 */}
      <circle cx="32" cy="32" r="14" fill="none" stroke="#f4d98a" strokeWidth="0.7" strokeDasharray="1.4 1.9" opacity="0.8"/>
    </g>
    {/* 星闪 */}
    <path d="M49 14l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" fill="#ffffff" opacity="0.9"/>
    {/* 高光 */}
    <path d="M23.5 21.5c2.2-2 5-3.1 8-3.2" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.7"/>
  </>),
  v_zenith_coin: (<>
    {sh(15, 55.5, 2.8, 0.3)}
    {/* 玄黑曜石圆币（微仰角） */}
    <g transform="rotate(8 32 32)">
      <circle cx="32" cy="32" r="16" fill="url(#iaObsidian)" stroke="#0c0f16" strokeWidth="1.5"/>
      {/* 鎏金齿边 */}
      <circle cx="32" cy="32" r="14.6" fill="none" stroke="url(#iaGoldV)" strokeWidth="1.1" strokeDasharray="2.2 1.6" opacity="0.95"/>
      <circle cx="32" cy="32" r="12.6" fill="none" stroke="url(#iaGoldV)" strokeWidth="0.8" opacity="0.85"/>
      {/* 中央王冠浮雕：三尖冠+冠座 */}
      <path d="M23.5 36.5l1.6-8.6 4 4.4 2.9-7.2 2.9 7.2 4-4.4 1.6 8.6z" fill="url(#iaGoldR)" stroke="#7a5410" strokeWidth="0.9" strokeLinejoin="round"/>
      <rect x="23.2" y="36.5" width="17.6" height="2.6" rx="1.2" fill="url(#iaGoldV)" stroke="#7a5410" strokeWidth="0.7"/>
      {/* 冠尖宝珠 */}
      <circle cx="25.1" cy="26.6" r="1.3" fill="url(#iaGemR)" stroke="#5c0d18" strokeWidth="0.5"/>
      <circle cx="32" cy="23.9" r="1.4" fill="url(#iaGemR)" stroke="#5c0d18" strokeWidth="0.5"/>
      <circle cx="38.9" cy="26.6" r="1.3" fill="url(#iaGemR)" stroke="#5c0d18" strokeWidth="0.5"/>
      {/* 纵横刻纹：冠下十字经纬线 */}
      <path d="M22 43h20M32 40.5v6" stroke="url(#iaGoldV)" strokeWidth="0.9" strokeLinecap="round" opacity="0.9"/>
      <path d="M25 45.5h14" stroke="url(#iaGoldV)" strokeWidth="0.7" strokeLinecap="round" opacity="0.7"/>
    </g>
    {/* 星闪 */}
    <path d="M50 13l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z" fill="#ffffff" opacity="0.9"/>
    <path d="M14 18l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z" fill="#ffe9a8" opacity="0.85"/>
    {/* 高光 */}
    <path d="M21 21.5c2.4-2.2 5.4-3.4 8.7-3.6" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.65"/>
  </>),
}

interface ItemArtProps {
  defId: string
  width: number
  height: number
  emojiSize?: number   // 无矢量图回退 emoji 时的字号
  inline?: boolean     // 嵌在文字行内时垂直居中
}

/** 变卖物图标：有原创矢量图用矢量图，其余物品回退 emoji */
export function ItemArt({ defId, width, height, emojiSize, inline }: ItemArtProps) {
  const art = ART[defId]
  const def = ITEMS[defId]
  if (!art && def?.officialGroup) {
    return (
      <svg
        width={width}
        height={height}
        viewBox="0 0 64 64"
        preserveAspectRatio="xMidYMid meet"
        style={{ display: inline ? 'inline-block' : 'block', verticalAlign: inline ? 'middle' : undefined, filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.45))' }}
      >
        {D}
        <OfficialCollectibleArt def={def} />
      </svg>
    )
  }
  if (!art) {
    return (
      <span style={{ fontSize: emojiSize ?? Math.min(width, height) * 0.6, lineHeight: 1 }}>{def?.icon ?? '❔'}</span>
    )
  }
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 64 64"
      preserveAspectRatio="xMidYMid meet"
      style={{ display: inline ? 'inline-block' : 'block', verticalAlign: inline ? 'middle' : undefined, filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.45))' }}
    >
      {D}
      {art}
    </svg>
  )
}
