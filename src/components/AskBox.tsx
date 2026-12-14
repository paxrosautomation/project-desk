import { useState, type FormEvent } from 'react'
import type { ChatMessage } from '../types'
import { askQuestion } from '../api'

type AskBoxProps = {
  // The notes the results came from. Questions are answered from these only.
  notes: string
}

// How many earlier messages to send with each question. Older ones are dropped
// to keep each request small (and cheap).
const HISTORY_TO_SEND = 6

function AskBox({ notes }: AskBoxProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleAsk(event: FormEvent) {
    event.preventDefault() // stop the browser from reloading the page on submit
    const trimmed = question.trim()
    if (!trimmed) return

    setLoading(true)
    setError(null)
    try {
      const answer = await askQuestion(notes, trimmed, messages.slice(-HISTORY_TO_SEND))
      setMessages([
        ...messages,
        { role: 'user', content: trimmed },
        { role: 'assistant', content: answer },
      ])
      setQuestion('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="ask">
      <h2>Ask about these notes</h2>

      {messages.length > 0 && (
        <ul className="chat">
          {messages.map((m, index) => (
            <li key={index} className={`chat-message ${m.role}`}>
              <span className="chat-role">{m.role === 'user' ? 'You' : 'Project Desk'}</span>
              <p>{m.content}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAsk} className="ask-form">
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="e.g. What's blocking the permit?"
          aria-label="Question about the notes"
        />
        <button type="submit" className="extract-button" disabled={loading || question.trim() === ''}>
          Ask
        </button>
      </form>

      {loading && <p className="status">Thinking…</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

export default AskBox
