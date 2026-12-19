import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export default function PasswordField({ id, label, autoComplete, registration, error }) {
  const [visible, setVisible] = useState(false);
  const action = visible ? "Ẩn" : "Hiện";
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          {...registration}
          id={id}
          type={visible ? "text" : "password"}
          className="field pr-12 [&::-ms-reveal]:hidden"
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? id + "-error" : undefined}
        />
        <button type="button" className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink"
          aria-label={action + " " + label.toLocaleLowerCase("vi")} aria-controls={id}
          onClick={() => setVisible((value) => !value)}>
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {error && <p id={id + "-error"} className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}
