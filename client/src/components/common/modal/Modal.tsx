import { useEffect, useRef } from "react";
import type { ModalProps } from "../../../types/ui";
import Button from "../button/Button";
import "./Modal.css";

const Modal = ({ isOpen, onClose, label, children }: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="modal-overlay"
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      {isOpen && (
        <div className="modal-content">
          <Button variant="ghost" className="modal-close" onClick={onClose} aria-label="Close dialog">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M13 1L1 13M1 1L13 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </Button>
          <div className="modal-body">{children}</div>
        </div>
      )}
    </dialog>
  );
};

export default Modal;
