import { useState } from 'react'
import type { ActionItem, OpenQuestion } from './types'
import { fakeExtraction } from './data/fakeExtraction'
import NotesInput from './components/NotesInput'
import ExtractButton from './components/ExtractButton'
import ActionItemList from './components/ActionItemList'
import './App.css'
import OpenQuestionList from './components/OpenQuestionList'

function App() {
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<ActionItem[]>([])
  const [questions, setQuestions] = useState<OpenQuestion[]>([])
  function handleExtract() {

    setQuestions(fakeExtraction.openQuestions)
    setItems(fakeExtraction.actionItems)
  }

  return (
    <main>
      <h1>Project Desk</h1>
      <p className="intro">
        Paste meeting notes or an RFI to pull out action items, owners,
        due dates and open questions.
      </p>

      <NotesInput value={notes} onChange={setNotes} />
      <ExtractButton onClick={handleExtract} disabled={notes.trim() === ''} />

      <h2>Action items</h2>
      <ActionItemList items={items} />
      <h2>Open Questions</h2>
      <OpenQuestionList questions={questions} />
    </main>
  )
}

export default App
