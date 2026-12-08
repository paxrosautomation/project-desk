import type { ActionItem } from '../types'

export const fakeActionItems: ActionItem[] = [
  {
    id: 1,
    task: 'Send revised site plan to the city',
    owner: 'Maria',
    dueDate: '2026-12-11',
    status: 'In progress',
    priority: 'High',
  },
  {
    id: 2,
    task: 'Answer RFI #14 about the window spec',
    owner: 'Dev',
    dueDate: '2026-12-09',
    status: 'Not started',
    priority: 'Medium',
  },
  {
    id: 3,
    task: 'Book the concrete pour for level 2',
    owner: 'Sam',
    dueDate: '2026-12-15',
    status: 'Done',
    priority: 'Low',
  },
]