import { useEffect, useRef } from 'react'
import './App.css'
import { COLS, fillRatio } from './game/logic'
import { useGame } from './game/store'

function useDropTimer(phase: string, onDrop: () => void) {
  useEffect(() => {
    if (phase !== 'playing') return
    const id = window.setInterval(onDrop, 700)
    return () => window.clearInterval(id)
  }, [phase, onDrop])
}

function App() {
  const board = useGame((s) => s.board)
  const score = useGame((s) => s.score)
  const best = useGame((s) => s.best)
  const combo = useGame((s) => s.combo)
  const phase = useGame((s) => s.phase)
  const start = useGame((s) => s.start)
  const restart = useGame((s) => s.restart)
  const pause = useGame((s) => s.pause)
  const resume = useGame((s) => s.resume)
  const muted = useGame((s) => s.muted)
  const toggleMute = useGame((s) => s.toggleMute)
  const tap = useGame((s) => s.tap)
  const dropRow = useGame((s) => s.dropRow)
  const clearing = useGame((s) => s.clearing)
  const bomb = useGame((s) => s.bomb)
  const useBomb = useGame((s) => s.useBomb)

  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.changedTouches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return
    const t = e.changedTouches[0]
    const dy = t.clientY - touchStart.current.y
    const dx = t.clientX - touchStart.current.x
    touchStart.current = null
    if (Math.abs(dy) > 60 && dy > Math.abs(dx)) {
      if (dy > 0 && phase === 'playing') pause()
      else if (dy < 0 && phase === 'paused') resume()
    }
  }

  const clearingKeys = new Set(clearing.map(([r, c]) => `${r}:${c}`))
  useDropTimer(clearing.length > 0 ? 'paused' : phase, dropRow)

  const fill = fillRatio(board)
  const fillClass = fill > 0.85 ? 'danger' : fill > 0.6 ? 'warn' : ''

  return (
    <main className="game">
      <header className="hud">
        <div className="stat">
          <span className="stat-label">Очки</span>
          <span className="stat-value" data-testid="score">
            {score}
          </span>
        </div>
        <h1 className="title">Цветной Каскад</h1>
        <div className="hud-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            data-testid="mute"
            aria-pressed={muted}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={phase === 'paused' ? resume : pause}
            data-testid="pause"
            disabled={phase !== 'playing' && phase !== 'paused'}
            aria-label={phase === 'paused' ? 'Продолжить' : 'Пауза'}
          >
            {phase === 'paused' ? '▶' : '⏸'}
          </button>
        </div>
        <div className="stat">
          <span className="stat-label">Рекорд</span>
          <span className="stat-value" data-testid="best">
            {best}
          </span>
        </div>
      </header>

      <div
        className={`stok ${fillClass}`}
        role="progressbar"
        aria-label="Заполнение поля"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fill * 100)}
        data-testid="stok"
      >
        <div className="stok-fill" style={{ width: `${fill * 100}%` }} />
      </div>

      <div className="board-wrap">
        <div
          className="board"
          data-testid="board"
          style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {board.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}:${c}`}
                type="button"
                className={`cell${cell ? ` cell--${cell}` : ''}${
                  clearingKeys.has(`${r}:${c}`) ? ' cell--clearing' : ''
                }`}
                onClick={() => tap(r, c)}
                disabled={phase !== 'playing' || clearing.length > 0}
                aria-disabled={phase !== 'playing'}
                aria-label={cell ? `drop ${cell}` : 'empty'}
              />
            )),
          )}
        </div>

        {bomb !== null && phase === 'playing' && clearing.length === 0 && (
          <button
            type="button"
            className={`bomb bomb--${bomb.color}`}
            onClick={useBomb}
            data-testid="bomb"
            aria-label="Взорвать капли выбранного цвета"
          >
            <span className="bomb-icon" aria-hidden="true" />
          </button>
        )}

        {combo > 1 && phase === 'playing' && (
          <div className="combo combo--cascade" data-testid="combo">
            Каскад x{combo}
          </div>
        )}

        {phase === 'ready' && (
          <div className="overlay" data-testid="start-screen">
            <h2>Цветной Каскад</h2>
            <p>
              Тапай по группам из двух и более капель одного цвета, чтобы они
              лопались. Не дай полю заполниться.
            </p>
            <button type="button" className="cta" onClick={start}>
              Играть
            </button>
          </div>
        )}

        {phase === 'paused' && (
          <div className="overlay" data-testid="pause-screen">
            <h2>Пауза</h2>
            <p>Свайп вниз — пауза, свайп вверх — продолжить.</p>
            <button type="button" className="cta" onClick={resume}>
              Продолжить
            </button>
            <button type="button" className="cta cta--ghost" onClick={restart}>
              Заново
            </button>
          </div>
        )}

        {phase === 'over' && (
          <div className="overlay" data-testid="over-screen">
            <h2>Поле переполнено</h2>
            <p>
              Очки: <strong>{score}</strong>
              <br />
              Рекорд: <strong>{best}</strong>
            </p>
            <button type="button" className="cta" onClick={restart}>
              Ещё раз
            </button>
          </div>
        )}
      </div>

      <footer className="hint">
        {bomb !== null
          ? 'Бомба взрывает все капли её цвета'
          : 'Тапай по группам одинаковых цветов'}
      </footer>
    </main>
  )
}

export default App
