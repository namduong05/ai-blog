import { useState } from "react";

function AvatarImage({ url, initial }) {
  const [failed, setFailed] = useState(false);
  return url && !failed
    ? <img src={url} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
    : initial;
}

export default function Avatar({ name, url, className = "size-10" }) {
  const initial = Array.from(name?.trim() || "?")[0].toLocaleUpperCase("vi-VN");
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-soft font-semibold text-accent ${className}`}>
      <AvatarImage key={url} url={url} initial={initial} />
    </span>
  );
}
