import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowDown } from "lucide-react";
import VideoFundo from "./VideoFundo";

const pilula =
  "inline-flex h-12 items-center justify-center rounded-full px-7 text-sm font-semibold transition-colors duration-200 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-branco focus-visible:ring-offset-2 " +
  "focus-visible:ring-offset-marca-preto motion-reduce:transition-none";

// Topo da home: vídeo escurecido por um véu em degradê, título fino em duas linhas e dois botões.
// Altura fixa em svh (o vídeo e o pôster não empurram nada ao carregar).
export default function TopoVideo({ locale }: { locale: string }) {
  const t = useTranslations("home.topo");
  return (
    <section
      aria-labelledby="titulo-topo"
      className="relative isolate flex min-h-[88svh] items-center justify-center overflow-hidden bg-marca-preto px-4 pt-24 pb-16 text-center text-marca-branco"
    >
      {/* Pôster como imagem responsiva (LCP no tamanho certo); o vídeo aparece por cima quando toca. */}
      <Image
        src="/videos/bg-video-poster.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="scale-[1.2] object-cover"
      />
      <VideoFundo />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-b from-marca-preto/55 via-marca-preto/72 to-marca-preto/92"
      />

      <div className="relative max-w-3xl">
        <p className="text-[11px] font-medium tracking-[0.32em] text-marca-cinza-300 uppercase sm:text-xs">{t("rotulo")}</p>
        <h1
          id="titulo-topo"
          className="mt-5 text-5xl leading-[1.02] font-light tracking-[-0.03em] sm:text-6xl md:text-7xl lg:text-[5.25rem]"
        >
          {t("titulo1")}
          <br />
          <span className="font-semibold">{t("titulo2")}</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base text-marca-cinza-300 md:text-lg">{t("subtitulo")}</p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={`/${locale}/catalogo`} className={`${pilula} w-full bg-marca-branco text-marca-preto hover:bg-marca-cinza-200 sm:w-auto`}>
            {t("verCatalogo")}
          </Link>
          <Link
            href={`/${locale}#contato`}
            className={`${pilula} w-full border border-marca-branco/70 text-marca-branco hover:bg-marca-branco/10 sm:w-auto`}
          >
            {t("queroSerCliente")}
          </Link>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1.5 text-[10px] tracking-[0.3em] text-marca-cinza-400 uppercase"
      >
        {t("rolar")}
        <ArrowDown className="size-3.5"strokeWidth={1.5} />
      </p>
    </section>
  );
}
