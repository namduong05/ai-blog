import { randomInt } from "node:crypto";

export default function generateCode() {
  return String(randomInt(1_000_000)).padStart(6, "0");
}
