/** Vite env → OS named hosts. Empty = mock adapters. */

export function configuredOsHosts(): { prospek: string | null; hdj: string | null } {
  const prospek = (import.meta.env.VITE_PROSPEK_OS_HOST as string | undefined)?.trim();
  const hdj = (import.meta.env.VITE_HDJ_OS_HOST as string | undefined)?.trim();
  return {
    prospek: prospek ? prospek.replace(/\/$/, "") : null,
    hdj: hdj ? hdj.replace(/\/$/, "") : null,
  };
}
