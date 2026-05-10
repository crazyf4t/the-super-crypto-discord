import { useState, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'https://discord-trending-api.onrender.com'

function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  async function fetchData() {
    try {
      const res = await fetch(`${API_URL}/api/trending`)
      if (!res.ok) throw new Error('No data')
      const json = await res.json()
      setData(json)
      setLastUpdate(new Date(json.updatedAt))
    } catch {
      setLoading(false)
    }
    setLoading(false)
  }

  if (loading) return (
    <div className="dashboard">
      <div className="loading">⏳ Loading trending data...</div>
    </div>
  )

  if (!data) return (
    <div className="dashboard">
      <div className="loading">📡 No data yet. Make sure the bot is running!</div>
    </div>
  )

  return (
    <div className="dashboard">
      <header>
        <h1>🔥 Discord Trending</h1>
        <p className="subtitle">Most talked about words across your servers (24h)</p>
        {lastUpdate && <p className="updated">Last updated: {lastUpdate.toLocaleTimeString()}</p>}
      </header>

      <div className="stats">
        <div className="stat-card">
          <span className="stat-number">{data.totalMessages || 0}</span>
          <span className="stat-label">Messages Analyzed</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{data.totalWords || 0}</span>
          <span className="stat-label">Unique Words</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{(data.trending || []).length}</span>
          <span className="stat-label">Top Words</span>
        </div>
      </div>

      <div className="trending-section">
        <h2>📊 Top Trending Words</h2>
        <div className="word-cloud">
          {(data.trending || []).map((item, i) => (
            <div key={item.word} className="word-chip">
              <span className="word-rank">#{i + 1}</span>
              <span className="word-text">{item.word}</span>
              <span className="word-count">{item.count}x</span>
            </div>
          ))}
        </div>
      </div>

      <div className="messages-section">
        <h2>💬 Recent Messages</h2>
        <div className="message-list">
          {(data.lastMessages || []).map((msg) => (
            <div key={msg.id} className="message-card">
              <span className="msg-author">@{msg.author}</span>
              <p className="msg-content">{msg.content}</p>
              <span className="msg-time">{new Date(msg.timestamp).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>

      <footer><p>💜 Powered by Maxy + Discord</p></footer>
    </div>
  )
}

export default App