import { useSyncExternalStore } from 'react';

/** Almacén mínimo con suscripción para React (sin dependencias). */
export function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  const store = {
    get: () => state,
    set(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...next };
      listeners.forEach((l) => l());
    },
    sub(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    /** El selector debe devolver un valor estable (primitivo o referencia del estado). */
    use(selector = (s) => s) {
      return useSyncExternalStore(store.sub, () => selector(state));
    },
  };
  return store;
}

export const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
