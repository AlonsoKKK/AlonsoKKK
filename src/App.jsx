import { useState, useRef, useCallback } from 'react'
import HomePage from './components/HomePage'
import TransitionAnimation from './components/TransitionAnimation'
import ResultPage from './components/ResultPage'
import { generateReincarnation } from './utils/api'
import './App.css'

const PHASES = { HOME: 'home', ANIMATING: 'animating', RESULT: 'result' }

function App() {
  const [phase, setPhase] = useState(PHASES.HOME)
  const [result, setResult] = useState(null)
  const [userName, setUserName] = useState('')
  const [rollCount, setRollCount] = useState(0)
  const [totalRebirths, setTotalRebirths] = useState(() => {
    const saved = localStorage.getItem('isekai_total')
    return saved ? parseInt(saved, 10) : Math.floor(Math.random() * 50000) + 28000
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const audioCtxRef = useRef(null)

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = typeof AudioContext !== 'undefined'
        ? new AudioContext()
        : typeof webkitAudioContext !== 'undefined'
          ? new webkitAudioContext()
          : null
    }
    return audioCtxRef.current
  }, [])

  const handleReincarnate = useCallback(async (name) => {
    const currentName = name || userName || ''
    if (name !== undefined) setUserName(currentName)

    const newRollCount = rollCount + 1
    setRollCount(newRollCount)
    setError(null)
    setLoading(true)
    setPhase(PHASES.ANIMATING)

    try {
      const data = await generateReincarnation(currentName, newRollCount)
      setResult(data)
      setTotalRebirths(prev => {
        const next = prev + 1
        localStorage.setItem('isekai_total', next.toString())
        return next
      })
    } catch (err) {
      console.error('Generation failed:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [userName, rollCount])

  const handleAnimationComplete = useCallback(() => {
    if (error) {
      setPhase(PHASES.HOME)
      return
    }
    setPhase(PHASES.RESULT)
  }, [error])

  const handleReroll = useCallback(() => {
    handleReincarnate(userName)
  }, [handleReincarnate, userName])

  const handleBackToHome = useCallback(() => {
    setPhase(PHASES.HOME)
    setResult(null)
    setError(null)
  }, [])

  return (
    <div className="app">
      {phase === PHASES.HOME && (
        <HomePage
          onReincarnate={handleReincarnate}
          totalRebirths={totalRebirths}
          userName={userName}
          setUserName={setUserName}
        />
      )}
      {phase === PHASES.ANIMATING && (
        <TransitionAnimation
          onComplete={handleAnimationComplete}
          loading={loading}
          error={error}
          getAudioCtx={getAudioCtx}
        />
      )}
      {phase === PHASES.RESULT && result && (
        <ResultPage
          result={result}
          userName={userName || '勇者'}
          rollCount={rollCount}
          onReroll={handleReroll}
          onBackToHome={handleBackToHome}
          getAudioCtx={getAudioCtx}
        />
      )}
    </div>
  )
}

export default App
