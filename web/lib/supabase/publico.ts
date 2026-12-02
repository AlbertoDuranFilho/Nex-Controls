import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type CachePublico = { revalidate: number; tags: string[] };

/**
 * Cliente anônimo, sem sessão e sem cookies/headers: seguro para páginas públicas
 * estáticas. Por padrão as respostas são cacheadas por 1h e invalidáveis pela tag
 * "catalogo"; quem precisa de outro prazo/tag (ex.: banners) passa `cache`.
 */
export function createPublicClient(cache: CachePublico = { revalidate: 3600, tags: ["catalogo"] }) {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            next: cache,
          } as RequestInit),
      },
    },
  );
}
