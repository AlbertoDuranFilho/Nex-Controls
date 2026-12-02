import { useTranslations } from "next-intl";

// Selo preto do cartão. Em cartão largo (>= 16rem) fica no canto superior direito, oposto ao código
// (canto superior esquerdo); em cartão estreito desce para logo abaixo do código, para nunca se cruzarem.
// Precisa estar dentro de um elemento com @container (e relative).
export default function SeloLancamento({ className = "" }: { className?: string }) {
  const t = useTranslations("catalog");
  return (
    <span
      className={`absolute top-10 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-marca-preto px-2.5 py-1 text-[10px] leading-none font-bold tracking-[0.14em] text-marca-branco uppercase @[16rem]:top-3 @[16rem]:right-3 @[16rem]:left-auto ${className}`.trim()}
    >
      {t("lancamento")}
    </span>
  );
}
