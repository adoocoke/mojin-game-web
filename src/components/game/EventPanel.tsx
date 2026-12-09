import { useEffect, useReducer, useState } from 'react'
import { engine, notify, uiState, useUI } from '@/game/store'
import { officialEventsList, jixingProgress, JIXING_EVENT_NAME, JIXING_GOAL, JIXING_SKIN, loadZenith, ZENITH_EVENT_NAME, ZENITH_TIERS, type OfficialEventInfo } from '@/game/events'
import { loadSkins, skinDef, grantSkin } from '@/game/skins'
import { claimVoucherLogins, loadVouchers, voucherEventActive, VOUCHER_TASK_CAP } from '@/game/vouchers'
import { loadFishing, loadHarp, harpStageText, FISH_TASK_KILLS } from '@/game/fishing'
import { loadBossPlay, regenQuota, dossierDoneCount, DOSSIER_TASKS, CARD_MAX, QUOTA_MAX } from '@/game/bossplay'
import { WAR_REWARDS, claimWarReward, loadWarEvents, JD_TASKS, JD_BOX_NEED, jdStageUnlocked, claimJdTask, ZW_TASKS, ZW_BOX_NEED, zwStageUnlocked, claimZwTask, D0_REWARDS, claimD0, ZM_WAR_REWARDS, claimZmWar, markZmWarLogin, type WarEventId } from '@/game/warevents'
import { TRICK_SHOP, PLAY_SHOP, LOGI_SHOP, redeemTrick, redeemPlay, redeemLogi, loadTrickster, grantCosmetic, addPlayTokens, addTrickTokens, addLogiVouchers, GLIMMER_REWARDS, markGlimmerLogin, claimGlimmer, INVITE_REWARDS, markInviteLogin, claimInvite, ZM_REWARDS, claimZm, WC_REWARDS, WORLDCUP_TEAMS, markWcLogin, claimWc, predictWcTeam, settleWcChampion, WC_CHAMPION, WC_FMVP, type TrickShopItem } from '@/game/trickster'
import { loadHotpot, HOTPOT_BUNDLE_NEED, HOTPOT_DAILY_CAP } from '@/game/hotpot'
import { loadBp, gainBpXp } from '@/game/battlepass'
import { makeItem } from '@/game/data'
import { grantVehicleSkin } from '@/game/vehicles'
import { addToStash, loadStash, saveMoney } from '@/game/stash'

/** 大战场专项活动名 → 存档事件 id */
const WAR_EVENT_NAMES: Record<string, WarEventId> = {
  '群星行动·贯穿封锁': 'fengchuan',
  '战场畅玩月': 'changwanyue',
  '空地突袭': 'kongdi',
  '逐命十字': 'zhumling',
  '畅玩月保分': 'baofen',
  '洲末军火库': 'junhuoku',
  '畅玩月：狂欢加码': 'kuanghuan1',
  '畅玩月：狂欢加码Ⅱ': 'kuanghuan2',
  '畅玩月：超载焕新': 'overload',
  '畅玩月：钢铁洪流再临': 'steel',
  '黑潮挑战': 'heichao',
  '黑潮挑战Ⅱ': 'heichao2',
  '游刃有余再临': 'blade',
  '周挑战：区域策援': 'support',
}

/** 领取大战场活动奖励并实际入账（金币/物资入仓/皮肤） */
function claimWar(id: string) {
  const r = claimWarReward(id)
  if (!r) return
  if (r.gold) { uiState.money += r.gold; saveMoney(uiState.money) }
  if (r.items) {
    const stash = loadStash()
    addToStash(stash, r.items.map(d => makeItem(d, 1)))
    uiState.stash = stash
  }
  if (r.skin) grantSkin(loadSkins(), r.skin)
  if (r.vehicleSkin) grantVehicleSkin(r.vehicleSkin)
  if (r.trickTokens) addTrickTokens(r.trickTokens)
  if (r.playTokens) addPlayTokens(r.playTokens)
  if (r.logi) addLogiVouchers(r.logi) // 物流凭证（游刃有余/区域策援）
  if (r.cosmetic) grantCosmetic(r.cosmetic) // 收藏外观（动作「鼓掌」等）
  if (r.bpXp) gainBpXp(loadBp(), r.bpXp) // 通行证经验
  notify()
}

/** 商店兑换结果入账（金币/皮肤/收藏外观/物资入仓） */
function applyShopResult(r: { kind: string; payload: string | number; name: string } | null): string {
  if (!r) return ''
  if (r.kind === 'gold') { uiState.money += Number(r.payload); saveMoney(uiState.money) }
  else if (r.kind === 'skin') grantSkin(loadSkins(), String(r.payload))
  else if (r.kind === 'cosmetic') grantCosmetic(String(r.payload))
  else if (r.kind === 'item') {
    const stash = loadStash()
    addToStash(stash, [makeItem(String(r.payload), 1)])
    uiState.stash = stash
  }
  notify()
  return r.name
}

