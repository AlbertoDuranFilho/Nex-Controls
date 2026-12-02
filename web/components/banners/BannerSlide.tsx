import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { imagemNaoOtimizada } from "@/lib/imagem";

export type DadosSlide = {
  selo: string;
  titulo: string;
  texto: string;
  link_rotulo: string;
  link_url: string | null;
  imagem_url: string;
  imagem_alt: string;
};

const classesBotao =
  "mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-marca-preto px-6 text-sm font-semibold text-marca-branco " +
  "transition-colors duration-200 hover:bg-marca-cinza-800 focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-marca-preto focus-visible:ring-offset-2 motion-reduce:transition-none";

// Título em peso leve; a última palavra ganha peso maior (segundo peso visual do esboço).
function Titulo({ titulo }: { titulo: string }) {
  const i = titulo.lastIndexOf(" ");
  if (i < 0) return <span className="font-semibold">{titulo}</span>;
  return (
    <>
      {titulo.slice(0, i + 1)}
      <span className="font-semibold">{titulo.slice(i + 1)}</span>
    </>
  );
}

// Um slide do carrossel da home; também usado na pré-visualização do admin. Altura fixa
// (não empurra o conteúdo ao carregar a imagem). No celular: imagem em cima, texto embaixo.
export default function BannerSlide({
  banner,
  prioridade = false,
}: {
  banner: DadosSlide;
  prioridade?: boolean;
}) {
  const { selo, titulo, texto, link_rotulo, link_url, imagem_url, imagem_alt } = banner;
  const comLink = !!link_url && !!link_rotulo;
  return (
    <div className="flex h-[26rem] w-full flex-col overflow-hidden rounded-[26px] bg-marca-cinza-100 md:h-[260px] md:flex-row-reverse">
      <div className="relative h-44 shrink-0 md:h-full md:w-1/2">
        {imagem_url ? (
          <Image
            src={imagem_url}
            alt={imagem_alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            priority={prioridade}
            unoptimized={imagemNaoOtimizada(imagem_url)}
            // multiply: foto de produto com fundo branco some no cinza do banner (como no esboço).
            className="object-contain p-4 mix-blend-multiply md:p-6"
          />
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-center px-6 pb-6 md:w-1/2 md:px-10 md:pb-0">
        {selo ? (
          <span className="mb-3 w-fit rounded-full bg-marca-preto px-3 py-1 text-[11px] font-semibold tracking-wider text-marca-branco uppercase">
            {selo}
          </span>
        ) : null}
        <h2 className="line-clamp-2 text-2xl leading-tight font-light tracking-tight text-marca-preto md:text-3xl">
          <Titulo titulo={titulo} />
        </h2>
        {texto ? <p className="mt-2 line-clamp-3 text-sm text-marca-cinza-600 md:line-clamp-2">{texto}</p> : null}
        {comLink ? (
          link_url.startsWith("/") ? (
            <Link href={link_url} className={classesBotao}>
              {link_rotulo}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          ) : (
            <a href={link_url} target="_blank" rel="noopener noreferrer" className={classesBotao}>
              {link_rotulo}
              <ArrowRight aria-hidden className="size-4" />
            </a>
          )
        ) : null}
      </div>
    </div>
  );
}
