import { useTranslations } from "next-intl";

const linkGooglePlay = process.env.NEXT_PUBLIC_LINK_GOOGLE_PLAY;
const linkAppStore = process.env.NEXT_PUBLIC_LINK_APP_STORE;

const selo =
  "inline-flex h-12 items-center gap-2.5 rounded-xl border border-marca-cinza-700 bg-marca-preto pr-4 pl-3 text-marca-branco " +
  "transition-colors duration-200 hover:bg-marca-cinza-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-preto " +
  "focus-visible:ring-offset-2 motion-reduce:transition-none";

function IconeGooglePlay() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-current">
      <path d="M3.6 1.8c-.3.3-.5.8-.5 1.4v17.6c0 .6.2 1.1.5 1.4l.1.1 9.9-9.9v-.2L3.7 1.7l-.1.1z" />
      <path d="m16.9 15.7-3.3-3.3v-.2l3.3-3.3.1.1 3.9 2.2c1.1.6 1.1 1.7 0 2.3L17 15.6l-.1.1z" opacity=".8" />
      <path d="M17 15.6 13.6 12.3 3.6 22.2c.4.4 1 .4 1.7.1L17 15.6" opacity=".6" />
      <path d="M17 8.9 5.3 2.3c-.7-.4-1.3-.3-1.7.1l10 9.9L17 8.9z" opacity=".9" />
    </svg>
  );
}

function IconeApple() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-current">
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" />
    </svg>
  );
}

// Selos das lojas (padrão oficial: fundo preto, ícone e texto brancos). Cada um só aparece com o link
// configurado; sem nenhum, "Em breve nas lojas".
export default function BotoesLojas() {
  const t = useTranslations("home.app");
  if (!linkGooglePlay && !linkAppStore) {
    return (
      <p className="inline-flex h-11 items-center rounded-full border border-marca-cinza-300 px-5 text-sm font-medium text-marca-cinza-600">
        {t("emBreve")}
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      {linkGooglePlay ? (
        <a href={linkGooglePlay} target="_blank" rel="noopener" aria-label={`${t("googlePlayPequeno")} ${t("googlePlay")}`} className={selo}>
          <IconeGooglePlay />
          <span className="text-left leading-none">
            <span className="block text-[10px] tracking-wide uppercase opacity-80">{t("googlePlayPequeno")}</span>
            <span className="mt-0.5 block text-[17px] font-semibold tracking-tight">{t("googlePlay")}</span>
          </span>
        </a>
      ) : null}
      {linkAppStore ? (
        <a href={linkAppStore} target="_blank" rel="noopener" aria-label={`${t("appStorePequeno")} ${t("appStore")}`} className={selo}>
          <IconeApple />
          <span className="text-left leading-none">
            <span className="block text-[10px] tracking-wide opacity-80">{t("appStorePequeno")}</span>
            <span className="mt-0.5 block text-[17px] font-semibold tracking-tight">{t("appStore")}</span>
          </span>
        </a>
      ) : null}
    </div>
  );
}
