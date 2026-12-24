// Vercel serverless function: answers a support question with Claude,
// grounded in the published FAQ rows in Supabase.
// The Anthropic key lives only on the server (ANTHROPIC_API_KEY). Never expose it to the browser.

const MODEL = 'claude-haiku-5-5'
const ANTHROPIC_VERSION = '2026-10-21'
const MAX_QUESTION_LENGTH = 500

async function loadPublishedFaqs() {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) return []
  const res = await fetch(
    `${url}/rest/v1/faq_entries?select=question,answer&is_published=eq.true&order=created_at.asc`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  )
  if (!res.ok) return []
  return res.json()
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return res.status(503).json({ error: 'AI is not configured yet.' })
  }

  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : ''
  if (!question) {
    return res.status(400).json({ error: 'Please send a question.' })
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return res.status(400).json({ error: `Questions are limited to ${MAX_QUESTION_LENGTH} characters.` })
  }

  const faqs = await loadPublishedFaqs()
  const faqText = faqs.map((f, i) => `${i + 1}. Q: ${f.question}\n   A: ${f.answer}`).join('\n')

  const system = [
    'You are Sahaay, a demo customer support assistant. All company details are fictional.',
    'Answer using only the FAQ entries below. If the answer is not in them, say you do not know',
    'and suggest contacting a human agent. Keep answers under 80 words. Plain text, no markdown.',
    '',
    'FAQ entries:',
    faqText || '(none available)',
  ].join('\n')

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        system,
        messages: [{ role: 'user', content: question }],
      }),
    })

    if (!upstream.ok) {
      return res.status(502).json({ error: 'The AI service could not answer right now.' })
    }

    const data = await upstream.json()
    const answer = (data.content ?? [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim()

    return res.status(200).json({ answer: answer || 'Sorry, I could not generate an answer.' })
  } catch {
    return res.status(502).json({ error: 'The AI service could not be reached.' })
  }
}
