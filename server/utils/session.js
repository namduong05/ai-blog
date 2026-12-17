import jwt from "jsonwebtoken";
import { objectIdSchema } from "./checkId.js";
import User from "../models/User.js";

export function readSessionToken(token, secret) {
  try {
    const decoded = jwt.verify(token, secret);
    if (!objectIdSchema.safeParse(decoded?.id).success) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function findSessionUser(decoded, fields) {
  let user;
  try {
    user = await User.findById(decoded.id).select(fields);
  } catch (cause) {
    throw Object.assign(new Error("Session lookup failed", { cause }), { status: 503 });
  }
  return user && (user.sessionVersion ?? 0) === (decoded.version ?? 0) ? user : null;
}
