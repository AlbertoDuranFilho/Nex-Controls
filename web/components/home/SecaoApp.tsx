import { useTranslations } from "next-intl";
import BotoesLojas from "./BotoesLojas";
import CelularAbertura from "./CelularAbertura";
import Revelar from "./Revelar";
import TituloSecao from "./TituloSecao";

// Texto à esquerda e o celular com a tela de abertura à direita (no celular, empilhados).
export default function SecaoApp() {
  const t = useTranslations("home.app");
  return (
    <section id="app" aria-labelledby="titulo-app" className="scroll-mt-24">
      <Revelar className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-col items-center gap-12 overflow-hidden rounded-[26px] bg-marca-cinza-100 px-6 py-12 sm:px-10 md:flex-row md:gap-10 md:px-14 md:py-14">
          <div className="min-w-0 flex-1">
            <TituloSecao id="titulo-app" rotulo={t("rotulo")} titulo1={t("titulo1")} titulo2={t("titulo2")} />
            <p className="mt-4 max-w-md text-[15px] text-marca-cinza-600">{t("texto")}</p>
            <div className="mt-8">
              <BotoesLojas />
            </div>
          </div>
          <div className="shrink-0 py-4 md:pr-6">
            <CelularAbertura alt={t("celularAlt")} />
          </div>
        </div>
      </Revelar>
    </section>
  );
}
