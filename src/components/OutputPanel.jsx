import { useState, useEffect } from 'react'
import ChartPreview from './ChartPreview'

export default function OutputPanel({ result, error, postType, onAddToQueue }) {
  const [queued, setQueued] = useState(false)
  const [queueError, setQueueError] = useState(null)

  useEffect(() => {
    setQueued(false)
    setQueueError(null)
  }, [result])

  const handleQueue = async () => {
    setQueueError(null)
    try {
      await onAddToQueue()
      setQueued(true)
      setTimeout(() => setQueued(false), 2500)
    } catch {
      setQueueError('Could not save to queue — check that the server is running.')
    }
  }

  if (error) {
    return (
      <div className="output">
        <div className="error-box">Error: {error}</div>
      </div>
    )
  }

  if (!result) return null

  return (
    <div className="output">
      {result.post_copy && (
        <OutputCard title="Post Copy">
          <p className="output-copy">{result.post_copy}</p>
          <CopyButton text={result.post_copy} />
        </OutputCard>
      )}

      {result.chart_spec && (
        <OutputCard title="Chart Preview">
          <ChartPreview spec={result.chart_spec} />
        </OutputCard>
      )}

      {result.image_direction && (
        <OutputCard title="Image Direction">
          <p className="output-direction">{result.image_direction}</p>
        </OutputCard>
      )}

      {result.kazzy_intro && (
        <OutputCard title="What Kazzy Records Today">
          <p className="output-direction" style={{ fontStyle: 'italic' }}>{result.kazzy_intro}</p>
          <CopyButton text={result.kazzy_intro} label="Copy script" />
        </OutputCard>
      )}

      {result.flashback_clip && (
        <OutputCard title="Flashback Clip">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p className="output-direction"><strong>Video:</strong> {result.flashback_clip.video_title}</p>
            {result.flashback_clip.quote && (
              <p className="output-direction"><strong>Quote to cut to:</strong> <em>"{result.flashback_clip.quote}"</em></p>
            )}
            {result.flashback_clip.timestamp_note && (
              <p className="output-direction"><strong>Where in the video:</strong> {result.flashback_clip.timestamp_note}</p>
            )}
            {result.flashback_clip.why && (
              <p className="output-direction" style={{ color: '#6b7280' }}>{result.flashback_clip.why}</p>
            )}
          </div>
        </OutputCard>
      )}

      {result.video_direction && (
        <OutputCard title="Video Direction">
          <p className="output-direction">{result.video_direction}</p>
        </OutputCard>
      )}

      {result.talking_points && result.talking_points.length > 0 && (
        <OutputCard title="Talking Points from Transcript">
          <ul className="output-talking-points">
            {result.talking_points.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>
        </OutputCard>
      )}

      {result.hashtags && result.hashtags.length > 0 && (
        <OutputCard title="Hashtags">
          <div className="output-hashtags">
            {result.hashtags.map((tag, i) => (
              <span key={i} className="output-tag">
                {tag.startsWith('#') ? tag : `#${tag}`}
              </span>
            ))}
          </div>
          <CopyButton
            text={result.hashtags.map(t => t.startsWith('#') ? t : `#${t}`).join(' ')}
            label="Copy hashtags"
          />
        </OutputCard>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
        <button className="btn-queue" onClick={handleQueue} disabled={queued}>
          {queued ? 'Added to queue' : '+ Add to Queue'}
        </button>
        {queueError && <p style={{ fontSize: '12px', color: '#b91c1c', margin: 0 }}>{queueError}</p>}
      </div>
    </div>
  )
}

function OutputCard({ title, children }) {
  return (
    <div className="output-card">
      <p className="output-card-title">{title}</p>
      {children}
    </div>
  )
}

function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button className="output-copy-btn" onClick={handleCopy}>
      {copied ? 'Copied!' : label}
    </button>
  )
}
