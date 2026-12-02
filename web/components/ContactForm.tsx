"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useAcao } from "@/lib/react/destravar-transicao";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { enviarContato, type EstadoContato } from "@/services/contato";

const inicial: EstadoContato = { estado: "idle" };

// Sem a chave o componente do reCAPTCHA derruba a página inteira; nesse caso o
// formulário segue protegido só pelo honeypot e pelo limite de envios.
const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

// O widget (e o script do Google, ~350 kB e ~700 ms de CPU no celular) só carrega quando a pessoa
// começa a usar o formulário: nada disso pesa no carregamento da home.
const ReCAPTCHA = dynamic(() => import("react-google-recaptcha"), {
  ssr: false,
  loading: () => <div className="h-[78px] w-[304px] animate-pulse rounded bg-marca-cinza-100 motion-reduce:animate-none" />,
});

const campo =
  "block w-full rounded-xl border border-marca-cinza-200 bg-marca-branco px-4 py-3 text-[15px] text-marca-preto " +
  "placeholder:text-marca-cinza-400 transition duration-200 hover:border-marca-cinza-300 focus:border-marca-preto " +
  "focus:ring-4 focus:ring-marca-preto/5 focus:outline-none aria-invalid:border-marca-preto motion-reduce:transition-none";

const botaoPreto =
  "inline-flex h-12 items-center justify-center rounded-full bg-marca-preto px-8 text-sm font-semibold text-marca-branco " +
  "transition-colors duration-200 hover:bg-marca-cinza-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-preto " +
  "focus-visible:ring-offset-2 disabled:bg-marca-cinza-500 motion-reduce:transition-none";

// "Seja um cliente Nex": seção de contato da home (âncora #contato).
export default function ContactForm() {
  const t = useTranslations("contact");
  const [estado, acao, enviando] = useAcao(enviarContato, inicial);
  const [captchaDone, setCaptchaDone] = useState(!recaptchaSiteKey);
  const [fechado, setFechado] = useState<EstadoContato | null>(null);
  // Primeiro foco/toque no formulário: monta o reCAPTCHA (o botão segue desabilitado até o token).
  const [interagiu, setInteragiu] = useState(false);
  const ativarCaptcha = () => {
    if (recaptchaSiteKey && !interagiu) setInteragiu(true);
  };

  const modalAberto = (estado.estado === "ok" || estado.estado === "erro") && fechado !== estado;
  const erros = estado.estado === "invalido" ? estado.erros : undefined;
  const ok = estado.estado === "ok";

  return (
    <section id="contato" aria-labelledby="titulo-contato" className="scroll-mt-24 bg-marca-branco">
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 md:py-24">
        <p className="text-[11px] font-medium tracking-[0.32em] text-marca-cinza-500 uppercase sm:text-xs">{t("rotulo")}</p>
        <h2
          id="titulo-contato"
          className="mt-3 text-3xl leading-[1.08] font-light tracking-[-0.025em] text-marca-preto md:text-[2.5rem]"
        >
          {t("titulo1")} <span className="font-semibold">{t("titulo2")}</span>
        </h2>
        <p className="mx-auto mt-4 max-w-md text-[15px] text-marca-cinza-600">{t("texto")}</p>

        <form
          action={acao}
          onFocus={ativarCaptcha}
          onPointerDown={ativarCaptcha}
          className="mt-10 grid grid-cols-1 gap-3 text-left sm:grid-cols-2"
        >
          <input
            type="text"
            name="nome"
            placeholder={t("form.name")}
            aria-label={t("form.name")}
            required
            maxLength={100}
            aria-invalid={!!erros?.nome}
            className={campo}
          />
          <input
            type="email"
            name="email"
            placeholder={t("form.email")}
            aria-label={t("form.email")}
            required
            aria-invalid={!!erros?.email}
            className={campo}
          />
          <input
            type="tel"
            name="telefone"
            placeholder={t("form.phone")}
            aria-label={t("form.phone")}
            className={`${campo} sm:col-span-2`}
          />
          <textarea
            name="mensagem"
            placeholder={t("form.message")}
            aria-label={t("form.message")}
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            aria-invalid={!!erros?.mensagem}
            className={`${campo} resize-y sm:col-span-2`}
          />

          {/* Honeypot: invisível para pessoas, preenchido só por robôs. */}
          <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
            <input type="text" name="empresa_site" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          {erros && (
            <ul role="alert" className="space-y-1 text-sm text-marca-preto sm:col-span-2">
              {Object.keys(erros).map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <CircleAlert aria-hidden className="size-4 shrink-0" />
                  {t(`errors.${k as "nome" | "email" | "mensagem"}`)}
                </li>
              ))}
            </ul>
          )}

          {recaptchaSiteKey && interagiu && (
            <div className="flex justify-center sm:col-span-2">
              <ReCAPTCHA sitekey={recaptchaSiteKey} onChange={(v: string | null) => setCaptchaDone(!!v)} />
            </div>
          )}

          <div className="mt-3 flex justify-center sm:col-span-2">
            <button type="submit" disabled={!captchaDone || enviando} className={botaoPreto}>
              {t("form.submit")}
            </button>
          </div>
        </form>
      </div>

      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-marca-preto/50 px-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-contato"
            className="w-full max-w-sm rounded-3xl bg-marca-branco p-8 text-center shadow-elevada"
          >
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-marca-cinza-100 text-marca-preto">
              {ok ? <CircleCheck aria-hidden className="size-6" /> : <CircleAlert aria-hidden className="size-6" />}
            </span>
            <h2 id="titulo-modal-contato" className="mt-4 text-lg font-semibold text-marca-preto">
              {ok ? t("successTitle") : t("errorTitle")}
            </h2>
            <p className="mt-2 text-[15px] text-marca-cinza-600">{ok ? t("successMessage") : t("errorMessage")}</p>
            <button type="button" onClick={() => setFechado(estado)} className={`${botaoPreto} mt-6 w-full`}>
              {t("okButton")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
