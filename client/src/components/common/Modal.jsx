import { useEffect, useRef } from "react";
import { X } from "lucide-react";

function isBackdrop(event) {
  if (event.target !== event.currentTarget) return false;
  const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
}

export default function Modal({ title, titleId, onClose, busy, dismissible = false, children }) {
  const dialog = useRef(null);
  const pressedBackdrop = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={titleId} aria-busy={busy} onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }} onPointerDown={(event) => {
      pressedBackdrop.current = dismissible && isBackdrop(event);
    }} onClick={(event) => {
      if (pressedBackdrop.current && isBackdrop(event) && !busy) onClose();
      pressedBackdrop.current = false;
    }} className="surface fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-2rem))] flex-col overflow-hidden p-0 text-ink backdrop:bg-black/55 open:flex">
      <header className="flex shrink-0 items-center justify-between gap-3 px-5 pt-5 pb-4 sm:px-7 sm:pt-7">
        <h2 className="section-title" id={titleId}>{title}</h2>
        {dismissible && (
          <button type="button" className="icon-button" aria-label="Đóng hộp thoại" disabled={busy} onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-5 [scrollbar-color:var(--blog-accent)_transparent] [scrollbar-width:thin] sm:px-7 sm:pb-7">
        {children}
      </div>
    </dialog>
  );
}
