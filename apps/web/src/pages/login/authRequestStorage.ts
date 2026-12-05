export interface SavedAuthRequest {
  username: string;
  claimCode: string;
  referenceCode: string;
}

const REGISTER_KEY = 'mlab:pending-registration';
const RESET_KEY = 'mlab:pending-password-reset';

function readKey(key: string): SavedAuthRequest | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedAuthRequest>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.claimCode === 'string' &&
      typeof parsed.referenceCode === 'string'
    ) {
      return {
        username: parsed.username,
        claimCode: parsed.claimCode,
        referenceCode: parsed.referenceCode,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeKey(key: string, value: SavedAuthRequest | null): void {
  try {
    if (value) {
      window.localStorage.setItem(key, JSON.stringify(value));
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors in restricted browsing contexts
  }
}

export function loadSavedRegistration(): SavedAuthRequest | null {
  return readKey(REGISTER_KEY);
}

export function saveRegistration(value: SavedAuthRequest | null): void {
  writeKey(REGISTER_KEY, value);
}

export function loadSavedPasswordReset(): SavedAuthRequest | null {
  return readKey(RESET_KEY);
}

export function savePasswordReset(value: SavedAuthRequest | null): void {
  writeKey(RESET_KEY, value);
}
