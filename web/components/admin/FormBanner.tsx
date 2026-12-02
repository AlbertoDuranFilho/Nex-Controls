"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarRange, Eye, ImageIcon, Languages, Link2, Save } from "lucide-react";
import { AvisoAdmin, CaixaSelecao, CampoAdmin } from "@/components/admin/CamposAdmin";
import UploadCloudinary from "@/components/admin/UploadCloudinary";
import BannerSlide from "@/components/banners/BannerSlide";
import CartaoConta from "@/components/conta/CartaoConta";
import Botao from "@/components/ui/Botao";
import { CAMPOS_BANNER, IDIOMAS_BANNER, type TextosBanner } from "@/lib/admin/banner";
import { paraDataHoraRecife } from "@/lib/admin/datas";
import type { ResultadoAdmin } from "@/lib/admin/resultado";
import { useAcao, useTransicao } from "@/lib/react/destravar-transicao";
import { salvarBanner, type BannerAdmin } from "@/services/banners-admin";

type Estado = ResultadoAdmin<{ id: string }> | null;
type Idioma = (typeof IDIOMAS_BANNER)[number];
type Campo = (typeof CAMPOS_BANNER)[number];

const NOME_IDIOMA: Record<Idioma, string> = { pt: "português", en: "inglês", es: "espanhol" };
const ROTULO_IDIOMA: Record<Idioma, string> = { pt: "PT", en: "EN", es: "ES" };
const ROTULO_CAMPO: Record<Campo, string> = {
  selo: "Selo (ex.: Lançamento)",
  titulo: "Título",
  texto: "Texto curto",
  link_rotulo: "Texto do botão",
  imagem_alt: "Descrição da imagem",
};

type Valores = Record<string, string>;

function valoresIniciais(b?: BannerAdmin): Valores {
  const v: Valores = {};
  for (const i of IDIOMAS_BANNER) {
    const t = (b?.textos?.[i] ?? {}) as Partial<TextosBanner>;
    for (const c of CAMPOS_BANNER) v[`${i}_${c}`] = t[c] ?? "";
  }
  return v;
}

const imagemValida = (url: string) => {
  if (!/^https:\/\/\S+$/.test(url)) return false;
  try {
    return !!new URL(url).hostname;
  } catch {
    return false;
  }
};

// Evita que o clique no botão do slide (pré-visualização) navegue para fora do formulário.
const bloquearCliques = (e: React.MouseEvent) => {
  if ((e.target as HTMLElement).closest("a")) e.preventDefault();
};

