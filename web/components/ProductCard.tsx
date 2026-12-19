"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check, ImageOff, Lock, MessageCircle, ShoppingCart } from "lucide-react";
import AdicionarAoCarrinho from "@/components/catalogo/AdicionarAoCarrinho";
import { usePreco, ValorPreco } from "@/components/catalogo/PrecosCatalogo";
import { useQuantidadeNoCarrinho } from "@/components/catalogo/QuantidadesCarrinho";
import SeloLancamento from "@/components/catalogo/SeloLancamento";
import Botao from "@/components/ui/Botao";
import { imagemNaoOtimizada } from "@/lib/imagem";
import type { ProdutoPublico } from "@/services/catalogo";

// Cartão inteiro leva ao detalhe pelo link do nome (estendido com ::after); a área
// de compra fica acima dele (z-10), então não há botão dentro de <a>.
export default function ProductCard({ produto }: { produto: ProdutoPublico }) {
  const locale = useLocale();
  const t = useTranslations("catalog");
  const img = produto.imagens[0];
  // Destaque de "já no carrinho" só para quem vê preço (lojista ativo).
  const comPreco = usePreco(produto.id).tipo === "preco";
  const noCarrinho = useQuantidadeNoCarrinho(produto.id);
  const destacar = comPreco && noCarrinho > 0;

  return (
    <article className={`group/cartao @container relative flex h-full flex-col overflow-hidden rounded-2xl bg-marca-branco transition duration-300 hover:-translate-y-1 hover:shadow-lg ${destacar ? "border-2 border-marca-preto shadow-md" : "border border-marca-cinza-200 shadow-sm hover:border-marca-cinza-300"} has-[.link-cartao:focus-visible]:ring-2 has-[.link-cartao:focus-visible]:ring-marca-preto has-[.link-cartao:focus-visible]:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0`}>
      <div className="relative aspect-square overflow-hidden border-b border-marca-cinza-100 bg-marca-branco">
        {img ? (
          <Image
            src={img.url}
            unoptimized={imagemNaoOtimizada(img.url)}
            alt={img.alt ?? produto.nome}
            fill
            sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
            className="object-contain p-4 transition-transform duration-300 group-hover/cartao:scale-105 motion-reduce:transition-none motion-reduce:group-hover/cartao:scale-100 sm:p-8"
          />
        ) : (
          <div className="grid h-full place-items-center">
            <ImageOff aria-hidden className="size-10 text-marca-cinza-300" strokeWidth={1.25} />
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-marca-branco px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-marca-preto shadow-sm ring-1 ring-marca-cinza-200">
          {produto.codigo}
        </span>
        {produto.lancamento ? <SeloLancamento /> : null}
        {destacar ? (
          // Canto inferior: o superior direito é do selo de lançamento.
          <span
            data-testid="selo-carrinho"
            role="img"
            aria-label={t("noCarrinho", { quantidade: noCarrinho })}
            className="absolute right-3 bottom-3 grid size-8 place-items-center rounded-full bg-marca-preto text-marca-branco shadow-md"
          >
            <ShoppingCart aria-hidden className="size-4" />
            <span
              aria-hidden
              className="absolute -top-1.5 -right-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-marca-branco px-1 text-[10px] leading-none font-semibold text-marca-preto ring-[1.5px] ring-marca-preto"
            >
              {noCarrinho > 99 ? "99+" : noCarrinho}
            </span>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col border-t border-marca-cinza-100 p-3.5 sm:p-5">
        <h3 className="text-sm leading-snug font-medium text-marca-preto sm:text-[15px]">
          <Link
            href={`/${locale}/catalogo/${produto.slug}`}
            className="link-cartao after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none"
          >
            {produto.nome}
          </Link>
        </h3>
        <div className="mt-auto pt-4">
          <AreaPreco produto={produto} noCarrinho={destacar ? noCarrinho : 0} />
        </div>
      </div>
    </article>
  );
}

function AreaPreco({ produto, noCarrinho }: { produto: ProdutoPublico; noCarrinho: number }) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const estado = usePreco(produto.id);

  switch (estado.tipo) {
    case "carregando":
      return (
        <div aria-hidden="true" className="space-y-3">
          <div className="h-7 w-24 animate-pulse rounded-md bg-marca-cinza-100 motion-reduce:animate-none" />
          <div className="h-11 animate-pulse rounded-xl bg-marca-cinza-100 motion-reduce:animate-none" />
        </div>
      );
    case "visitante":
      return (
        <Botao
          href={`/${locale}/cliente/login?next=${encodeURIComponent(`/${locale}/catalogo`)}`}
          variante="secundario"
          icone={Lock}
          multilinha
          // Cartão estreito (2 colunas no celular): sem o cadeado o rótulo quebra em 2 linhas, não 4.
          className="relative z-10 w-full px-3 [&>svg]:hidden @[13rem]:[&>svg]:block"
        >
          {t("entrarParaVerPrecos")}
        </Botao>
      );
    case "admin":
      return (
        <p className="flex items-center gap-1.5 text-sm font-medium text-marca-cinza-600 transition-colors group-hover/cartao:text-marca-preto">
          {t("verDetalhes")}
          <ArrowRight
            aria-hidden
            className="size-4 transition-transform group-hover/cartao:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/cartao:translate-x-0"
          />
        </p>
      );
    case "inativo":
    case "consulta":
      return (
        <p className="flex h-11 items-center gap-2 rounded-xl bg-marca-cinza-50 px-3 text-sm font-medium text-marca-cinza-700">
          <MessageCircle aria-hidden className="size-4" />
          {t("sobConsultaCurto")}
        </p>
      );
    case "preco":
      return (
        <div>
          <ValorPreco estado={estado} />
          {noCarrinho > 0 ? (
            <p
              data-testid="no-carrinho"
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-marca-cinza-100 px-2.5 py-1 text-[13px] font-medium text-marca-preto"
            >
              <Check aria-hidden className="size-3.5" />
              {t("noCarrinho", { quantidade: noCarrinho })}
            </p>
          ) : null}
          <div className="relative z-10 mt-3">
            <AdicionarAoCarrinho
              produtoId={produto.id}
              nomeProduto={produto.nome}
              compacto
              rotuloAdicionar={noCarrinho > 0 ? t("adicionarMais") : undefined}
            />
          </div>
        </div>
      );
  }
}
