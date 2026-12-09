/** Vite env → OS named hosts / UI decks. Empty = mock adapters. */

function trimHost(value: string | undefined): string | null {
  const v = value?.trim();
  if (!v) return null;
  return v.replace(/\/$/, "");
}

export function configuredOsHosts(): { prospek: string | null; hdj: string | null } {
  return {
    prospek: trimHost(import.meta.env.VITE_PROSPEK_OS_HOST as string | undefined),
    hdj: trimHost(import.meta.env.VITE_HDJ_OS_HOST as string | undefined),
  };
}

/** Optional OS UI decks (command-center / hdj-air). Absolute or Hub-relative. */
export function configuredUiHosts(): { prospek: string | null; hdj: string | null } {
  return {
    prospek: trimHost(import.meta.env.VITE_PROSPEK_UI_HOST as string | undefined),
    hdj: trimHost(import.meta.env.VITE_HDJ_UI_HOST as string | undefined),
  };
}
