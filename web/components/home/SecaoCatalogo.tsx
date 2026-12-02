import { useTranslations } from "next-intl";
import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import EstadoVazio from "@/components/catalogo/EstadoVazio";
import type { ProdutoPublico } from "@/services/catalogo";
import Revelar from "./Revelar";
import TituloSecao from "./TituloSecao";
import { pilulaContorno } from "./SecaoLancamentos";

// Busca em destaque (formulário GET comum: funciona sem JS e cai no catálogo com ?q=) e os primeiros
// cartões (a página já manda só os destaques).
export default function SecaoCatalogo({ produtos: destaques, locale }: { produtos: ProdutoPublico[]; locale: string }) {
  const t = useTranslations("home.catalogo");
  const tc = useTranslations("catalog");

  return (
    <section id="catalogo" aria-labelledby="titulo-catalogo" className="scroll-mt-24 bg-marca-cinza-50">
      <Revelar className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
        <TituloSecao id="titulo-catalogo" rotulo={t("rotulo")} titulo1={t("titulo1")} titulo2={t("titulo2")} centro />

        <form action={`/${locale}/catalogo`} method="get" role="search" className="group relative mx-auto mt-8 max-w-xl">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-marca-cinza-400 transition-colors group-focus-within:text-marca-preto"
          />
          <input
            type="search"
            name="q"
            required
            placeholder={t("buscaPlaceholder")}
            aria-label={tc("buscar")}
            className="h-14 w-full rounded-full border border-marca-cinza-200 bg-marca-branco pr-16 pl-13 text-[15px] text-marca-preto shadow-suave transition duration-200 placeholder:text-marca-cinza-400 hover:border-marca-cinza-300 focus:border-marca-preto focus:ring-4 focus:ring-marca-preto/5 focus:outline-none motion-reduce:transition-none [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="submit"
            aria-label={t("buscar")}
            className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-marca-preto text-marca-branco transition-colors hover:bg-marca-cinza-800 focus-visible:ring-2 focus-visible:ring-marca-preto focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <ArrowRight aria-hidden className="size-4" />
          </button>
        </form>

        {destaques.length === 0 ? (
          <EstadoVazio titulo={tc("unavailable")} />
        ) : (
          <>
            <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {destaques.map((p) => (
                <li key={p.id} className="min-w-0">
                  <ProductCard produto={p} />
                </li>
              ))}
            </ul>
            <div className="mt-10 flex justify-center">
              <Link href={`/${locale}/catalogo`} className={pilulaContorno}>
                {tc("verCatalogoCompleto")}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </>
        )}
      </Revelar>
    </section>
  );
}
