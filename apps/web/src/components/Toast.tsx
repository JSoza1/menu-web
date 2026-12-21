export interface ToastMessage {
  id: number;
  kind: "error" | "success";
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

/**
 * Aviso flotante accesible:
 * - Usa role="alert" para errores (ej. rollback de ?fail=1).
 * - Usa role="status" para confirmaciones.
 */
export function Toast({ toast, onClose }: ToastProps) {
  if (!toast) {
    return null;
  }

  return (
    <div
      className={`toast ${toast.kind === "error" ? "toast-error" : "toast-success"}`}
      role={toast.kind === "error" ? "alert" : "status"}
      aria-live={toast.kind === "error" ? "assertive" : "polite"}
    >
      <span>{toast.text}</span>
      <button
        type="button"
        className="toast-close"
        aria-label="Cerrar aviso"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
}