/** 代币兑换商店（捣蛋鬼商店 / 畅玩加码 / 物流凭证共用样式） */
function TokenShop({ shop, balance, balanceLabel, onMsg }: {
  shop: TrickShopItem[]
  balance: number
  balanceLabel: string
  onMsg: (m: string) => void
}) {
  const ts = loadTrickster()
  const skinsOwned = loadSkins().owned
  return (
    <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-2">
      <div className="text-[10px] font-bold text-amber-300 mb-1.5">{balanceLabel}：<span className="font-mono">{balance}</span></div>
      <div className="space-y-1">
        {shop.map(it => {
          const owned = it.kind === 'skin' ? skinsOwned.includes(String(it.payload))
            : it.kind === 'cosmetic' ? ts.cosmetics.includes(String(it.payload))
            : !it.repeat && ts.shopClaimed.includes(it.id)
          const can = !owned && balance >= it.cost
          return (
            <div key={it.id} className="flex items-center gap-2 text-[11px]">
              <span>{it.icon}</span>
              <span className="flex-1 min-w-0">
                <span className="block text-zinc-200 truncate">{it.name}</span>
                <span className="block text-[9px] text-zinc-500 truncate">{it.desc}</span>
              </span>
              <button
                disabled={!can}
                onClick={e => {
                  e.stopPropagation()
                  const r = applyShopResult(onRedeem(it.id))
                  if (r) onMsg(`✅ 已兑换：${r}`)
                  else onMsg('❌ 兑换失败：代币不足或已兑换')
                }}
                className={`shrink-0 rounded px-2 py-0.5 border font-mono text-[10px] ${
                  owned
                    ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-300'
                    : can
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold hover:bg-amber-500/30'
                      : 'border-zinc-700 bg-zinc-800/60 text-zinc-500'
                }`}
              >
                {owned ? '已拥有' : `${it.cost} 代币`}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function onRedeem(id: string) {
  if (id.startsWith('ts_')) return redeemTrick(id)
  if (id.startsWith('ps_')) return redeemPlay(id)
  return redeemLogi(id)
}

/** 群星行动：绝地反击——阶段任务线 */
function JdBlock({ onMsg }: { onMsg: (m: string) => void }) {
  const ws = loadWarEvents()
  const stages = [0, 1, 2]
  return (
    <div className="mt-2 rounded-lg border border-sky-500/25 bg-sky-500/5 px-2.5 py-2 space-y-1.5">
      {stages.map(st => {
        const unlocked = jdStageUnlocked(st, ws)
        const tasks = JD_TASKS.filter(t => t.stage === st)
        return (
          <div key={st}>
            <div className="text-[10px] font-bold text-sky-300 mb-0.5">
              {unlocked ? '🔓' : '🔒'} 第 {['一', '二', '三'][st]} 阶段{st === 2 ? '（本周核心任务）' : ''}
              {!unlocked && <span className="text-zinc-500 font-normal">——完成上阶段至少 1 个任务解锁</span>}
            </div>
            {tasks.map(t => {
              const done = ws.jdDone.includes(t.id)
              const prog = Math.min(t.progress(ws), t.need)
              const can = unlocked && !done && prog >= t.need
              return (
                <div key={t.id} className="flex items-center gap-2 text-[10px] pl-4">
                  <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
                  <span className={`flex-1 ${unlocked ? 'text-zinc-300' : 'text-zinc-600'}`}>{t.icon} {t.name}（{prog}/{t.need}）→ {t.rewardText}</span>
                  {can && (
                    <button
                      onClick={e => {
                        e.stopPropagation()
                        const r = claimJdTask(t.id)
                        if (!r) return
                        if (r.vehicleSkin) grantVehicleSkin(r.vehicleSkin)
                        if (r.items) {
                          const stash = loadStash()
                          addToStash(stash, r.items.map(d => makeItem(d, 1)))
                          uiState.stash = stash
                        }
                        if (r.box) {
                          const stash = loadStash()
                          addToStash(stash, [makeItem('ev_actionbox', 1)])
                          uiState.stash = stash
                        }
                        notify()
                        onMsg(`✅ ${t.name} 完成：${t.rewardText}${r.box ? '｜累计 4 任务达成：行动补给箱 ×1 已入仓' : ''}`)
                      }}
                      className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
                    >领取</button>
                  )}
                </div>
              )
            })}
          </div>
        )
      })}
      <div className="text-[9px] text-zinc-500 pl-1">累计完成 {ws.jdDone.length}/{JD_TASKS.length} 个任务（{JD_BOX_NEED} 个解锁行动补给箱）</div>
    </div>
  )
}

/** 微光时刻将至：累计登录领取武器外观 + 物流凭证 */
function GlimmerBlock({ onMsg }: { onMsg: (m: string) => void }) {
  const ts = loadTrickster()
  const days = ts.glimmerDays.length
  return (
    <div className="mt-2 rounded-lg border border-yellow-500/25 bg-yellow-500/5 px-2.5 py-2 space-y-1">
      <div className="text-[10px] font-bold text-yellow-300">🕯️ 已累计登录 {days} 天（每日开局或打开本面板即记）</div>
      {GLIMMER_REWARDS.map(r => {
        const done = ts.glimmerClaimed.includes(r.id)
        const can = !done && days >= r.day
        return (
          <div key={r.id} className="flex items-center gap-2 text-[10px] pl-1">
            <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
            <span className="flex-1 text-zinc-300">{r.icon} {r.name}（{Math.min(days, r.day)}/{r.day} 天）→ {r.vouchers ? `物流凭证 ×${r.vouchers}` : ''}{r.skin ? ' + 武器外观「哈夫克卫队」' : ''}</span>
            {can && (
              <button
                onClick={e => {
                  e.stopPropagation()
                  const res = claimGlimmer(r.id)
                  if (!res) return
                  if (res.skin) grantSkin(loadSkins(), res.skin)
                  notify()
                  onMsg(`✅ ${res.name}：${res.vouchers ? `物流凭证 +${res.vouchers}` : ''}${res.skin ? '，外观「哈夫克卫队」已发放（🎨 皮肤页装备）' : ''}`)
                }}
                className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
              >领取</button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** 阿萨拉邀约：每日登录领取（11/7-11/16，第 2 天送 UZI 外观） */
function InviteBlock({ onMsg }: { onMsg: (m: string) => void }) {
  const ts = loadTrickster()
  const days = ts.inviteDays.length
  return (
    <div className="mt-2 rounded-lg border border-cyan-500/25 bg-cyan-500/5 px-2.5 py-2 space-y-1">
      <div className="text-[10px] font-bold text-cyan-300">💌 已累计登录 {days} 天（每日打开本面板即记）</div>
      {INVITE_REWARDS.map(r => {
        const done = ts.inviteClaimed.includes(r.id)
        const can = !done && days >= r.day
        return (
          <div key={r.id} className="flex items-center gap-2 text-[10px] pl-1">
            <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
            <span className="flex-1 text-zinc-300">{r.icon} {r.name}（{Math.min(days, r.day)}/{r.day} 天）→ 物流凭证 ×{r.vouchers}{r.skin ? ' + 外观「亚特兰蒂斯-UZI」' : ''}</span>
            {can && (
              <button
                onClick={e => {
                  e.stopPropagation()
                  const res = claimInvite(r.id)
                  if (!res) return
                  if (res.skin) grantSkin(loadSkins(), res.skin)
                  notify()
                  onMsg(`✅ ${res.name}：${res.vouchers ? `物流凭证 +${res.vouchers}` : ''}${res.skin ? '，外观「亚特兰蒂斯-UZI」已发放（🎨 皮肤页装备）' : ''}`)
                }}
                className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
              >领取</button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** 烽火世界杯·竞猜助威：累计登录领物流凭证 + 锁定冠军预测（11/12-11/29） */
function WorldcupBlock({ onMsg }: { onMsg: (m: string) => void }) {
  const ts = loadTrickster()
  const days = ts.wcDays.length
  const picked = ts.wcTeam ? WORLDCUP_TEAMS.find(t => t.id === ts.wcTeam) : null
  return (
    <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-2 space-y-1">
      <div className="text-[10px] font-bold text-amber-300">🏆 已累计登录 {days} 天（每日打开本面板即记）· 12 支战队决战斯德哥尔摩（11/27-29）</div>
      {WC_REWARDS.map(r => {
        const done = ts.wcClaimed.includes(r.id)
        const can = !done && days >= r.day
        return (
          <div key={r.id} className="flex items-center gap-2 text-[10px] pl-1">
            <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
            <span className="flex-1 text-zinc-300">{r.icon} {r.name}（{Math.min(days, r.day)}/{r.day} 天）→ 物流凭证 ×{r.vouchers}</span>
            {can && (
              <button
                onClick={e => {
                  e.stopPropagation()
                  const res = claimWc(r.id)
                  if (!res) return
                  notify()
                  onMsg(`✅ ${res.name}：物流凭证 +${res.vouchers}`)
                }}
                className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
              >领取</button>
            )}
          </div>
        )
      })}
      <div className="pt-1 border-t border-amber-500/15">
        <div className="text-[10px] font-bold text-amber-200 pl-1 pb-1">
          {picked ? `🎯 已锁定助威：${picked.name}（${picked.region}赛区）——冠军 11/29 揭晓后结算` : '🎯 冠军竞猜：pick 你心中的冠军战队（锁定后不可更改，参与即领喷漆「烽火助威」）'}
        </div>
        {!picked && (
          <div className="flex flex-wrap gap-1 pl-1">
            {WORLDCUP_TEAMS.map(t => (
              <button
                key={t.id}
                onClick={e => {
                  e.stopPropagation()
                  const res = predictWcTeam(t.id)
                  notify()
                  onMsg(res.ok ? `✅ ${res.msg}` : `⚠️ ${res.msg}`)
                }}
                className="rounded px-1.5 py-0.5 text-[10px] border border-amber-500/40 bg-amber-500/10 text-amber-100 hover:bg-amber-500/25"
                title={`${t.region}赛区`}
              >{t.name}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** 烽火世界杯·新王加冕：冠军竞猜结算（11/30-12/13，官方 11/30 官宣 RSG 夺冠） */
function ChampionBlock({ onMsg }: { onMsg: (m: string) => void }) {
  const ts = loadTrickster()
  const picked = ts.wcTeam ? WORLDCUP_TEAMS.find(t => t.id === ts.wcTeam) : null
  const champion = WORLDCUP_TEAMS.find(t => t.id === WC_CHAMPION)
  return (
    <div className="mt-2 rounded-lg border border-yellow-500/25 bg-yellow-500/5 px-2.5 py-2 space-y-1">
      <div className="text-[10px] font-bold text-yellow-300">👑 总冠军：{champion?.name}（{champion?.region}赛区 · 106 分）· FMVP：{WC_FMVP}｜亚军 FL / 季军 IBG</div>
      {!picked && <div className="text-[10px] text-zinc-400 pl-1">你在竞猜窗口内未锁定助威战队，无结算奖励。</div>}
      {picked && ts.wcSettled && (
        <div className="text-[10px] text-emerald-300 pl-1">✅ 竞猜奖励已结算{picked.id === WC_CHAMPION ? '——你命中了冠军！喷漆「新王加冕」与物流凭证 +8 已入账' : '——安慰奖物流凭证 +2 已入账'}</div>
      )}
      {picked && !ts.wcSettled && (
        <div className="flex items-center gap-2 pl-1">
          <span className="flex-1 text-[10px] text-zinc-300">🎯 你锁定的助威：{picked.name}（{picked.region}赛区）→ {picked.id === WC_CHAMPION ? '猜中可得物流凭证 ×8 + 喷漆「新王加冕」' : '未中可得安慰奖物流凭证 ×2'}</span>
          <button
            onClick={e => {
              e.stopPropagation()
              const res = settleWcChampion()
              if (!res) return
              notify()
              onMsg(res.msg)
            }}
            className="shrink-0 rounded px-1.5 py-0.5 border border-yellow-500/60 bg-yellow-500/15 text-yellow-200 font-bold animate-pulse text-[10px]"
          >结算</button>
        </div>
      )}
    </div>
  )
}

/** 洲末周末五连·烽火侧：红运当头 / 洲末有米 / 洲末品枪（11/7-11/9） */
function ZmBlock({ prefixes, onMsg }: { prefixes: string[]; onMsg: (m: string) => void }) {
  const ts = loadTrickster()
  const rs = ZM_REWARDS.filter(r => prefixes.some(px => r.id.startsWith(px)))
  return (
    <div className="mt-2 rounded-lg border border-red-500/25 bg-red-500/5 px-2.5 py-2 space-y-1">
      {rs.map(r => {
        const done = ts.zmClaimed.includes(r.id)
        const prog = Math.min(r.progress(ts), r.need)
        const can = !done && prog >= r.need
        return (
          <div key={r.id} className="flex items-center gap-2 text-[10px] pl-1">
            <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
            <span className="flex-1 text-zinc-300">{r.icon} {r.name}（{prog}/{r.need}）→ {r.rewardText}</span>
            {can && (
              <button
                onClick={e => {
                  e.stopPropagation()
                  const res = claimZm(r.id)
                  if (!res) return
                  if (res.items) {
                    const stash = loadStash()
                    addToStash(stash, res.items.map(d => makeItem(d, 1)))
                    uiState.stash = stash
                  }
                  if (res.gold) { uiState.money += res.gold; saveMoney(uiState.money) }
                  notify()
                  onMsg(`✅ ${res.name}：${res.rewardText} 已发放`)
                }}
                className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
              >领取</button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** 洲末周末五连·大战场侧：洲末畅玩 / 洲末上分（11/7-11/9） */
function ZmWarBlock({ prefixes, onMsg }: { prefixes: string[]; onMsg: (m: string) => void }) {
  const ws = loadWarEvents()
  const rs = ZM_WAR_REWARDS.filter(r => prefixes.some(px => r.id.startsWith(px)))
  return (
    <div className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-2 space-y-1">
      {rs.map(r => {
        const done = ws.claimed.includes(r.id)
        const prog = Math.min(r.progress(ws), r.need)
        const can = !done && prog >= r.need
        return (
          <div key={r.id} className="flex items-center gap-2 text-[10px] pl-1">
            <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
            <span className="flex-1 text-zinc-300">{r.icon} {r.name}（{prog}/{r.need}）→ {r.rewardText}</span>
            {can && (
              <button
                onClick={e => {
                  e.stopPropagation()
                  const res = claimZmWar(r.id)
                  if (!res) return
                  if (res.gold) { uiState.money += res.gold; saveMoney(uiState.money) }
                  if (res.bpXp) gainBpXp(loadBp(), res.bpXp)
                  notify()
                  onMsg(`✅ ${res.name}：${res.rewardText} 已发放`)
                }}
                className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
              >领取</button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** 群星行动：战线未止——阶段任务线（与绝地反击同规则、独立计数） */
function ZwBlock({ onMsg }: { onMsg: (m: string) => void }) {
  const ws = loadWarEvents()
  const stages = [0, 1, 2]
  return (
    <div className="mt-2 rounded-lg border border-sky-500/25 bg-sky-500/5 px-2.5 py-2 space-y-1.5">
      {stages.map(st => {
        const unlocked = zwStageUnlocked(st, ws)
        const tasks = ZW_TASKS.filter(t => t.stage === st)
        return (
          <div key={st}>
            <div className="text-[10px] font-bold text-sky-300 mb-0.5">
              {unlocked ? '🔓' : '🔒'} 第 {['一', '二', '三'][st]} 阶段{st === 2 ? '（本周核心任务）' : ''}
              {!unlocked && <span className="text-zinc-500 font-normal">——完成上阶段至少 1 个任务解锁</span>}
            </div>
            {tasks.map(t => {
              const done = ws.zwDone.includes(t.id)
              const prog = Math.min(t.progress(ws), t.need)
              const can = unlocked && !done && prog >= t.need
              return (
                <div key={t.id} className="flex items-center gap-2 text-[10px] pl-4">
                  <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
                  <span className={`flex-1 ${unlocked ? 'text-zinc-300' : 'text-zinc-600'}`}>{t.icon} {t.name}（{prog}/{t.need}）→ {t.rewardText}</span>
                  {can && (
                    <button
                      onClick={e => {
                        e.stopPropagation()
                        const r = claimZwTask(t.id)
                        if (!r) return
                        if (r.items) {
                          const stash = loadStash()
                          addToStash(stash, r.items.map(d => makeItem(d, 1)))
                          uiState.stash = stash
                        }
                        if (r.box) {
                          const stash = loadStash()
                          addToStash(stash, [makeItem('ev_actionbox', 1)])
                          uiState.stash = stash
                        }
                        notify()
                        onMsg(`✅ ${t.name} 完成：${t.rewardText}${r.box ? '｜累计 4 任务达成：行动补给箱 ×1 已入仓' : ''}`)
                      }}
                      className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
                    >领取</button>
                  )}
                </div>
              )
            })}
          </div>
        )
      })}
      <div className="text-[9px] text-zinc-500 pl-1">累计完成 {ws.zwDone.length}/{ZW_TASKS.length} 个任务（{ZW_BOX_NEED} 个解锁行动补给箱）</div>
    </div>
  )
}

/** 黑潮赛季补给：D0 赛季累计对局奖励 */
function D0Block({ onMsg }: { onMsg: (m: string) => void }) {
  const ws = loadWarEvents()
  return (
    <div className="mt-2 rounded-lg border border-red-500/25 bg-red-500/5 px-2.5 py-2 space-y-1">
      <div className="text-[10px] font-bold text-red-300">🏴 累计对局 {ws.d0Games} 局（任意模式完成对局即累计）</div>
      {D0_REWARDS.map(r => {
        const done = ws.d0Claimed.includes(r.id)
        const can = !done && ws.d0Games >= r.need
        return (
          <div key={r.id} className="flex items-center gap-2 text-[10px] pl-1">
            <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>{done ? '✅' : '⬜'}</span>
            <span className="flex-1 text-zinc-300">{r.icon} {r.name}（{Math.min(ws.d0Games, r.need)}/{r.need} 局）→ {r.rewardText}</span>
            {can && (
              <button
                onClick={e => {
                  e.stopPropagation()
                  const res = claimD0(r.id)
                  if (!res) return
                  if (res.items) {
                    const stash = loadStash()
                    addToStash(stash, res.items.map(d => makeItem(d, 1)))
                    uiState.stash = stash
                  }
                  if (res.skin) grantSkin(loadSkins(), res.skin)
                  if (res.cosmetic) grantCosmetic(res.cosmetic)
                  notify()
                  onMsg(`✅ ${res.name}：${res.rewardText} 已发放`)
                }}
                className="shrink-0 rounded px-1.5 py-0.5 border border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse"
              >领取</button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** 由活动名生成稳定色相，让每个活动有专属配色的横幅 */
function hueOf(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h % 360
}

function fmtLeft(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d > 0) return `${d} 天 ${h} 小时`
  if (h > 0) return `${h} 小时 ${m} 分`
  return `${m} 分 ${s % 60} 秒`
}

function fmtDate(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

function EventCard({ ev, now, onMsg }: { ev: OfficialEventInfo; now: number; onMsg: (m: string) => void }) {
  const H = hueOf(ev.name)
  const active = ev.status === 'active'
  const skin = ev.skin ? skinDef(ev.skin) : undefined
  const owned = skin ? loadSkins().owned.includes(skin.id) : false
  return (
    <div
      className="relative overflow-hidden rounded-xl border"
      style={{
        borderColor: active ? `hsl(${H} 80% 55% / 0.55)` : '#3f3f46',
        background: active
          ? `linear-gradient(135deg, hsl(${H} 75% 22% / 0.5), hsl(${(H + 50) % 360} 65% 12% / 0.5))`
          : 'rgba(24,24,27,0.6)',
        boxShadow: active ? `0 0 24px hsl(${H} 80% 50% / 0.14)` : undefined,
      }}
    >
      {/* 水印大图标 */}
      <div className="absolute -right-3 -top-5 text-7xl opacity-15 select-none pointer-events-none">{ev.icon}</div>
      <div className="relative px-4 py-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-2xl">{ev.icon}</span>
          <span className={`font-black text-base ${active ? 'text-zinc-100' : 'text-zinc-400'}`}>{ev.name}</span>
          <span className="text-[10px] text-amber-300 border border-amber-500/50 rounded px-1 bg-amber-500/10">官方同步</span>
          {active ? (
            <span className="text-[10px] text-emerald-300 border border-emerald-500/50 rounded px-1 bg-emerald-500/10 flex items-center gap-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />进行中
            </span>
          ) : (
            <span className="text-[10px] text-zinc-400 border border-zinc-600 rounded px-1">未开启</span>
          )}
        </div>
        <div className={`text-xs mt-1.5 leading-relaxed ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>{ev.desc}</div>
        {ev.name === '捣蛋鬼商店' && active && (
          <TokenShop shop={TRICK_SHOP} balance={loadTrickster().tokens} balanceLabel="🎃 捣蛋代币" onMsg={onMsg} />
        )}
        {ev.name === '捣蛋鬼商店·黑潮爆破' && active && (
          <TokenShop shop={TRICK_SHOP} balance={loadTrickster().tokens} balanceLabel="🎃 捣蛋代币（与烽火地带共用）" onMsg={onMsg} />
        )}
        {ev.name === '畅玩加码' && active && (
          <TokenShop shop={PLAY_SHOP} balance={loadTrickster().playTokens} balanceLabel="🎁 畅玩代币" onMsg={onMsg} />
        )}
        {ev.name === '花小蝶返场' && active && (
          <TokenShop shop={LOGI_SHOP} balance={loadTrickster().logiVouchers} balanceLabel="🦋 物流凭证" onMsg={onMsg} />
        )}
        {ev.name === '群星行动：绝地反击' && active && <JdBlock onMsg={onMsg} />}
        {ev.name === '群星行动：战线未止' && active && <ZwBlock onMsg={onMsg} />}
        {ev.name === '微光时刻将至' && active && <GlimmerBlock onMsg={onMsg} />}
        {ev.name === '兰小登返场' && active && (
          <TokenShop shop={LOGI_SHOP} balance={loadTrickster().logiVouchers} balanceLabel="🪆 物流凭证" onMsg={onMsg} />
        )}
        {ev.name === '阿萨拉邀约' && active && <InviteBlock onMsg={onMsg} />}
        {ev.name === '烽火世界杯·竞猜助威' && active && <WorldcupBlock onMsg={onMsg} />}
        {ev.name === '烽火世界杯·新王加冕' && active && <ChampionBlock onMsg={onMsg} />}
        {ev.name === '红运当头' && active && <ZmBlock prefixes={['zm_hy']} onMsg={onMsg} />}
        {ev.name === '洲末有米' && active && <ZmBlock prefixes={['zm_ym']} onMsg={onMsg} />}
        {ev.name === '洲末品枪' && active && <ZmBlock prefixes={['zm_pg']} onMsg={onMsg} />}
        {ev.name === '洲末畅玩' && active && <ZmWarBlock prefixes={['zcw']} onMsg={onMsg} />}
        {ev.name === '洲末上分' && active && <ZmWarBlock prefixes={['zsf']} onMsg={onMsg} />}
        {ev.name === '黑潮赛季补给' && active && <D0Block onMsg={onMsg} />}
        {ev.name === '极星守望' && active && (() => {
          const bp = loadBossPlay()
          return (
            <div className="mt-1.5 space-y-0.5 rounded-lg border border-violet-500/20 bg-violet-500/5 px-2 py-1.5">
              <div className="text-[10px] font-bold text-violet-300">德穆兰档案（完成 3 条解锁扮演）</div>
              {DOSSIER_TASKS.map((t, i) => (
                <div key={t.name} className="text-[10px] text-zinc-400">
                  {bp.dossierDone[i] ? '✅' : '⬜'} {t.icon} {t.name}（{Math.min(bp.dossierProg[i] ?? 0, t.goal)}/{t.goal}） {t.desc}
                </div>
              ))}
            </div>
          )
        })()}
        <div className="flex items-center justify-between mt-2.5 flex-wrap gap-2">
          <span
            className={`text-[11px] font-mono rounded px-2 py-0.5 border ${
              active
                ? 'text-fuchsia-200 border-fuchsia-500/40 bg-fuchsia-500/10'
                : 'text-zinc-400 border-zinc-700 bg-zinc-800/60'
            }`}
          >
            {active
              ? `⏰ 剩余 ${fmtLeft(ev.endAt - now)}（${fmtDate(ev.endAt)} 结束）`
              : `📅 ${fmtDate(ev.startAt)} 开启 · 倒计时 ${fmtLeft(ev.startAt - now)}`}
          </span>
          {active && ev.name === '饮品特调返场' && (
            <button
              onClick={e => { e.stopPropagation(); engine.openMix() }}
              className="text-[11px] rounded px-2 py-0.5 border border-emerald-500/50 bg-emerald-500/15 text-emerald-200 font-bold hover:bg-emerald-500/30 transition-colors"
            >
              🍹 前往调制 ›
            </button>
          )}
          {(ev.name === '限时三角券狂欢' || ev.name === '三角券惊喜礼盒') && voucherEventActive() && (
            <span className="text-[11px] rounded px-2 py-0.5 border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 font-mono">
              🎟️ 余额 {loadVouchers().total.toLocaleString()} · 任务 {loadVouchers().taskEarned}/{VOUCHER_TASK_CAP}
            </span>
          )}
          {ev.name === JIXING_EVENT_NAME && active && (
            <span className="text-[11px] rounded px-2 py-0.5 border border-sky-500/40 bg-sky-500/10 text-sky-200 font-mono">
              🌠 绩效 {Math.min(jixingProgress(), JIXING_GOAL)}/{JIXING_GOAL}
              {loadSkins().owned.includes(JIXING_SKIN) ? ' · M700「静点」已解锁' : ' · 航天基地撤离累计'}
            </span>
          )}
          {ev.name === ZENITH_EVENT_NAME && active && (() => {
            const zs = loadZenith()
            const cur = ZENITH_TIERS[zs.tier]
            const next = ZENITH_TIERS[zs.tier + 1]
            return (
              <span className="text-[11px] rounded px-2 py-0.5 border border-yellow-500/40 bg-yellow-500/10 text-yellow-200 font-mono">
                👑 {cur.name} · 巅峰积分 {zs.points}{next ? ` · 距「${next.name}」 ${zs.points}/${next.need}` : ' · 已达巅峰'}
              </span>
            )
          })()}
          {ev.name === '冰湖垂钓' && (() => {
            const fs = loadFishing()
            return (
              <span className="text-[11px] rounded px-2 py-0.5 border border-sky-500/40 bg-sky-500/10 text-sky-200 font-mono">
                {fs.rod ? '🎣 钓竿已解锁' : fs.acc ? `委托进度 ${fs.kills}/${FISH_TASK_KILLS}` : '未接委托'} · 累计渔获 {fs.total} · 图鉴 {Object.keys(fs.dex).length}/5
              </span>
            )
          })()}
          {ev.name === '守夜人的口风琴' && (
            <span className="text-[11px] rounded px-2 py-0.5 border border-amber-500/40 bg-amber-500/10 text-amber-200 font-mono">
              🎵 {harpStageText(loadHarp())}
            </span>
          )}
          {ev.name === '极星守望' && active && (() => {
            const bp = regenQuota(loadBossPlay())
            const can = bp.unlocked && bp.cards > 0
            return (
              <>
                <span className="text-[11px] rounded px-2 py-0.5 border border-violet-500/40 bg-violet-500/10 text-violet-200 font-mono">
                  🪪 工卡 {bp.cards}/{CARD_MAX} · 限购 {bp.quota}/{QUOTA_MAX} · 扮演 {bp.plays} 场 / 成功 {bp.wins}
                </span>
                <button
                  onClick={e => { e.stopPropagation(); if (can) { engine.closeEvents(); engine.startBossPlay() } }}
                  className={`text-[11px] rounded px-2 py-0.5 border font-bold transition-colors ${
                    can
                      ? 'border-violet-500/50 bg-violet-500/15 text-violet-200 hover:bg-violet-500/30'
                      : 'border-zinc-700 bg-zinc-800/60 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  🌠 {bp.unlocked ? (bp.cards > 0 ? '前往扮演德穆兰 ›' : '缺工卡·交易行有售') : `扮演未解锁（档案 ${dossierDoneCount(bp)}/3）`}
                </button>
              </>
            )
          })()}
          {ev.name === '火锅对决' && active && (() => {
            const hp = loadHotpot()
            return (
              <>
                <span className="text-[11px] rounded px-2 py-0.5 border border-red-500/40 bg-red-500/10 text-red-200 font-mono">
                  🍲 今日 {hp.dayPts}/{HOTPOT_DAILY_CAP} · 累计 {hp.totalPts}/{HOTPOT_BUNDLE_NEED}
                </span>
                <button
                  onClick={e => { e.stopPropagation(); engine.closeEvents(); engine.openHotpot() }}
                  className="text-[11px] rounded px-2 py-0.5 border border-red-500/50 bg-red-500/15 text-red-200 font-bold hover:bg-red-500/30 transition-colors"
                >
                  🥢 前往涮锅 ›
                </button>
              </>
            )
          })()}
          {WAR_EVENT_NAMES[ev.name] && active && (() => {
            const ws = loadWarEvents()
            const rs = WAR_REWARDS.filter(r => r.event === WAR_EVENT_NAMES[ev.name])
            if (!rs.length) {
              const tip = ev.name === '空地突袭' ? '✈️ 大战场局内按 B 呼叫空袭（45s 冷却）'
                : ev.name === '畅玩月保分' ? '🛡️ 窗口期大战场战功双倍'
                : ''
              return tip ? <span className="text-[11px] rounded px-2 py-0.5 border border-sky-500/40 bg-sky-500/10 text-sky-200 font-mono">{tip}</span> : null
            }
            return (
              <span className="flex flex-wrap items-center gap-1.5">
                {rs.map(r => {
                  const done = ws.claimed.includes(r.id)
                  const prog = Math.min(r.progress(ws), r.need)
                  const can = !done && prog >= r.need
                  return (
                    <button
                      key={r.id}
                      onClick={e => { e.stopPropagation(); if (can) claimWar(r.id) }}
                      className={`text-[10px] rounded px-1.5 py-0.5 border font-mono ${
                        done
                          ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-300'
                          : can
                            ? 'border-amber-500/60 bg-amber-500/15 text-amber-200 font-bold animate-pulse'
                            : 'border-zinc-700 bg-zinc-800/60 text-zinc-400'
                      }`}
                      title={`${r.name} → ${r.rewardText}`}
                    >
                      {done ? '✅ ' : `${r.icon} ${prog}/${r.need} `}{r.name}{can ? ' · 领取' : ''}
                    </button>
                  )
                })}
              </span>
            )
          })()}
          {ev.name === '惊喜渡鸦' && active && (
            <span className="text-[11px] rounded px-2 py-0.5 border border-amber-500/40 bg-amber-500/10 text-amber-200 font-mono">
              🐦‍⬛ 捣蛋代币 {loadTrickster().tokens} · 累计提交 {loadTrickster().ravenTotal} 次 · 局内找路灯按 F
            </span>
          )}
          {(ev.name === '捣蛋鬼商店' || ev.name === '捣蛋鬼商店·黑潮爆破') && active && (
            <span className="text-[11px] rounded px-2 py-0.5 border border-orange-500/40 bg-orange-500/10 text-orange-200 font-mono">
              🎃 捣蛋代币余额 {loadTrickster().tokens}{ev.name.includes('黑潮') ? '（与烽火地带共用商店）' : ''}
            </span>
          )}
          {ev.name === '花小蝶返场' && active && (
            <span className="text-[11px] rounded px-2 py-0.5 border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 font-mono">
              🦋 物流凭证 {loadTrickster().logiVouchers} · 累计带出花小蝶 {loadTrickster().butterflies}
            </span>
          )}
          {ev.name === '畅玩加码' && active && (
            <span className="text-[11px] rounded px-2 py-0.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 font-mono">
              🎁 畅玩代币余额 {loadTrickster().playTokens}
            </span>
          )}
          {skin && (
            <span className="text-[11px] flex items-center gap-1.5 rounded px-2 py-0.5 border border-pink-500/40 bg-pink-500/10 text-pink-200">
              <span
                className="inline-block w-3 h-3 rounded-sm border border-white/25"
                style={{
                  background: `#${skin.main.toString(16).padStart(6, '0')}`,
                  boxShadow: skin.emissive ? `0 0 6px #${skin.emissive.toString(16).padStart(6, '0')}` : undefined,
                }}
              />
              🎁 皮肤「{skin.name}」
              {owned ? <span className="text-emerald-300 font-bold">已领取</span> : <span className="text-zinc-300">开局即领</span>}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/** 活动中心：三角洲行动官方活动镜像列表（进行中 / 即将开启） */
export function EventPanel() {
  const ui = useUI()
  const [, force] = useReducer((x: number) => x + 1, 0)
  const [voucherMsg, setVoucherMsg] = useState('')
  const [shopMsg, setShopMsg] = useState('')
  useEffect(() => {
    if (!ui.eventsOpen) return
    // 官方「限时三角券狂欢」：登录即领（9/26 +500、10/1 +1000，幂等）
    const got = claimVoucherLogins()
    if (got > 0) setVoucherMsg(`🎟️ 登录奖励：限时三角券 +${got.toLocaleString()}！可到 🎨 皮肤 页使用`)
    markGlimmerLogin() // 微光时刻将至：打开活动中心即记当日登录
    markInviteLogin() // 阿萨拉邀约：打开活动中心即记当日登录（11/7-11/16）
    markZmWarLogin() // 洲末畅玩：周末窗口内记当日大战场登录（11/7-11/9）
    markWcLogin() // 烽火世界杯·竞猜助威：打开活动中心即记当日登录（11/12-11/29）
    const t = setInterval(force, 1000)
    return () => clearInterval(t)
  }, [ui.eventsOpen])
  if (!ui.eventsOpen) return null

  const now = Date.now()
  const list = officialEventsList(now)
  const act = list.filter(e => e.status === 'active')
  const up = list.filter(e => e.status === 'upcoming')

  return (
    <div className="absolute inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm" onClick={() => engine.closeEvents()}>
      <div
        className="max-w-2xl w-full mx-auto my-8 rounded-xl border border-fuchsia-600/40 bg-zinc-950/95 p-5 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xl font-black text-fuchsia-300">🎉 活动中心</h2>
          <button onClick={() => engine.closeEvents()} className="text-zinc-500 hover:text-zinc-200 text-xl px-2">✕</button>
        </div>
        <div className="text-[10px] text-zinc-500 mb-4 leading-relaxed">
          与三角洲行动官方活动同步（名称与官方一致，效果等价映射到本游戏系统），官方活动更新后每周同步。
          带 🎁 的活动在窗口期内首次开局自动发放皮肤，可到 🎨 皮肤 页装备。
        </div>

        {shopMsg && (
          <div className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 flex items-center justify-between">
            <span>{shopMsg}</span>
            <button className="text-zinc-500 hover:text-zinc-200 px-1" onClick={() => setShopMsg('')}>✕</button>
          </div>
        )}

        {voucherMsg && (
          <div className="mb-3 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200 flex items-center justify-between">
            <span>{voucherMsg}</span>
            <button className="text-zinc-500 hover:text-zinc-200 px-1" onClick={() => setVoucherMsg('')}>✕</button>
          </div>
        )}

        <div className="text-sm font-bold text-emerald-300 mb-2">进行中 · {act.length} 场</div>
        <div className="space-y-2.5 mb-5">
          {act.length > 0 ? (
            act.map(e => <EventCard key={e.name + e.start} ev={e} now={now} onMsg={setShopMsg} />)
          ) : (
            <div className="text-xs text-zinc-500 border border-zinc-800 rounded-lg px-3 py-2.5">暂无进行中的官方活动</div>
          )}
        </div>

        {up.length > 0 && (
          <>
            <div className="text-sm font-bold text-zinc-400 mb-2">即将开启 · {up.length} 场</div>
            <div className="space-y-2.5">{up.map(e => <EventCard key={e.name + e.start} ev={e} now={now} onMsg={setShopMsg} />)}</div>
          </>
        )}
      </div>
    </div>
  )
}
