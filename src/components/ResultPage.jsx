import { useState, useEffect, useRef, useCallback } from 'react'
import { getRarityColor, getRarityPercentage } from '../utils/api'
import { playSSRSound, playReincarnateSound, playRevealSound } from '../utils/sound'
import ShareCard from './ShareCard'
import './ResultPage.css'

function ResultPage({ result, userName, rollCount, onReroll, onBackToHome, getAudioCtx }) {
  const [revealStage, setRevealStage] = useState(0)
  const [showSSREffect, setShowSSREffect] = useState(false)
  const [rarityPercent] = useState(() => getRarityPercentage(result.class.rarity))
  const [showShareCard, setShowShareCard] = useState(false)
  const resultRef = useRef(null)
  const shareCardRef = useRef(null)
  const isSSR = result.class.rarity === 'SSR'
  const isSR = result.class.rarity === 'SR'

  // Progressive reveal animation
  useEffect(() => {
    const stages = [200, 600, 1000, 1400, 1800, 2200, 2600, 3000]
    const timers = stages.map((delay, i) =>
      setTimeout(() => {
        setRevealStage(i + 1)
        if (i === 0) {
          try {
            if (isSSR) {
              playSSRSound(getAudioCtx())
              setShowSSREffect(true)
            } else {
              playReincarnateSound(getAudioCtx())
            }
          } catch (e) { /* ignore */ }
        }
        if (i > 0 && i < 7) {
          try { playRevealSound(getAudioCtx()) } catch (e) { /* ignore */ }
        }
      }, delay)
    )
    return () => timers.forEach(clearTimeout)
  }, [isSSR, getAudioCtx])

  const rarityColor = getRarityColor(result.class.rarity)

  const handleShare = useCallback(async () => {
    setShowShareCard(true)
    // Wait for render
    await new Promise(r => setTimeout(r, 100))

    const cardEl = document.getElementById('share-card-render')
    if (!cardEl) return

    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(cardEl, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#0a0a0f',
      })

      // Try Web Share API first (mobile)
      if (navigator.share && navigator.canShare) {
        const blob = await (await fetch(dataUrl)).blob()
        const file = new File([blob], 'isekai-reborn.png', { type: 'image/png' })
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: '異世界転生ガチャ — My Isekai Reborn',
            text: `I reincarnated as ${result.class.name_en}! ${result.quote}`,
            files: [file],
          })
          return
        }
      }
      // Fallback: download
      downloadImage(dataUrl)
    } catch (err) {
      console.error('Share failed:', err)
    }
  }, [result])

  const handleSaveImage = useCallback(async () => {
    setShowShareCard(true)
    await new Promise(r => setTimeout(r, 100))

    const cardEl = document.getElementById('share-card-render')
    if (!cardEl) return

    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(cardEl, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#0a0a0f',
      })
      downloadImage(dataUrl)
    } catch (err) {
      console.error('Save failed:', err)
    }
  }, [])

  const downloadImage = (dataUrl) => {
    const link = document.createElement('a')
    link.download = `isekai-reborn-${result.class.name_en.replace(/\s+/g, '-').toLowerCase()}.png`
    link.href = dataUrl
    link.click()
  }

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)

  const deathBarWidth = Math.min(result.deathFlag.percentage, 100)
  const deathBarColor = result.deathFlag.percentage > 70
    ? 'var(--neon-red)'
    : result.deathFlag.percentage > 40
      ? 'var(--neon-gold)'
      : 'var(--neon-green)'

  return (
    <div className="result-page" ref={resultRef}>
      {/* SSR full-screen effect */}
      {showSSREffect && (
        <div className="ssr-overlay">
          <div className="ssr-particles">
            {Array.from({ length: 40 }, (_, i) => (
              <div key={i} className="ssr-particle" style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${1 + Math.random() * 2}s`,
              }} />
            ))}
          </div>
        </div>
      )}

      <div className="scanlines" />

      <div className="result-content">
        {/* Class name reveal */}
        <div className={`class-reveal ${revealStage >= 1 ? 'visible' : ''}`}>
          {isSSR && <div className="ssr-badge">✦ SSR降臨 ✦</div>}
          <div className="rarity-badge" style={{ color: rarityColor, borderColor: rarityColor }}>
            {result.class.rarity}
          </div>
          <h1 className="class-name-ja" style={{
            color: rarityColor,
            textShadow: `0 0 20px ${rarityColor}80`,
          }}>
            {result.class.name_ja}
          </h1>
          <h2 className="class-name-en">{result.class.name_en}</h2>
          <p className="class-level">Lv.{result.class.level}</p>
        </div>

        {/* Status panels */}
        <div className="status-panels">
          {/* World */}
          <div className={`panel ${revealStage >= 2 ? 'visible' : ''}`}>
            <div className="panel-header">
              <span className="panel-icon">🌍</span>
              <span className="panel-title">転生世界</span>
            </div>
            <div className="panel-content">
              <p className="panel-main">{result.world.name}</p>
              <p className="panel-desc">→ "{result.world.description}"</p>
            </div>
          </div>

          {/* Class description */}
          <div className={`panel ${revealStage >= 3 ? 'visible' : ''}`}>
            <div className="panel-header">
              <span className="panel-icon">⚔️</span>
              <span className="panel-title">職業</span>
            </div>
            <div className="panel-content">
              <p className="panel-main">{result.class.name_ja} Lv.{result.class.level}</p>
              <p className="panel-desc">→ "{result.class.description}"</p>
            </div>
          </div>

          {/* Skills */}
          <div className={`panel ${revealStage >= 4 ? 'visible' : ''}`}>
            <div className="panel-header">
              <span className="panel-icon">🛡️</span>
              <span className="panel-title">初始スキル</span>
            </div>
            <div className="panel-content">
              {result.skills.map((skill, i) => (
                <div key={i} className="skill-item">
                  <p className="skill-name">◆ 『{skill.name}』</p>
                  <p className="panel-desc">— {skill.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Cheat */}
          <div className={`panel ${revealStage >= 5 ? 'visible' : ''}`}>
            <div className="panel-header">
              <span className="panel-icon">★</span>
              <span className="panel-title">金手指</span>
            </div>
            <div className="panel-content">
              <p className="skill-name">★ 『{result.cheat.name}』</p>
              <p className="panel-desc">— {result.cheat.description}</p>
            </div>
          </div>

          {/* Bond character */}
          <div className={`panel ${revealStage >= 6 ? 'visible' : ''}`}>
            <div className="panel-header">
              <span className="panel-icon">♥️</span>
              <span className="panel-title">命運の羈絆キャラ</span>
            </div>
            <div className="panel-content">
              <p className="bond-name">♥ {result.bond.name}</p>
              <p className="panel-desc">→ "{result.bond.description}"</p>
            </div>
          </div>

          {/* Death flag */}
          <div className={`panel ${revealStage >= 7 ? 'visible' : ''}`}>
            <div className="panel-header">
              <span className="panel-icon">💀</span>
              <span className="panel-title">死亡フラグ確率</span>
            </div>
            <div className="panel-content">
              <div className="death-bar-container">
                <div className="death-bar">
                  <div
                    className="death-bar-fill"
                    style={{
                      width: revealStage >= 7 ? `${deathBarWidth}%` : '0%',
                      backgroundColor: deathBarColor,
                      boxShadow: `0 0 10px ${deathBarColor}80`,
                    }}
                  />
                </div>
                <span className="death-percentage" style={{ color: deathBarColor }}>
                  {result.deathFlag.percentage}%
                </span>
              </div>
              <p className="panel-desc">→ "{result.deathFlag.description}"</p>
            </div>
          </div>
        </div>

        {/* Quote panel */}
        <div className={`quote-panel ${revealStage >= 8 ? 'visible' : ''}`}>
          <div className="quote-header">Komiko-chan の転生鑑定</div>
          <p className="quote-text">「{result.quote}」</p>
          <div className="rarity-stat">
            <span className="rarity-label" style={{ color: rarityColor }}>{result.class.rarity}</span>
            <span className="rarity-detail">· Only {rarityPercent}% of adventurers got this class</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className={`actions ${revealStage >= 8 ? 'visible' : ''}`}>
          {/* Roll count */}
          {rollCount > 1 && (
            <p className="roll-count-info">転生回数: {rollCount}回</p>
          )}

          {/* Reroll - most prominent */}
          <button className="reroll-btn" onClick={onReroll}>
            <span>🎲</span> 転生やり直し
            <span className="reroll-sub">Re-roll</span>
          </button>

          {!isSSR && rollCount >= 2 && (
            <p className="ssr-hint">SSR職業はまだ出てない... もう一回？</p>
          )}

          {isSSR && (
            <p className="ssr-congrats">✦ 你是被选中的転生者！ ✦</p>
          )}

          {/* Export buttons */}
          <div className="export-buttons">
            {isIOS ? (
              <button className="share-btn" onClick={handleShare}>
                📤 Share
              </button>
            ) : (
              <>
                <button className="save-btn" onClick={handleSaveImage}>
                  💾 Save Image
                </button>
                <button className="share-btn" onClick={handleShare}>
                  📤 Share
                </button>
              </>
            )}
          </div>

          {/* Social prompts */}
          <div className="social-prompts">
            <p className="social-prompt">
              Tag someone who'd definitely be a {result.class.name_ja}
            </p>
          </div>

          {/* Community links */}
          <div className="community-links">
            <p className="community-text">
              <a href="https://komiko.app/tags/IsekaiReborn" target="_blank" rel="noopener noreferrer">
                Explore other people's Isekai Reborn
              </a>
              {' or '}
              <a href="https://komiko.app/publish?tags=IsekaiReborn" target="_blank" rel="noopener noreferrer">
                share yours to the community
              </a>
            </p>
          </div>

          {/* Komiko download area */}
          <a
            href={/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ? 'https://komiko.app/download' : 'https://komiko.app'}
            target="_blank"
            rel="noopener noreferrer"
            className="komiko-promo"
          >
            <div className="promo-content">
              <h3 className="promo-title">Create your anime universe</h3>
              <p className="promo-desc">
                Design original characters, generate anime art, and roleplay your stories!
              </p>
              <span className="promo-cta">
                {/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
                  ? 'Download Komiko — FREE'
                  : 'Open Komiko'}
              </span>
            </div>
          </a>
        </div>
      </div>

      {/* Hidden share card for rendering */}
      {showShareCard && (
        <div style={{ position: 'fixed', left: '-9999px', top: 0 }}>
          <ShareCard
            id="share-card-render"
            ref={shareCardRef}
            result={result}
            userName={userName}
            rarityPercent={rarityPercent}
          />
        </div>
      )}
    </div>
  )
}

export default ResultPage
