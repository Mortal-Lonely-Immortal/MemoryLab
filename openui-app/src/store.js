import { create } from 'zustand';

const savedTheme = (() => {
  try { return localStorage.getItem('memoryLabOpenuiTheme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
})();

export const useAppStore = create((set) => ({
  theme: savedTheme,
  setTheme: (theme) => {
    const next = theme === 'light' ? 'light' : 'dark';
    try { localStorage.setItem('memoryLabOpenuiTheme', next); } catch {}
    set({ theme: next });
  },
  toast: null,
  showToast: (message, tone = 'info') => {
    const id = Date.now() + Math.random();
    set({ toast: { id, message: String(message || ''), tone } });
    window.setTimeout(() => {
      set((state) => (state.toast && state.toast.id === id ? { toast: null } : state));
    }, 4200);
  },
  clearToast: () => set({ toast: null }),
}));
