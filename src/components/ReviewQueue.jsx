import { useState, useEffect } from 'react'

const TYPE_LABELS = {
  influencer: 'Influencer Marketing',
  documentary: 'Documentary',
  flashback: 'Flashback',
  icp: 'ICP Pain Points',
  hot_take: 'Hot Take',
  milestone: 'Milestone'
}

export default function ReviewQueue() {
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchQueue = () => {
    fetch('/api/queue')
      .then(r => r.json())
      .then(data => setQueue(data.queue || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchQueue() }, [])

  const updateStatus = async (id, status) => {
    await fetch(`/api/queue/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    }).catch(() => {})
    fetchQueue()
  }

  const deleteItem = async (id) => {
    await fetch(`/api/queue/${id}`, { method: 'DELETE' }).catch(() => {})
    fetchQueue()
  }

  if (loading) return <div className="queue-empty">Loading queue...</div>
  if (!queue.length) return <div className="queue-empty">No posts in the queue yet. Generate a post and click "Add to Queue".</div>

  const pending = queue.filter(q => q.status === 'pending')
  const approved = queue.filter(q => q.status === 'approved')
  const rejected = queue.filter(q => q.status === 'rejected')

  return (
    <div className="queue-list">
      {pending.length > 0 && <div className="queue-section-label">Pending</div>}
      {pending.map(item => <QueueCard key={item.id} item={item} onStatus={updateStatus} onDelete={deleteItem} />)}
      {approved.length > 0 && <div className="queue-section-label">Approved</div>}
      {approved.map(item => <QueueCard key={item.id} item={item} onStatus={updateStatus} onDelete={deleteItem} />)}
      {rejected.length > 0 && <div className="queue-section-label">Rejected</div>}
      {rejected.map(item => <QueueCard key={item.id} item={item} onStatus={updateStatus} onDelete={deleteItem} />)}
    </div>
  )
}

function QueueCard({ item, onStatus, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const copy = item.result?.post_copy || ''
  const preview = copy.length > 180 ? copy.slice(0, 180) + '…' : copy

  return (
    <div className={`queue-card queue-card--${item.status}`}>
      <div className="queue-card-header">
        <div className="queue-card-meta">
          <span className="queue-card-type">{TYPE_LABELS[item.postType] || item.postType}</span>
          <span className="queue-card-date">
            {new Date(item.createdAt).toLocaleDateString('en-CA', {
              month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            })}
          </span>
        </div>
        <span className={`queue-badge queue-badge--${item.status}`}>{item.status}</span>
      </div>

      {copy && (
        <p className="queue-card-copy">{expanded ? copy : preview}</p>
      )}
      {copy.length > 180 && (
        <button className="queue-expand-btn" onClick={() => setExpanded(e => !e)}>
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}

      <div className="queue-card-actions">
        {item.status !== 'approved' && (
          <button className="queue-btn queue-btn--approve" onClick={() => onStatus(item.id, 'approved')}>
            Approve
          </button>
        )}
        {item.status !== 'rejected' && (
          <button className="queue-btn queue-btn--reject" onClick={() => onStatus(item.id, 'rejected')}>
            Reject
          </button>
        )}
        {item.status !== 'pending' && (
          <button className="queue-btn queue-btn--neutral" onClick={() => onStatus(item.id, 'pending')}>
            Reset
          </button>
        )}
        <button className="queue-btn queue-btn--delete" onClick={() => onDelete(item.id)}>
          Delete
        </button>
      </div>
    </div>
  )
}
