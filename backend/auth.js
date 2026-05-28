import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function normalizeIdentifier(identifier) {
  return identifier?.trim().toLowerCase() || "";
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, storedDerivedKey] = (storedHash || "").split(":");

  if (!salt || !storedDerivedKey) {
    return false;
  }

  const derivedKey = scryptSync(password, salt, 64);
  const storedBuffer = Buffer.from(storedDerivedKey, "hex");

  if (storedBuffer.length !== derivedKey.length) {
    return false;
  }

  return timingSafeEqual(storedBuffer, derivedKey);
}
