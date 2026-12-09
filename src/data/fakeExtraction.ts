import type { ExtractionResult } from '../types'
import { fakeActionItems } from './fakeActionItems'

export const fakeExtraction: ExtractionResult = {
  actionItems: fakeActionItems,
  openQuestions: [
    { id: 1, question: 'Who approves the change order for the window spec?', askedBy: 'Dev' },
    { id: 2, question: 'Is the crane available the week of the level 2 pour?', askedBy: 'Sam' },
  ],
}
