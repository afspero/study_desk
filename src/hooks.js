import { useState, useEffect } from 'react';

function getInitialState(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const cached = window.localStorage.getItem(key);
    return cached ? JSON.parse(cached) : fallback;
  } catch {
    return fallback;
  }
}

export function useLocalStorageState(key, fallback) {
  const [value, setValue] = useState(() => getInitialState(key, fallback));
  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}
