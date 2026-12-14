export type Status = 'Not started' | 'In progress' | 'Done'
export type Priority = 'High' | 'Medium' | 'Low'
export type ActionItem = {
  id: number
  task: string
  owner: string
  dueDate?: string
  status: Status
  priority: Priority
}
export type OpenQuestion = {
  id: number
  question: string
  askedBy: string
}
export type ExtractionResult = {
  actionItems: ActionItem[]
  openQuestions: OpenQuestion[]
}
// One turn in the follow-up chat. "user" is the PM, "assistant" is Claude.
export type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}