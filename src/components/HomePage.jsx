import { useState, useEffect } from 'react'
import './HomePage.css'

const PARTICLES_COUNT = 30

function HomePage({ onReincarnate, totalRebirths, userName, setUserName }) {
  const [particles] = useState(() =>
    Array.from({ length: PARTICLES_COUNT }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 3 + 1,
      duration: Math.random() * 8 + 4,
      delay: Math.random() * 5,
    }))
  )
  const [displayCount, setDisplayCount] = useState(totalRebirths)

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setDisplayCount(prev => prev + Math.floor(Math.random() * 3) + 1)
      }
    }, 3000 + Math.random() * 5000)
    return () => clearInterval(interval)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    onReincarnate(userName)
  }

  return (
    <div className="home-page">
      {/* Floating pixel particles */}
      <div className="particles">
        {particles.map(p => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Scanlines overlay */}
      <div className="scanlines" />

      <div className="home-content">
        {/* Powered by Komiko */}
        <a href="https://komiko.app" target="_blank" rel="noopener noreferrer" className="powered-by">
          Powered by Komiko
        </a>

        {/* Title */}
        <div className="title-section">
          <h1 className="main-title">異世界転生ガチャ</h1>
          <p className="subtitle">What class will you reincarnate as?</p>
          <p className="title-en">My Isekai Reborn</p>
        </div>

        {/* Name input */}
        <form className="name-form" onSubmit={handleSubmit}>
          <label className="name-label">勇者の名前</label>
          <input
            type="text"
            className="name-input"
            placeholder="名無し勇者"
            value={userName}
            onChange={e => setUserName(e.target.value)}
            maxLength={20}
          />
        </form>

        {/* Main button */}
        <button className="reincarnate-btn" onClick={() => onReincarnate(userName)}>
          <span className="btn-icon">⚔️</span>
          <span className="btn-text">転生する</span>
          <span className="btn-sub">Reincarnate Me</span>
        </button>

        {/* Counter */}
        <div className="rebirth-counter">
          <span className="counter-label">已有</span>
          <span className="counter-number">{displayCount.toLocaleString()}</span>
          <span className="counter-label">人転生</span>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="home-footer">
        <a href="https://komiko.app" target="_blank" rel="noopener noreferrer">
          komiko.app
        </a>
      </div>
    </div>
  )
}

export default HomePage
