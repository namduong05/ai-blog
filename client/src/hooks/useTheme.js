import { useEffect, useState } from "react";

const storageKey = "blog-theme";
const darkQuery = "(prefers-color-scheme: dark)";

function readPreference() {
  try {
    const value = localStorage.getItem(storageKey);
    if (value === "light" || value === "dark") return value;
  } catch {
    // The current tab can still change theme when storage is unavailable.
  }
  return "system";
}

export function useTheme() {
  const [preference, setPreference] = useState(readPreference);
  const [systemDark, setSystemDark] = useState(() => matchMedia(darkQuery).matches);
  const theme = preference === "system" ? (systemDark ? "dark" : "light") : preference;

  useEffect(() => {
    const media = matchMedia(darkQuery);
    const onMediaChange = (event) => setSystemDark(event.matches);
    const onStorage = (event) => {
      if (event.key === storageKey || event.key === null) setPreference(readPreference());
    };
    media.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const changeTheme = (value) => {
    setPreference(value);
    try {
      if (value === "system") localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, value);
    } catch {
      // Keep the in-memory choice for this tab.
    }
  };
  return { theme, preference, changeTheme };
}
