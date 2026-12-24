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

function App() {
  const [messages, setMessages] = useState([STARTING_MESSAGE])
  const [draft, setDraft] = useState('')
  const [faqs, setFaqs] = useState(FAQS)
  const [faqSource, setFaqSource] = useState('demo')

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

  function sendMessage(text) {
    const trimmed = text.trim()
    if (!trimmed) return
    const reply = { from: 'bot', text: getDemoReply(trimmed) }
    setMessages((prev) => [...prev, { from: 'user', text: trimmed }, reply])
    setDraft('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage(draft)
  }

  return (
    <div className="app">
      <header className="site-header">
        <div className="brand">Sahaay</div>
        <span className="demo-label">Demo data</span>
      </header>

      <main>
        <section className="hero">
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
            {faqs.map((faq) => (
              <article className="faq-card" key={faq.id ?? faq.question}>
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
                <button type="button" onClick={() => sendMessage(faq.question)}>
                  Ask this
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="chat" aria-labelledby="chat-heading">
          <h2 id="chat-heading">Chat with Sahaay</h2>
          <div className="chat-log" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={`bubble ${message.from}`}>
                {message.text}
              </div>
            ))}
          </div>
          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Type a question, e.g. how do I reset my password?"
              aria-label="Message"
            />
            <button type="submit">Send</button>
          </form>
          <p className="note">Replies are canned demo text. No AI or real data is used.</p>
        </section>
      </main>

      <footer className="site-footer">Sahaay demo. Fictional data only.</footer>
    </div>
  )
}

export default App
