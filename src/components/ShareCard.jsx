import { forwardRef } from 'react'
import { getRarityColor } from '../utils/api'
import './ShareCard.css'

const ShareCard = forwardRef(({ id, result, userName, rarityPercent }, ref) => {
  const rarityColor = getRarityColor(result.class.rarity)
  const isSSR = result.class.rarity === 'SSR'

  return (
    <div
      id={id}
      ref={ref}
      className="share-card"
      style={{ width: '450px', height: '600px' }}
    >
      {/* Title bar */}
      <div className="sc-header">
        <p className="sc-title">{userName || '勇者'}の異世界転生</p>
        <p className="sc-subtitle">異世界転生ガチャ</p>
      </div>

      {/* Class area */}
      <div className="sc-class-area">
        <span className="sc-rarity" style={{ color: rarityColor, borderColor: rarityColor }}>
          {result.class.rarity}
        </span>
        <h2 className="sc-class-name" style={{
          color: rarityColor,
          textShadow: isSSR ? `0 0 20px ${rarityColor}` : 'none',
        }}>
          {result.class.name_ja}
        </h2>
        <p className="sc-class-en">{result.class.name_en} · Lv.{result.class.level}</p>
        <p className="sc-class-stat">Only {rarityPercent}% got this class</p>
      </div>

      {/* Mini status */}
      <div className="sc-status">
        <div className="sc-status-row">
          <span className="sc-label">🌍 世界</span>
          <span className="sc-value">{result.world.name}</span>
        </div>
        <div className="sc-status-row">
          <span className="sc-label">🛡️ スキル</span>
          <span className="sc-value">『{result.skills[0]?.name}』</span>
        </div>
        <div className="sc-status-row">
          <span className="sc-label">★ 金手指</span>
          <span className="sc-value">『{result.cheat.name}』</span>
        </div>
      </div>

      {/* Death flag bar */}
      <div className="sc-death">
        <span className="sc-death-label">💀 死亡フラグ</span>
        <div className="sc-death-bar">
          <div
            className="sc-death-fill"
            style={{
              width: `${result.deathFlag.percentage}%`,
              backgroundColor: result.deathFlag.percentage > 70 ? '#ff4466' : result.deathFlag.percentage > 40 ? '#ffdd00' : '#00ff88',
            }}
          />
        </div>
        <span className="sc-death-pct">{result.deathFlag.percentage}%</span>
      </div>

      {/* Quote */}
      <div className="sc-quote-area">
        <p className="sc-quote-label">Komiko-chan の鑑定</p>
        <p className="sc-quote">「{result.quote}」</p>
      </div>

      {/* Footer */}
      <div className="sc-footer">
        <div className="sc-footer-left">
          <span className="sc-logo">Komiko</span>
          <span className="sc-made">Made with Komiko</span>
        </div>
        <div className="sc-footer-right">
          <p className="sc-cta">Reincarnate yourself 👉</p>
          <p className="sc-url">komiko.app/isekai-reborn</p>
        </div>
      </div>
    </div>
  )
})

ShareCard.displayName = 'ShareCard'

export default ShareCard
