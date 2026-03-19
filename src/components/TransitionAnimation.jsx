import { useState, useEffect, useRef } from 'react'
import { playTypewriterSound, playDeathSound } from '../utils/sound'
import './TransitionAnimation.css'

const LINES = [
  { text: 'あなたは死んだ。', delay: 0, pause: 800 },
  { text: '...', delay: 0, pause: 600 },
  { text: 'しかし、新たな世界が待っている。', delay: 0, pause: 800 },
  { text: '転生中...', delay: 0, pause: 1200 },
]

function TransitionAnimation({ onComplete, loading, error, getAudioCtx }) {
  const [currentLine, setCurrentLine] = useState(0)
  const [displayedText, setDisplayedText] = useState('')
  const [showFlash, setShowFlash] = useState(false)
  const [allDone, setAllDone] = useState(false)
  const timeoutRef = useRef(null)
  const charIndexRef = useRef(0)

  useEffect(() => {
    // Play death sound at start
    try { playDeathSound(getAudioCtx()) } catch (e) { /* ignore */ }
  }, [])

  // Typewriter effect for current line
  useEffect(() => {
    if (currentLine >= LINES.length) {
      setAllDone(true)
      return
    }

    const line = LINES[currentLine]
    charIndexRef.current = 0
    setDisplayedText('')

    const typeChar = () => {
      if (charIndexRef.current < line.text.length) {
        charIndexRef.current++
        setDisplayedText(line.text.slice(0, charIndexRef.current))
        try { playTypewriterSound(getAudioCtx()) } catch (e) { /* ignore */ }
        timeoutRef.current = setTimeout(typeChar, 60 + Math.random() * 40)
      } else {
        // Pause then move to next line
        timeoutRef.current = setTimeout(() => {
          setCurrentLine(prev => prev + 1)
        }, line.pause)
      }
    }

    timeoutRef.current = setTimeout(typeChar, currentLine === 0 ? 500 : 200)

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [currentLine, getAudioCtx])

  // When all lines done and loading finished, trigger flash + transition
  useEffect(() => {
    if (allDone && !loading) {
      const timer = setTimeout(() => {
        setShowFlash(true)
        setTimeout(() => {
          onComplete()
        }, 600)
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [allDone, loading, onComplete])

  return (
    <div className={`transition-screen ${showFlash ? 'flash' : ''}`}>
      <div className="transition-content">
        {LINES.slice(0, currentLine).map((line, i) => (
          <p key={i} className="transition-line done">{line.text}</p>
        ))}
        {currentLine < LINES.length && (
          <p className="transition-line active">
            {displayedText}
            <span className="cursor">█</span>
          </p>
        )}
      </div>
      {error && (
        <p className="transition-error">
          エラーが発生しました... もう一度試してください
        </p>
      )}
      <div className="scanlines" />
    </div>
  )
}

export default TransitionAnimation
