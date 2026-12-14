// Runs every file in samples/ through the Worker and checks the answers.
//
// 1. In one terminal:   cd worker && npm run dev
// 2. In another:        npm run test:samples
//
// The Worker must have your ANTHROPIC_API_KEY (worker/.dev.vars, which is gitignored).
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const WORKER_URL = process.env.WORKER_URL ?? 'http://localhost:8787/api/extract'
const STATUSES = ['Not started', 'In progress', 'Done']
const PRIORITIES = ['High', 'Medium', 'Low']

// What we expect for specific samples. Files not listed here are only checked for a valid shape.
const EXPECTED = {
  '06-no-action-items.txt': { actionItems: 0, openQuestions: 0 }, // must not invent tasks
}

// Returns a list of problems with a result. An empty list means it looks good.
export function checkResult(data) {
  const problems = []
  if (typeof data !== 'object' || data === null) return ['Result is not an object']
  if (!Array.isArray(data.actionItems)) problems.push('actionItems is not a list')
  if (!Array.isArray(data.openQuestions)) problems.push('openQuestions is not a list')
  if (problems.length) return problems

  data.actionItems.forEach((item, i) => {
    if (item.id !== i + 1) problems.push(`action item ${i + 1}: id should be ${i + 1}`)
    if (typeof item.task !== 'string' || !item.task.trim()) problems.push(`action item ${i + 1}: empty task`)
    if (typeof item.owner !== 'string' || !item.owner.trim()) problems.push(`action item ${i + 1}: empty owner`)
    if (item.dueDate !== undefined && typeof item.dueDate !== 'string') problems.push(`action item ${i + 1}: dueDate is not text`)
    if (!STATUSES.includes(item.status)) problems.push(`action item ${i + 1}: bad status "${item.status}"`)
    if (!PRIORITIES.includes(item.priority)) problems.push(`action item ${i + 1}: bad priority "${item.priority}"`)
  })
  const tasks = data.actionItems.map((item) => String(item.task).toLowerCase().trim())
  if (new Set(tasks).size !== tasks.length) problems.push('duplicate action items')

  data.openQuestions.forEach((q, i) => {
    if (q.id !== i + 1) problems.push(`question ${i + 1}: id should be ${i + 1}`)
    if (typeof q.question !== 'string' || !q.question.trim()) problems.push(`question ${i + 1}: empty question`)
    if (typeof q.askedBy !== 'string' || !q.askedBy.trim()) problems.push(`question ${i + 1}: empty askedBy`)
  })
  return problems
}

async function main() {
  const dir = new URL('../samples/', import.meta.url)
  const files = (await readdir(dir)).filter((name) => name.endsWith('.txt')).sort()
  let failures = 0

  for (const name of files) {
    const notes = await readFile(new URL(name, dir), 'utf8')
    let problems = []
    let summary = ''
    try {
      const response = await fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      })
      const data = await response.json()
      if (!response.ok) {
        problems = [`HTTP ${response.status}: ${data.error ?? 'unknown error'}`]
      } else {
        problems = checkResult(data)
        const want = EXPECTED[name]
        if (want && data.actionItems.length !== want.actionItems) problems.push(`expected ${want.actionItems} action items, got ${data.actionItems.length}`)
        if (want && data.openQuestions.length !== want.openQuestions) problems.push(`expected ${want.openQuestions} questions, got ${data.openQuestions.length}`)
        summary = `${data.actionItems.length} action items, ${data.openQuestions.length} questions`
      }
    } catch (err) {
      problems = [`Could not reach the Worker at ${WORKER_URL}. Is "npm run dev" running in worker/? (${err.message})`]
    }
    if (problems.length) failures++
    console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${name}  ${summary}`)
    problems.forEach((p) => console.log(`        - ${p}`))
  }

  console.log(failures ? `\n${failures} of ${files.length} samples need attention.` : `\nAll ${files.length} samples passed.`)
  process.exitCode = failures ? 1 : 0
}

// Only run when started from the command line (not when imported for testing).
if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
