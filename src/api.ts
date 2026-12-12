import { ExtractionResultSchema } from './schema'
import type { ExtractionResult } from './types'
export async function extractFromNotes(notes: string): Promise<ExtractionResult> {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  })

  if (!response.ok) {
    throw new Error(`Server error: ${response.status}`)
  }

    const data: unknown = await response.json()

  const result = ExtractionResultSchema.safeParse(data)
  if (!result.success) {
    console.error('AI output did not match schema:', result.error.issues)
    throw new Error('The AI returned data in an unexpected format.')
  }

  return result.data
}