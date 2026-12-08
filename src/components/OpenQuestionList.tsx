import type { OpenQuestion } from '../types'

type OpenQuestionListProps = {
  questions: OpenQuestion[]
}

function OpenQuestionList({ questions }: OpenQuestionListProps) {
  if (questions.length === 0) {
    return <p className="empty">No open questions.</p>
  }

  return (
    <ul className="action-list">
      {questions.map((q) => (
        <li key={q.id} className="action-item">
          <p className="task">{q.question}</p>
          <p className="meta">Asked by: {q.askedBy}</p>
        </li>
      ))}
    </ul>
  )
}

export default OpenQuestionList
