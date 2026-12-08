export type Status = 'Not started' | 'In progress' | 'Done'

export type ActionItem = {
  id: number
  task: string
  owner: string
  dueDate: string
  status: Status
}
