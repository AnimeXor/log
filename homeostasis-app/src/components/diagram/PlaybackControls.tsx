import type { Timeline } from '../../lib/useTimeline';
import { Icon } from '../ui';

const SPEEDS = [0.5, 1, 1.5, 2];

export function PlaybackControls({ tl, onShowAgain }: { tl: Timeline; onShowAgain?: () => void }) {
  const fmt = (s: number) => `${s.toFixed(1)}s`;
  return (
    <div className="pb" role="group" aria-label="Animation controls">
      <div className="pb__row">
        <button type="button" className="btn btn--icon" onClick={tl.prev} aria-label="Previous step" disabled={tl.time <= 0}>
          <Icon name="prev" />
        </button>
        <button type="button" className="btn btn--icon btn--primary" onClick={tl.toggle} aria-label={tl.playing ? 'Pause' : 'Play'}>
          <Icon name={tl.playing ? 'pause' : 'play'} />
        </button>
        <button type="button" className="btn btn--icon" onClick={tl.next} aria-label="Next step" disabled={tl.time >= tl.duration}>
          <Icon name="next" />
        </button>
        <button type="button" className="btn btn--icon" onClick={tl.replayStep} aria-label="Replay current step">
          <Icon name="replay" />
        </button>
        <button type="button" className="btn btn--icon" onClick={() => { tl.pause(); tl.seek(0); }} aria-label="Return to starting state">
          <Icon name="restart" />
        </button>
        <div className="pb__speed" role="radiogroup" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={tl.speed === s} className={tl.speed === s ? 'on' : ''} onClick={() => tl.setSpeed(s)}>
              {s}×
            </button>
          ))}
        </div>
        {onShowAgain ? (
          <button type="button" className="btn btn--sm btn--accent" onClick={onShowAgain}>
            Show me again
          </button>
        ) : null}
      </div>
      <div className="pb__scrub">
        <input
          type="range"
          min={0}
          max={tl.duration}
          step={0.01}
          value={tl.time}
          aria-label="Timeline scrubber"
          aria-valuetext={`${fmt(tl.time)} of ${fmt(tl.duration)}`}
          onChange={(e) => {
            tl.pause();
            tl.seek(Number(e.target.value));
          }}
          style={{ ['--pct' as string]: `${(tl.time / tl.duration) * 100}%` }}
        />
        <div className="pb__ticks" aria-hidden="true">
          {tl.steps.map((s, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              className={`pb__tick${i === tl.stepIndex ? ' on' : ''}`}
              style={{ left: `${(s.at / tl.duration) * 100}%` }}
              title={s.label}
              onClick={() => { tl.pause(); tl.seek(s.at); }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