export default function FormBanner({ banner, locale }: { banner?: BannerAdmin; locale: string }) {
  const router = useRouter();
  const [estado, action, pendenteAcao] = useAcao<Estado, FormData>(salvarBanner, null);
  const [emTransicao, iniciar] = useTransicao();
  const pendente = pendenteAcao || emTransicao;

  const [idioma, setIdioma] = useState<Idioma>("pt");
  const [valores, setValores] = useState<Valores>(() => valoresIniciais(banner));
  const [imagem, setImagem] = useState(banner?.imagem_url ?? "");
  const [versaoImagem, setVersaoImagem] = useState(0);
  const [link, setLink] = useState(banner?.link_url ?? "");

  const definir = (nome: string) => (valor: string) => setValores((v) => ({ ...v, [nome]: valor }));

  // Banner recém-criado vai para a edição (reenviar criaria de novo).
  const criadoId = !banner && estado?.ok ? estado.dados.id : null;
  useEffect(() => {
    if (criadoId) router.replace(`/${locale}/admin/banners/${criadoId}`);
  }, [criadoId, locale, router]);

  // Pré-visualização no idioma da aba; campo sem tradução usa o português.
  const doIdioma = (c: Campo) => valores[`${idioma}_${c}`]?.trim() || valores[`pt_${c}`]?.trim() || "";

  return (
    <form
      onSubmit={(ev) => {
        // Sem action={...}: o React 19 limparia os campos quando a validação falha.
        ev.preventDefault();
        const dados = new FormData(ev.currentTarget);
        iniciar(() => action(dados));
      }}
      method="post"
      className="max-w-4xl space-y-6"
    >
      <input type="hidden" name="id" value={banner?.id ?? ""} />

      <CartaoConta titulo="Textos" idTitulo="textos" icone={Languages} descricao="Português é obrigatório. Inglês e espanhol vazios mostram o texto em português.">
        <div role="group" aria-label="Idioma dos textos" className="mb-5 flex gap-2">
          {IDIOMAS_BANNER.map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={idioma === i}
              onClick={() => setIdioma(i)}
              className={`h-9 rounded-full border px-4 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-marca-preto focus-visible:ring-offset-2 focus-visible:outline-none ${
                idioma === i
                  ? "border-marca-preto bg-marca-preto text-marca-branco"
                  : "border-marca-cinza-300 bg-marca-branco text-marca-cinza-700 hover:border-marca-preto"
              }`}
            >
              {ROTULO_IDIOMA[i]}
            </button>
          ))}
        </div>
        {IDIOMAS_BANNER.map((i) => (
          <div key={i} hidden={idioma !== i} className="grid gap-5 sm:grid-cols-2">
            {CAMPOS_BANNER.map((c) => (
              <CampoAdmin
                key={c}
                id={`${i}_${c}`}
                label={`${ROTULO_CAMPO[c]} em ${NOME_IDIOMA[i]}${i === "pt" && (c === "titulo" || c === "imagem_alt") ? " *" : ""}`}
                defaultValue={valores[`${i}_${c}`]}
                aoMudar={definir(`${i}_${c}`)}
                className={c === "titulo" || c === "texto" || c === "imagem_alt" ? "sm:col-span-2" : ""}
              />
            ))}
          </div>
        ))}
      </CartaoConta>

      <CartaoConta titulo="Imagem e link" idTitulo="imagem" icone={ImageIcon}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-3 sm:col-span-2">
            <CampoAdmin
              key={versaoImagem}
              id="imagem_url"
              label="Endereço da imagem (https://)"
              type="url"
              inputMode="url"
              required
              placeholder="https://res.cloudinary.com/..."
              defaultValue={imagem}
              aoMudar={setImagem}
            />
            <UploadCloudinary
              tipo="image"
              aoEnviar={(url) => {
                setImagem(url);
                setVersaoImagem((n) => n + 1);
              }}
            />
          </div>
          <CampoAdmin
            id="link_url"
            label="Link do botão (opcional)"
            placeholder="/pt/catalogo/nx-4703 ou https://..."
            defaultValue={banner?.link_url}
            aoMudar={setLink}
            className="sm:col-span-2"
          />
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-marca-cinza-500">
          <Link2 aria-hidden className="size-3.5 shrink-0" />
          Com link, o texto do botão (em português) é obrigatório.
        </p>
      </CartaoConta>

      <CartaoConta titulo="Exibição" idTitulo="exibicao" icone={CalendarRange} descricao="Horário de Recife. Início vazio = agora; fim vazio = sem fim.">
        <div className="grid gap-5 sm:grid-cols-3">
          <CampoAdmin id="inicio" label="Início" type="datetime-local" defaultValue={paraDataHoraRecife(banner?.inicio ?? null)} />
          <CampoAdmin id="fim" label="Fim" type="datetime-local" defaultValue={paraDataHoraRecife(banner?.fim ?? null)} />
          <CampoAdmin
            id="ordem"
            label="Ordem (menor primeiro)"
            inputMode="numeric"
            mascara={(v) => v.replace(/\D/g, "")}
            defaultValue={banner?.ordem ?? 0}
          />
        </div>
        <div className="mt-5">
          <CaixaSelecao name="ativo" defaultChecked={banner?.ativo ?? true}>
            Banner ativo
          </CaixaSelecao>
        </div>
      </CartaoConta>

      <CartaoConta titulo="Pré-visualização" idTitulo="previa" icone={Eye} descricao={`Como aparece em ${NOME_IDIOMA[idioma]}.`}>
        <div data-testid="previa-banner" onClickCapture={bloquearCliques}>
          <BannerSlide
            banner={{
              selo: doIdioma("selo"),
              titulo: doIdioma("titulo") || "Título do banner",
              texto: doIdioma("texto"),
              link_rotulo: doIdioma("link_rotulo"),
              link_url: link.trim() || null,
              imagem_url: imagemValida(imagem.trim()) ? imagem.trim() : "",
              imagem_alt: doIdioma("imagem_alt"),
            }}
          />
        </div>
      </CartaoConta>

      <AvisoAdmin tipo={estado?.ok ? "ok" : "erro"} papel={estado?.ok ? "status" : "alert"}>
        {estado && !estado.ok ? estado.erro : banner && estado?.ok ? "Banner salvo." : null}
      </AvisoAdmin>

      <Botao type="submit" carregando={pendente} icone={Save} className="px-6">
        Salvar banner
      </Botao>
    </form>
  );
}
