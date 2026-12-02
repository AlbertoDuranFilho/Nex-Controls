import { useTranslations } from "next-intl";
import { Globe, MessageCircle, ShieldCheck, Zap, type LucideIcon } from "lucide-react";
import Revelar from "./Revelar";
import TituloSecao from "./TituloSecao";

const ITENS: { chave: "protegidas" | "bivolt" | "paises" | "suporte"; icone: LucideIcon }[] = [
  { chave: "protegidas", icone: ShieldCheck },
  { chave: "bivolt", icone: Zap },
  { chave: "paises", icone: Globe },
  { chave: "suporte", icone: MessageCircle },
];

// Faixa preta com 4 colunas (2×2 no celular). Textos provisórios em messages (home.sobre).
export default function SecaoSobre() {
  const t = useTranslations("home.sobre");
  return (
    <section id="sobre" aria-labelledby="titulo-sobre" className="scroll-mt-24 bg-marca-preto text-marca-branco">
      <Revelar className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
        <TituloSecao id="titulo-sobre" rotulo={t("rotulo")} titulo1={t("titulo1")} titulo2={t("titulo2")} escuro />
        <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4 lg:gap-0">
          {ITENS.map(({ chave, icone: Icone }) => (
            <li key={chave} className="min-w-0 lg:border-l lg:border-marca-branco/12 lg:px-7 lg:first:border-l-0 lg:first:pl-0">
              <span className="mb-4 grid size-10 place-items-center rounded-xl border border-marca-branco/12 bg-marca-branco/8">
                <Icone aria-hidden className="size-5" strokeWidth={1.7} />
              </span>
              <h3 className="text-lg font-semibold tracking-[-0.01em] md:text-xl">{t(`itens.${chave}.titulo`)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-marca-cinza-400">{t(`itens.${chave}.texto`)}</p>
            </li>
          ))}
        </ul>
      </Revelar>
    </section>
  );
}
