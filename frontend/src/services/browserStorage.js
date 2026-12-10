export function readStoredJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    throw new Error(`Could not read this browser's EstateHub demo data: ${error.message}`);
  }
}

export function writeStoredJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    throw new Error(`Could not save EstateHub demo data in this browser: ${error.message}`);
  }
}

export function removeStoredValue(key) {
  try {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  } catch (error) {
    throw new Error(`Could not clear this browser's EstateHub demo session: ${error.message}`);
  }
}
