import Modal from './Modal.jsx'

function ConfirmDialog({ title, description, confirmLabel = 'Confirm', danger = false, onCancel, onConfirm }) {
  return (
    <Modal title={title} description={description} onClose={onCancel} size="small">
      <div className="confirm-actions">
        <button className="button button-muted" onClick={onCancel} type="button">Cancel</button>
        <button className={`button ${danger ? 'button-danger' : 'button-green'}`} onClick={onConfirm} type="button">{confirmLabel}</button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog
