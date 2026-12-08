import { useState } from 'react'
import type { ActionItem } from './types'
import { fakeExtraction } from './data/fakeExtraction'
import NotesInput from './components/NotesInput'
import ExtractButton from './components/ExtractButton'
import ActionItemList from './components/ActionItemList'
import './App.css'

function App() {
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<ActionItem[]>([])

  function handleExtract() {
    // Day 2: fake data only. Later this will call the AI.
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
    </main>
  )
}

export default App
