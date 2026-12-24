import { useEffect, useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase.js'

const FAQS = [
  {
    question: 'How do I reset my password?',
    answer: 'Click "Forgot password" on the login page and follow the link we email you. (Demo answer.)',
  },
  {
    question: 'What are your support hours?',
    answer: 'Our demo team is available Monday to Friday, 9am to 6pm. (Fictional hours.)',
  },
  {
    question: 'How can I track my order?',
    answer: 'Open "My Orders" in your account and select the order number. (Demo answer.)',
  },
]

// Confetti pieces for the New Year celebration. Created once so they stay put across re-renders.
const CONFETTI_COLORS = ['#7c3aed', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#ef4444']
const CONFETTI = Array.from({ length: 90 }, (_, id) => ({
  id,
  left: Math.random() * 100,
  delay: Math.random() * 2,
  duration: 2.6 + Math.random() * 2.4,
  color: CONFETTI_COLORS[id % CONFETTI_COLORS.length],
}))

const STARTING_MESSAGE = {
  from: 'bot',
  text: 'Hi, I am Sahaay, a demo support assistant. Ask a question or pick an FAQ below.',
}

function getDemoReply(text) {
  const lower = text.toLowerCase()
  if (lower.includes('password')) return FAQS[0].answer
  if (lower.includes('hour') || lower.includes('open')) return FAQS[1].answer
  if (lower.includes('order') || lower.includes('track')) return FAQS[2].answer
  return 'Thanks for your message. This is a demo, so I can only answer a few fictional topics.'
}

// Asks the serverless AI endpoint. Returns { answer, source } where source is 'ai' or 'demo'.
async function getReply(text) {
  try {
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: text }),
    })
    if (res.ok) {
      const data = await res.json()
      if (data.answer) return { answer: data.answer, source: 'ai' }
    }
  } catch {
    // Network or dev-server error: fall through to the canned reply.
  }
  return { answer: getDemoReply(text), source: 'demo' }
}

function App() {
  const [messages, setMessages] = useState([STARTING_MESSAGE])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [faqs, setFaqs] = useState(FAQS)
  const [faqSource, setFaqSource] = useState('demo')
  const [celebrating, setCelebrating] = useState(false)

  // Let Escape close the celebration.
  useEffect(() => {
    if (!celebrating) return
    function onKeyDown(event) {
      if (event.key === 'Escape') setCelebrating(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [celebrating])

  // Load published FAQs from Supabase. If Supabase isn't configured or fails,
  // the built-in demo FAQs stay on screen.
  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    async function loadFaqs() {
      const { data, error } = await supabase
        .from('faq_entries')
        .select('id, question, answer')
        .eq('is_published', true)
        .order('created_at', { ascending: true })
      if (cancelled) return
      if (error || !data || data.length === 0) {
        setFaqSource('demo')
        return
      }
      setFaqs(data)
      setFaqSource('supabase')
    }
    loadFaqs()
    return () => {
      cancelled = true
    }
  }, [])

  async function sendMessage(text) {
    const trimmed = text.trim()
    if (!trimmed || busy) return
    setMessages((prev) => [...prev, { from: 'user', text: trimmed }])
    setDraft('')
    setBusy(true)
    const { answer, source } = await getReply(trimmed)
    setMessages((prev) => [
      ...prev,
      { from: 'bot', text: answer, source },
    ])
    setBusy(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage(draft)
  }

  return (
    <div className="app">
      <header className="site-header">
        <div className="brand">Sahaay</div>
        <div className="header-right">
          <span className="demo-label">Demo data</span>
          <button
            type="button"
            className="owner-name"
            onClick={() => setCelebrating(true)}
            aria-label="Samgra Malik. Click for a New Year surprise"
          >
            Samgra Malik
          </button>
        </div>
      </header>

      {celebrating && (
        <div
          className="celebration"
          role="dialog"
          aria-modal="true"
          aria-label="Happy New Year 2027 celebration"
          onClick={() => setCelebrating(false)}
        >
          <div className="confetti" aria-hidden="true">
            {CONFETTI.map((piece) => (
              <span
                key={piece.id}
                className="confetti-piece"
                style={{
                  left: `${piece.left}%`,
                  animationDelay: `${piece.delay}s`,
                  animationDuration: `${piece.duration}s`,
                  background: piece.color,
                }}
              />
            ))}
          </div>
          <div className="celebration-card" onClick={(event) => event.stopPropagation()}>
            <p className="ny-title">Happy New Year 2027! 🎉</p>
            <p className="ny-love">Love u M@tto</p>
            <button type="button" onClick={() => setCelebrating(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      <main>
        <section className="hero">
          <span className="eyebrow">AI-powered support</span>
          <h1>Customer support, made simple</h1>
          <p>Sahaay is a sample support assistant. Every answer here is fictional.</p>
        </section>

        <section className="faq-section" aria-labelledby="faq-heading">
          <h2 id="faq-heading">Frequently asked questions</h2>
          <p className="note">
            {faqSource === 'supabase'
              ? 'Loaded from the Supabase faq_entries table (fictional data).'
              : 'Showing built-in demo FAQs.'}
          </p>
          <div className="faq-grid">
            {faqs.map((faq, index) => (
              <article
                className={`faq-card accent-${index % 4}`}
                key={faq.id ?? faq.question}
              >
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
                <button type="button" onClick={() => sendMessage(faq.question)} disabled={busy}>
                  Ask this
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="chat" aria-labelledby="chat-heading">
          <div className="chat-title">
            <h2 id="chat-heading">Chat with Sahaay</h2>
            <span className="ai-pill">AI</span>
          </div>
          <div className="chat-log" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={`bubble ${message.from}`}>
                {message.text}
                {message.source === 'demo' && <span className="bubble-tag">canned reply</span>}
              </div>
            ))}
            {busy && (
              <div className="bubble bot typing" aria-label="Sahaay is typing">
                <span /><span /><span />
              </div>
            )}
          </div>
          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask anything, e.g. how do I reset my password?"
              aria-label="Message"
              maxLength={500}
            />
            <button type="submit" disabled={busy}>Send</button>
          </form>
          <p className="note">
            Answers come from Claude, grounded in the FAQ entries. If AI is unavailable, a canned demo reply is shown instead.
          </p>
        </section>
      </main>

      <footer className="site-footer">Sahaay demo. Fictional data only.</footer>
    </div>
  )
}

export default App
