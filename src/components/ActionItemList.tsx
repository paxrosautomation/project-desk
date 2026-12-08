import type { ActionItem } from '../types'
import ActionItemRow from './ActionItemRow'

type ActionItemListProps = {
  items: ActionItem[]
}

function ActionItemList({ items }: ActionItemListProps) {
  if (items.length === 0) {
    return <p className="empty">No action items yet. Paste notes and click Extract.</p>
  }

  return (
    <ul className="action-list">
      {items.map((item) => (
        <ActionItemRow key={item.id} item={item} />
      ))}
    </ul>
  )
}

export default ActionItemList
