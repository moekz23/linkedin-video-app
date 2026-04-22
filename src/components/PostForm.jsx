import { useState, useEffect, useRef } from 'react'

const INITIAL_STATE = {
  influencer: { topic: '', niche: '', data: '' },
  documentary: { transcript: '', angle: '', clipName: '' },
  flashback: { transcript: '', connection: '', clipName: '' },
  icp: { context: '' }
}

export default function PostForm({ postType, onGenerate, loading, refreshSignal }) {
  const [inputs, setInputs] = useState(INITIAL_STATE[postType] || {})

  useEffect(() => {
    setInputs(INITIAL_STATE[postType] || {})
  }, [postType])

  const set = (key, val) => setInputs(prev => ({ ...prev, [key]: val }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onGenerate(inputs)
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      {postType === 'influencer' && <InfluencerFields inputs={inputs} set={set} />}
      {postType === 'documentary' && <DocumentaryFields inputs={inputs} set={set} refreshSignal={refreshSignal} />}
      {postType === 'flashback' && <FlashbackFields inputs={inputs} set={set} refreshSignal={refreshSignal} />}
      {postType === 'icp' && <ICPFields inputs={inputs} set={set} />}

      <button type="submit" className="btn-generate" disabled={loading}>
        {loading ? 'Generating...' : 'Generate Post'}
      </button>
    </form>
  )
}

function InfluencerFields({ inputs, set }) {
  return (
    <>
      <div className="form-field">
        <label className="form-label">Topic / Angle *</label>
        <p className="form-sublabel">A specific trend, insight, or data point to anchor the post</p>
        <input
          className="form-input"
          placeholder="e.g. CPM inflation in gaming niches Q1 2025"
          value={inputs.topic}
          onChange={e => set('topic', e.target.value)}
          required
        />
      </div>
      <div className="form-field">
        <label className="form-label">Niche or Influencer Focus</label>
        <p className="form-sublabel">Optional — leave blank for a general industry angle</p>
        <input
          className="form-input"
          placeholder="e.g. beauty, gaming, finance micro-influencers"
          value={inputs.niche}
          onChange={e => set('niche', e.target.value)}
        />
      </div>
      <div className="form-field">
        <label className="form-label">Data or Context to Reference</label>
        <p className="form-sublabel">Optional — paste any stats, API data, or notes you want Claude to use</p>
        <textarea
          className="form-textarea"
          placeholder="Paste influencer data, market stats, or any relevant context..."
          value={inputs.data}
          onChange={e => set('data', e.target.value)}
        />
      </div>
    </>
  )
}

function DocumentaryFields({ inputs, set, refreshSignal }) {
  const [clips, setClips] = useState([])
  const [loadingClips, setLoadingClips] = useState(true)
  const [selectedName, setSelectedName] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('unused')
  const [suggestedAngles, setSuggestedAngles] = useState([])
  const [loadingAngles, setLoadingAngles] = useState(false)
  const transcriptRef = useRef('')

  const fetchClips = () => {
    fetch('/api/clips')
      .then(r => r.json())
      .then(data => setClips(data.clips || []))
      .catch(() => setClips([]))
      .finally(() => setLoadingClips(false))
  }

  useEffect(() => { fetchClips() }, [])

  useEffect(() => {
    if (refreshSignal > 0) fetchClips()
  }, [refreshSignal])

  const handleSelect = (clip) => {
    transcriptRef.current = clip.transcript
    setSelectedName(clip.name)
    setSuggestedAngles([])
    set('angle', '')
    set('clipName', clip.name)
    set('transcript', clip.transcript)
  }

  const handleSuggestAngles = async () => {
    const transcript = transcriptRef.current
    if (!transcript) return
    setLoadingAngles(true)
    setSuggestedAngles([])
    try {
      const res = await fetch('/api/suggest-angles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript })
      })
      const data = await res.json()
      setSuggestedAngles(data.angles || [])
    } catch { }
    setLoadingAngles(false)
  }

  const selectedClip = clips.find(c => c.name === selectedName)
  const unusedClips = clips.filter(c => !c.used)
  const usedClips = clips.filter(c => c.used)
  const activeList = filter === 'unused' ? unusedClips : filter === 'used' ? usedClips : clips
  const filtered = activeList.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.people && c.people.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <>
      <div className="form-field">
        <label className="form-label">Select Clip</label>
        <p className="form-sublabel">
          {loadingClips ? 'Loading clips...' : `${unusedClips.length} unused · ${usedClips.length} used`}
        </p>

        <div className="flashback-browser">
          <input
            className="form-input"
            placeholder="Search by title or person..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="flashback-filter-tabs">
            {[
              { key: 'unused', label: `Unused (${unusedClips.length})` },
              { key: 'all', label: `All (${clips.length})` },
              { key: 'used', label: `Used (${usedClips.length})` }
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={`flashback-tab${filter === key ? ' active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flashback-grid">
            {filtered.length === 0 && (
              <p className="flashback-empty">No clips match.</p>
            )}
            {filtered.map(c => (
              <button
                key={c.name}
                type="button"
                className={`flashback-card${c.used ? ' used' : ''}${selectedName === c.name ? ' selected' : ''}`}
                onClick={() => handleSelect(c)}
              >
                {c.used && <span className="flashback-used-badge">Used</span>}
                <span className="flashback-card-title">{c.name}</span>
                {c.people && (
                  <span className="flashback-card-meta">{c.people}</span>
                )}
                {c.description && (
                  <span className="flashback-card-excerpt">
                    {c.description.slice(0, 70).trim()}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {selectedClip && (
        <div className="clip-meta">
          {selectedClip.description && <p><strong>Description:</strong> {selectedClip.description}</p>}
          {selectedClip.thumbnailText && !["don't use", 'n/a'].includes(selectedClip.thumbnailText.toLowerCase()) && (
            <p><strong>Suggested hook:</strong> {selectedClip.thumbnailText}</p>
          )}
          {selectedClip.timestamps && <p><strong>Suggested timestamps:</strong> {selectedClip.timestamps}</p>}
        </div>
      )}

      <div className="form-field">
        <label className="form-label">Transcript *</label>
        <p className="form-sublabel">Auto-filled from clip selection, or paste manually</p>
        <textarea
          className="form-textarea tall"
          placeholder="Select a clip above or paste a transcript here..."
          value={inputs.transcript}
          onChange={e => set('transcript', e.target.value)}
          required
        />
      </div>

      <div className="form-field">
        <label className="form-label">Angle or Theme</label>
        <p className="form-sublabel">Type your own or let Claude suggest options from the transcript</p>
        <div style={{ display: 'flex', gap: '8px', marginBottom: suggestedAngles.length ? '10px' : '0' }}>
          <input
            className="form-input"
            style={{ flex: 1 }}
            placeholder="e.g. trust within the team, building in public..."
            value={inputs.angle}
            onChange={e => set('angle', e.target.value)}
          />
          <button
            type="button"
            className="btn-suggest"
            onClick={handleSuggestAngles}
            disabled={!inputs.transcript || loadingAngles}
          >
            {loadingAngles ? '...' : 'Suggest'}
          </button>
        </div>
        {suggestedAngles.length > 0 && (
          <div className="angle-chips">
            {suggestedAngles.map((a, i) => (
              <button
                key={i}
                type="button"
                className={`angle-chip${inputs.angle === a ? ' active' : ''}`}
                onClick={() => set('angle', a)}
              >
                {a}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

function FlashbackFields({ inputs, set, refreshSignal }) {
  const [videos, setVideos] = useState([])
  const [loadingVideos, setLoadingVideos] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('unused')
  const [selectedName, setSelectedName] = useState('')
  const [suggestedConnections, setSuggestedConnections] = useState([])
  const [loadingConnections, setLoadingConnections] = useState(false)
  const transcriptRef = useRef('')

  const fetchVideos = () => {
    fetch('/api/flashback-videos')
      .then(r => r.json())
      .then(data => setVideos(data.videos || []))
      .catch(() => setVideos([]))
      .finally(() => setLoadingVideos(false))
  }

  useEffect(() => { fetchVideos() }, [])

  useEffect(() => {
    if (refreshSignal > 0) fetchVideos()
  }, [refreshSignal])

  const handleSelect = (video) => {
    transcriptRef.current = video.transcript
    setSelectedName(video.name)
    set('transcript', video.transcript)
    set('clipName', video.name)
    setSuggestedConnections([])
    set('connection', '')
  }

  const handleSuggestConnections = async () => {
    const transcript = transcriptRef.current
    if (!transcript) return
    setLoadingConnections(true)
    setSuggestedConnections([])
    try {
      const res = await fetch('/api/suggest-connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript })
      })
      const data = await res.json()
      setSuggestedConnections(data.connections || [])
    } catch { }
    setLoadingConnections(false)
  }

  const unused = videos.filter(v => !v.used)
  const used = videos.filter(v => v.used)
  const activeList = filter === 'unused' ? unused : filter === 'used' ? used : videos
  const filtered = activeList.filter(v =>
    v.name.toLowerCase().includes(search.toLowerCase())
  )

  const selectedVideo = videos.find(v => v.name === selectedName)

  function formatCount(n) {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
    if (n >= 1000) return `${(n / 1000).toFixed(0)}K`
    return String(n)
  }

  return (
    <>
      <div className="form-field">
        <label className="form-label">Select YouTube Video</label>
        <p className="form-sublabel">
          {loadingVideos ? 'Loading...' : `${unused.length} unused · ${used.length} used · ${videos.length} total`}
        </p>

        <div className="flashback-browser">
          <input
            className="form-input"
            placeholder="Search by title..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="flashback-filter-tabs">
            {[
              { key: 'unused', label: `Unused (${unused.length})` },
              { key: 'all', label: `All (${videos.length})` },
              { key: 'used', label: `Used (${used.length})` }
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={`flashback-tab${filter === key ? ' active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flashback-grid">
            {filtered.length === 0 && (
              <p className="flashback-empty">No videos match.</p>
            )}
            {filtered.map(v => (
              <button
                key={v.name}
                type="button"
                className={`flashback-card${v.used ? ' used' : ''}${selectedName === v.name ? ' selected' : ''}`}
                onClick={() => handleSelect(v)}
              >
                {v.used && <span className="flashback-used-badge">Used</span>}
                <span className="flashback-card-title">{v.name}</span>
                <span className="flashback-card-excerpt">
                  {v.transcript.slice(0, 80).trim()}
                </span>
                {v.meta && (v.meta.views || v.meta.likes) && (
                  <span className="flashback-card-meta">
                    {v.meta.views ? formatCount(v.meta.views) + ' views' : ''}
                    {v.meta.views && v.meta.likes ? ' · ' : ''}
                    {v.meta.likes ? formatCount(v.meta.likes) + ' likes' : ''}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {selectedVideo && (
        <div className="clip-meta">
          <p><strong>Selected:</strong> {selectedVideo.name}</p>
          {selectedVideo.meta?.uploadDate && (
            <p><strong>Uploaded:</strong> {selectedVideo.meta.uploadDate}</p>
          )}
          {selectedVideo.meta?.views && (
            <p><strong>Views:</strong> {selectedVideo.meta.views.toLocaleString()}</p>
          )}
          {selectedVideo.meta?.url && (
            <p>
              <strong>URL:</strong>{' '}
              <a href={selectedVideo.meta.url} target="_blank" rel="noreferrer" style={{ color: '#4f46e5' }}>
                {selectedVideo.meta.url}
              </a>
            </p>
          )}
          <p style={{ marginTop: '6px', fontSize: '12px', color: '#9ca3af', lineHeight: 1.5, fontStyle: 'italic' }}>
            "{selectedVideo.transcript.slice(0, 220).trim()}..."
          </p>
        </div>
      )}

      <div className="form-field">
        <label className="form-label">Connection to Dreamwell Today</label>
        <p className="form-sublabel">Optional — or let Claude find the connection from the transcript</p>
        <div style={{ display: 'flex', gap: '8px', marginBottom: suggestedConnections.length ? '10px' : '0' }}>
          <input
            className="form-input"
            style={{ flex: 1 }}
            placeholder="e.g. early exposure to brand deals, understanding creator mindset"
            value={inputs.connection}
            onChange={e => set('connection', e.target.value)}
          />
          <button
            type="button"
            className="btn-suggest"
            onClick={handleSuggestConnections}
            disabled={!inputs.transcript || loadingConnections}
          >
            {loadingConnections ? '...' : 'Find'}
          </button>
        </div>
        {suggestedConnections.length > 0 && (
          <>
            <div className="angle-chips">
              {suggestedConnections.map((c, i) => {
                const label = typeof c === 'string' ? c : c.label
                return (
                  <button
                    key={i}
                    type="button"
                    className={`angle-chip${inputs.connection === label ? ' active' : ''}`}
                    onClick={() => set('connection', inputs.connection === label ? '' : label)}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            {(() => {
              const active = suggestedConnections.find(c =>
                (typeof c === 'string' ? c : c.label) === inputs.connection
              )
              const quote = active && typeof active === 'object' ? active.quote : null
              return quote ? (
                <div className="connection-quote">
                  <p className="connection-quote-label">From the transcript</p>
                  <p className="connection-quote-text">"{quote}"</p>
                </div>
              ) : null
            })()}
          </>
        )}
      </div>

      {!inputs.transcript && (
        <p style={{ fontSize: '12px', color: '#f59e0b', margin: 0 }}>Select a video above to continue.</p>
      )}
    </>
  )
}

const PAIN_POINTS = [
  'Brands overpaying because they have no CPM benchmarks',
  'Influencer fraud: fake followers, bought views, inflated engagement',
  'Picking influencers by follower count instead of audience quality',
  'No visibility into whether a sponsorship actually drove results',
  'Manual, time-consuming outreach and negotiation',
  "Mismatched audiences — influencer viewers don't match the brand's customer",
  'Managers and agencies inflating influencer rates',
  'Brands running one-off deals instead of building real partnerships',
  'No benchmark data to compare influencers across niches',
  'Gut-feel decisions instead of data-driven influencer matching'
]

function ICPFields({ inputs, set }) {
  const randomize = () => {
    const current = inputs.context
    const options = PAIN_POINTS.filter(p => p !== current)
    set('context', options[Math.floor(Math.random() * options.length)])
  }

  return (
    <>
      <p className="form-sublabel" style={{ fontSize: '13px', color: '#6b7280', lineHeight: '1.5' }}>
        Pick a pain point below, randomize, or leave blank and Claude will choose.
      </p>
      <div className="form-field">
        <label className="form-label">Focus Area</label>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
          <input
            className="form-input"
            style={{ flex: 1 }}
            placeholder="Leave blank to let Claude choose..."
            value={inputs.context}
            onChange={e => set('context', e.target.value)}
          />
          <button type="button" className="btn-suggest" onClick={randomize}>
            Randomize
          </button>
        </div>
        <div className="angle-chips">
          {PAIN_POINTS.map((p, i) => (
            <button
              key={i}
              type="button"
              className={`angle-chip${inputs.context === p ? ' active' : ''}`}
              onClick={() => set('context', inputs.context === p ? '' : p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

