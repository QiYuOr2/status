import { onMounted, ref } from "vue";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "status-theme";

export function useTheme() {
  const theme = ref<ThemeMode>("light");

  function apply(next: ThemeMode): void {
    theme.value = next;
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", next === "dark");
    }
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function toggleTheme(): void {
    apply(theme.value === "dark" ? "light" : "dark");
  }

  onMounted(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        apply(saved);
        return;
      }
    } catch {
      // Fall back to default light mode
    }
    apply("light");
  });

  return {
    theme,
    toggleTheme,
  };
}
