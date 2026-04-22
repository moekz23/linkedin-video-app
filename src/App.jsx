import { useState } from 'react'
import Sidebar from './components/Sidebar'
import PostForm from './components/PostForm'
import OutputPanel from './components/OutputPanel'
import ReviewQueue from './components/ReviewQueue'
import './App.css'

const POST_TYPES = [
  {
    id: 'influencer',
    label: 'Influencer Marketing',
    description: 'Photo post — industry data, trends, CPMs, niches',
    icon: '📊'
  },
  {
    id: 'documentary',
    label: 'Documentary',
    description: 'Video post — candid startup footage',
    icon: '🎥'
  },
  {
    id: 'flashback',
    label: 'Flashback',
    description: "Video post — Kazzy's YouTube era, bridged to now",
    icon: '⏪'
  },
  {
    id: 'icp',
    label: 'ICP Pain Points',
    description: 'Brand pain points that Dreamwell solves',
    icon: '🎯'
  }
]

export default function App() {
  const [activeType, setActiveType] = useState('influencer')
  const [queueActive, setQueueActive] = useState(false)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [refreshSignal, setRefreshSignal] = useState(0)

  const handleGenerate = async (inputs) => {
    setLoading(true)
    setResult(null)
    setError(null)

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postType: activeType, inputs })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Unknown error')
      setResult(data.result)
      setRefreshSignal(s => s + 1)

      if (activeType === 'documentary' && inputs.clipName) {
        fetch('/api/clips/mark-used', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: inputs.clipName })
        })
      }
      if (activeType === 'flashback' && inputs.clipName) {
        fetch('/api/flashback-videos/mark-used', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: inputs.clipName })
        })
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleAddToQueue = async () => {
    if (!result) return
    const res = await fetch('/api/queue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postType: activeType, result })
    })
    if (!res.ok) throw new Error('Failed to add to queue')
  }

  const handleSelectType = (id) => {
    setActiveType(id)
    setQueueActive(false)
    setResult(null)
    setError(null)
  }

  const activeTypeData = POST_TYPES.find(t => t.id === activeType)

  return (
    <div className="app">
      <Sidebar
        types={POST_TYPES}
        activeId={activeType}
        onSelect={handleSelectType}
        onQueue={() => setQueueActive(true)}
        queueActive={queueActive}
      />
      <main className="main">
        {queueActive ? (
          <>
            <div className="main-header">
              <span className="main-icon">📋</span>
              <div>
                <h1 className="main-title">Review Queue</h1>
                <p className="main-desc">Approve or reject generated drafts before publishing</p>
              </div>
            </div>
            <div className="main-body">
              <ReviewQueue />
            </div>
          </>
        ) : (
          <>
            <div className="main-header">
              <span className="main-icon">{activeTypeData.icon}</span>
              <div>
                <h1 className="main-title">{activeTypeData.label}</h1>
                <p className="main-desc">{activeTypeData.description}</p>
              </div>
            </div>
            <div className="main-body">
              <PostForm
                postType={activeType}
                onGenerate={handleGenerate}
                loading={loading}
                refreshSignal={refreshSignal}
              />
              {(result || error) && (
                <OutputPanel
                  result={result}
                  error={error}
                  postType={activeType}
                  onAddToQueue={handleAddToQueue}
                />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
