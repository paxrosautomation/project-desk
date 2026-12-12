import { z } from 'zod'

const ActionItemSchema = z.object({
  id: z.number(),
  task: z.string(),
  owner: z.string(),
  dueDate: z.string().optional(),
  status: z.enum(['Not started', 'In progress', 'Done']),
  priority: z.enum(['High', 'Medium', 'Low']),
})

const OpenQuestionSchema = z.object({
  id: z.number(),
  question: z.string(),
  askedBy: z.string(),
})

export const ExtractionResultSchema = z.object({
  actionItems: z.array(ActionItemSchema),
  openQuestions: z.array(OpenQuestionSchema),
})