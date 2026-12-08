type NotesInputProps = {
  value: string
  onChange: (newValue: string) => void
}

function NotesInput({ value, onChange }: NotesInputProps) {
  return (
    <label className="notes">
      <span>Meeting notes</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Paste meeting notes or an RFI here..."
        rows={8}
      />
    </label>
  )
}

export default NotesInput
