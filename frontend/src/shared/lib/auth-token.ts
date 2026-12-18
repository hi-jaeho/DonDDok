const TOKEN_KEY = "donddok_access_token";
const TOKEN_CHANGE_EVENT = "donddok-access-token-change";

export function subscribeToAccessToken(onChange: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === TOKEN_KEY || event.key === null) onChange();
  }

  window.addEventListener(TOKEN_CHANGE_EVENT, onChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(TOKEN_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(TOKEN_CHANGE_EVENT));
}

export function clearAccessToken(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(TOKEN_CHANGE_EVENT));
}
