import { useState } from 'react'
import { useGame } from '../../state/GameContext'
import { CATEGORY_LABELS } from '../../game/constants'
import {
  BOSS_PHASE_LABEL,
  WEEKLY_BOSSES,
  bossDefinition,
  bossForWeek,
  bossPhase,
} from '../../game/bosses'
import { BossSigil } from './BossSigil'
import { CategoryGlyph, Crown, Shield, Swords, Target, Trophy } from '../Glyphs'

type BossTab = 'battle' | 'hall'

export function BossBattleCard() {
  const { state } = useGame()
  const [tab, setTab] = useState<BossTab>('battle')

  const battle = state.boss.active
  const trophies = state.boss.trophies
  const definition = bossDefinition(battle.bossId) ?? bossForWeek(battle.weekKey)
  const phase = bossPhase(battle.hpRemaining, battle.maxHp)
  const hpPercent = Math.max(0, Math.round((battle.hpRemaining / battle.maxHp) * 100))
  const defeated = battle.hpRemaining <= 0
  const currentTrophy = trophies.find((trophy) => trophy.weekKey === battle.weekKey)
  const recentStrikes = battle.strikes.slice(-4).reverse()
  const trophyCount = (bossId: string) =>
    trophies.filter((trophy) => trophy.bossId === bossId).length

  return (
    <section className="boss-card panel section-mb" aria-label="Тижневий бос">
      <div className="boss-card-head">
        <div className="boss-card-heading">
          <span className="boss-card-icon">
            <Swords size={22} strokeWidth={1.7} />
          </span>
          <div>
            <h2 className="boss-card-title">Тижневий бос</h2>
            <p className="boss-card-sub">{definition.epithet}</p>
          </div>
        </div>
        <div className="boss-tabs" role="tablist" aria-label="Розділи боса">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'battle'}
            className={`boss-tab ${tab === 'battle' ? 'active' : ''}`}
            onClick={() => setTab('battle')}
          >
            Битва
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'hall'}
            className={`boss-tab ${tab === 'hall' ? 'active' : ''}`}
            onClick={() => setTab('hall')}
          >
            Трофеї
            <span className="boss-tab-count">{trophies.length}</span>
          </button>
        </div>
      </div>

      {tab === 'battle' ? (
        <div className="boss-battle">
          <div className={`boss-sigil phase-${phase}`}>
            <BossSigil bossId={definition.id} size={92} />
          </div>

          <div className="boss-body">
            <div className="boss-name-row">
              <div>
                <h3 className="boss-name">{definition.title}</h3>
                <p className="boss-role">{definition.role}</p>
              </div>
              <span className={`boss-phase phase-${phase}`}>{BOSS_PHASE_LABEL[phase]}</span>
            </div>

            <p className="boss-desc">{definition.description}</p>

            <div className="boss-meta">
              <div className="boss-meta-item">
                <CategoryGlyph category={definition.weakness} size={16} />
                <div>
                  <span className="boss-meta-label">Слабкість</span>
                  <span className="boss-meta-value">{CATEGORY_LABELS[definition.weakness]}</span>
                </div>
              </div>
              <div className="boss-meta-item">
                <Shield size={16} />
                <div>
                  <span className="boss-meta-label">Броня</span>
                  <span className="boss-meta-value">{definition.armor}%</span>
                </div>
              </div>
              <div className="boss-meta-item">
                <Crown size={16} />
                <div>
                  <span className="boss-meta-label">Нагорода</span>
                  <span className="boss-meta-value">+{definition.rewardXp} XP</span>
                </div>
              </div>
            </div>

            <div className="boss-hp">
              <div className="boss-hp-labels">
                <span>Здоров'я боса</span>
                <span>
                  {battle.hpRemaining} / {battle.maxHp} HP
                </span>
              </div>
              <div
                className="boss-hp-track"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={battle.maxHp}
                aria-valuenow={battle.hpRemaining}
                aria-label="Здоров'я тижневого боса"
              >
                <div className={`boss-hp-fill phase-${phase}`} style={{ width: `${hpPercent}%` }} />
              </div>
              <p className="boss-hp-hint">
                {defeated
                  ? currentTrophy
                    ? `Трофей «${definition.trophyTitle}» здобуто ${currentTrophy.defeatedAt}.`
                    : 'Боса переможено цього тижня.'
                  : `Кожен виконаний квест завдає удару. ${definition.weaknessHint}.`}
              </p>
            </div>

            {defeated ? (
              <div className="boss-victory">
                <Trophy size={18} />
                <div>
                  <strong>{definition.victoryMessage}</strong>
                  <span>{definition.trophyDetail}</span>
                </div>
              </div>
            ) : (
              <div className="boss-strike-log">
                <span className="boss-strike-caption">Останні удари</span>
                {recentStrikes.length === 0 ? (
                  <p className="boss-empty">Ще жодного удару. Виконай перший квест сьогодні.</p>
                ) : (
                  <ul className="boss-strike-list">
                    {recentStrikes.map((strike, index) => (
                      <li className="boss-strike" key={`${strike.questId}-${index}`}>
                        <span className="boss-strike-title">
                          {strike.weaknessHit && <Target size={13} />}
                          {strike.questTitle}
                        </span>
                        <span className="boss-strike-damage">-{strike.damage} HP</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="boss-hall">
          <p className="boss-hall-intro">
            Кожен переможений бос залишає трофей у залі. Слабкість до категорії завдає півтора раза більше шкоди.
          </p>
          <ul className="boss-hall-list">
            {WEEKLY_BOSSES.map((boss) => {
              const count = trophyCount(boss.id)
              const isActive = boss.id === definition.id && !defeated
              return (
                <li
                  key={boss.id}
                  className={`boss-hall-item ${count > 0 ? 'earned' : ''} ${isActive ? 'current' : ''}`}
                >
                  <span className={`boss-hall-sigil ${count > 0 ? 'earned' : ''}`}>
                    <BossSigil bossId={boss.id} size={44} />
                  </span>
                  <div className="boss-hall-info">
                    <span className="boss-hall-name">{boss.title}</span>
                    <span className="boss-hall-role">{boss.epithet}</span>
                  </div>
                  <span className={`boss-hall-badge ${count > 0 ? 'earned' : ''}`}>
                    {count > 0 ? `Трофеїв: ${count}` : isActive ? 'Поточна ціль' : 'Попереду'}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
