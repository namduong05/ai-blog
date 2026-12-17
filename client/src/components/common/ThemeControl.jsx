import { Check, Monitor, Moon, Sun } from "lucide-react";

const options = [
  { value: "system", label: "Hệ thống", Icon: Monitor },
  { value: "light", label: "Sáng", Icon: Sun },
  { value: "dark", label: "Tối", Icon: Moon },
];

export default function ThemeControl({ theme, preference, changeTheme }) {
  const CurrentIcon = theme === "dark" ? Moon : Sun;
  return (
    <details className="theme-control relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary").focus();
    }}>
      <summary className="icon-button list-none" aria-label="Chế độ hiển thị" title="Chế độ hiển thị">
        <CurrentIcon size={19} aria-hidden="true" />
      </summary>
      <div className="theme-menu" aria-label="Chế độ hiển thị">
        {options.map(({ value, label, Icon }) => (
          <button key={value} type="button" aria-pressed={preference === value} onClick={(event) => {
            changeTheme(value);
            const menu = event.currentTarget.closest("details");
            menu.open = false;
            menu.querySelector("summary").focus();
          }}>
            <Icon size={16} aria-hidden="true" /> {label}
            {preference === value && <Check size={15} className="ml-auto" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </details>
  );
}
