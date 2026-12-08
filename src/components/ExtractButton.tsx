type ExtractButtonProps = {
  onClick: () => void
  disabled: boolean
}

function ExtractButton({ onClick, disabled }: ExtractButtonProps) {
  return (
    <button className="extract-button" onClick={onClick} disabled={disabled}>
      Extract action items
    </button>
  )
}

export default ExtractButton
