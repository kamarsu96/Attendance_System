const KEYS = ['auth_token', 'currentUser'] as const;

/** "Remember me" keeps the session in localStorage; otherwise it ends with the browser tab. */
export const authStorage = {
  get(key: typeof KEYS[number]): string | null {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key);
  },

  save(token: string, user: unknown, remember: boolean) {
    this.clear();
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem('auth_token', token);
    storage.setItem('currentUser', JSON.stringify(user));
  },

  clear() {
    for (const key of KEYS) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  }
};
