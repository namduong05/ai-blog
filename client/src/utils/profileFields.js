export const socialLabels = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  github: "GitHub",
  linkedin: "LinkedIn",
};

export function isSocialUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}
