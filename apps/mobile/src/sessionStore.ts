import * as SecureStore from "expo-secure-store";
import type { SessionDto } from "@hasib/shared";

const key = "hasib.session.v1";
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
export type StoredSession = SessionDto & { email: string; base: string };
export class StorageError extends Error {}

function valid(value: Partial<StoredSession> | null): value is StoredSession {
  return !!value && [value.base, value.email, value.accessToken, value.refreshToken]
    .every(field => typeof field === "string" && field.trim().length > 0);
}

export async function clearSession() {
  try {
    await SecureStore.deleteItemAsync(key, options);
  } catch {
    throw new StorageError();
  }
}

export async function readSession(): Promise<StoredSession | undefined> {
  let raw: string | null;
  try {
    raw = await SecureStore.getItemAsync(key, options);
  } catch {
    throw new StorageError();
  }
  if (raw === null) return;
  let value: Partial<StoredSession> | null;
  try {
    value = JSON.parse(raw);
  } catch {
    value = null;
  }
  if (valid(value)) return value;
  await clearSession();
}

// Replace the pair in one write. Never fall back to unencrypted storage.
export async function writeSession(value: StoredSession) {
  if (!valid(value)) throw new StorageError();
  try {
    await SecureStore.setItemAsync(key, JSON.stringify(value), options);
  } catch {
    throw new StorageError();
  }
}
