import { ExtractionResultSchema } from './schema'
import type { ChatMessage, ExtractionResult } from './types'

export async function extractFromNotes(notes: string): Promise<ExtractionResult> {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  })

  if (!response.ok) {
    // The Worker sends { error: "..." } for problems it knows about (empty or too-long notes, AI down).
    const errorBody = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(errorBody?.error ?? `Server error: ${response.status}`)
  }

  const data: unknown = await response.json()

  const result = ExtractionResultSchema.safeParse(data)
  if (!result.success) {
    console.error('AI output did not match schema:', result.error.issues)
    throw new Error('The AI returned data in an unexpected format.')
  }

  return result.data
}

// Ask a follow-up question about the notes. `history` is the chat so far,
// because Claude does not remember earlier requests on its own.
export async function askQuestion(
  notes: string,
  question: string,
  history: ChatMessage[],
): Promise<string> {
  const response = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes, question, history }),
  })

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(errorBody?.error ?? `Server error: ${response.status}`)
  }

  const data = (await response.json().catch(() => null)) as { answer?: unknown } | null
  if (typeof data?.answer !== 'string') {
    throw new Error('The AI returned data in an unexpected format.')
  }
  return data.answer
}