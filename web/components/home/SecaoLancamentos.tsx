import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import type { ProdutoPublico } from "@/services/catalogo";
import Revelar from "./Revelar";
import TituloSecao from "./TituloSecao";

export const pilulaContorno =
  "inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-full border border-marca-preto px-6 text-sm font-semibold text-marca-preto " +
  "transition-colors duration-200 hover:bg-marca-preto hover:text-marca-branco focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-marca-preto focus-visible:ring-offset-2 motion-reduce:transition-none";

// Até 4 lançamentos (a página não renderiza a seção sem nenhum). Preços vêm do PrecosCatalogo da página.
export default function SecaoLancamentos({ produtos, locale }: { produtos: ProdutoPublico[]; locale: string }) {
  const t = useTranslations("home.lancamentos");
  return (
    <section id="lancamentos" aria-labelledby="titulo-lancamentos" className="scroll-mt-24">
      <Revelar className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <TituloSecao id="titulo-lancamentos" rotulo={t("rotulo")} titulo1={t("titulo1")} titulo2={t("titulo2")} />
          <Link href={`/${locale}/catalogo?lancamentos=1`} className={pilulaContorno}>
            {t("verTodos")}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 md:mt-10">
          {produtos.map((p) => (
            <li key={p.id} className="min-w-0">
              <ProductCard produto={p} />
            </li>
          ))}
        </ul>
      </Revelar>
    </section>
  );
}
