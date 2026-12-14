import { useState } from 'react'
import type { ActionItem, OpenQuestion } from './types'
import { extractFromNotes } from './api'
import NotesInput from './components/NotesInput'
import ExtractButton from './components/ExtractButton'
import ActionItemList from './components/ActionItemList'
import './App.css'
import OpenQuestionList from './components/OpenQuestionList'
import AskBox from './components/AskBox'

function App() {
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<ActionItem[]>([])
  const [questions, setQuestions] = useState<OpenQuestion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The notes the current results came from. Follow-up questions use these,
  // so editing the text box afterwards doesn't change what the chat is about.
  const [extractedNotes, setExtractedNotes] = useState<string | null>(null)
  async function handleExtract() {
    setLoading(true)
    setError(null)
    try {
      const result = await extractFromNotes(notes)
      setItems(result.actionItems)
      setQuestions(result.openQuestions)
      setExtractedNotes(notes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <h1>Project Desk</h1>
      <p className="intro">
        Paste meeting notes or an RFI to pull out action items, owners,
        due dates and open questions.
      </p>

      <NotesInput value={notes} onChange={setNotes} />
      <ExtractButton onClick={handleExtract} disabled={notes.trim() === '' || loading} />
        {loading && <p className="status">Extracting… this can take a few seconds.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      <h2>Action items</h2>
      <ActionItemList items={items} />
      <h2>Open Questions</h2>
      <OpenQuestionList questions={questions} />
      {/* key={...} gives a fresh, empty chat whenever new notes are extracted */}
      {extractedNotes && <AskBox key={extractedNotes} notes={extractedNotes} />}
    </main>
  )
}

export default App
