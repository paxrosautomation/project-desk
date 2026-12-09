import type { ActionItem } from '../types'

type ActionItemRowProps = {
  item: ActionItem
}

function ActionItemRow({ item }: ActionItemRowProps) {
  return (
    <li className="action-item">
      <p className="task">{item.task}</p>
      <p className="meta">
        <span>Owner: {item.owner}</span>
        <span>Due: {item.dueDate ?? 'none'}</span>
        <span className="status">{item.status}</span>
        <span>Priority: {item.priority}</span>
      </p>
    </li>
  )
}

export default ActionItemRow