import { setRequestLocale } from "next-intl/server";
import ContactForm from "@/components/ContactForm";
import PrecosCatalogo from "@/components/catalogo/PrecosCatalogo";
import CarrosselBanners from "@/components/home/CarrosselBanners";
import SecaoApp from "@/components/home/SecaoApp";
import SecaoCatalogo from "@/components/home/SecaoCatalogo";
import SecaoLancamentos from "@/components/home/SecaoLancamentos";
import SecaoSobre from "@/components/home/SecaoSobre";
import TopoVideo from "@/components/home/TopoVideo";
import { listarBannersVisiveis, localizarLink } from "@/services/banners";
import { listarLancamentos, listarProdutosPublicos } from "@/services/catalogo";

// Banners têm período (início/fim): 5 min no máximo de atraso; o admin revalida na hora ao salvar.
export const revalidate = 300;

// Cartões do catálogo mostrados na home (o resto fica em "Ver catálogo completo").
const DESTAQUES = 8;

function vazio(rotulo: string) {
  return (e: unknown): never[] => {
    console.error(`Falha ao carregar ${rotulo} da home:`, e);
    return [];
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // A home nunca cai por causa de banner, lançamento ou catálogo: cada um vira lista vazia.
  const [banners, lancamentos, todos] = await Promise.all([
    listarBannersVisiveis(locale).catch(vazio("os banners")),
    listarLancamentos(4).catch(vazio("os lançamentos")),
    listarProdutosPublicos().catch(vazio("o catálogo")),
  ]);
  const produtos = todos.slice(0, DESTAQUES);

  const slides = banners.map((b) => ({
    id: b.id,
    selo: b.selo ?? "",
    titulo: b.titulo,
    texto: b.texto ?? "",
    link_rotulo: b.link_rotulo ?? "",
    link_url: localizarLink(b.link_url, locale),
    imagem_url: b.imagem_url,
    imagem_alt: b.imagem_alt,
  }));
  // Um só provedor de preços para lançamentos e catálogo (uma consulta para o lojista logado).
  const ids = [...new Set([...lancamentos, ...produtos].map((p) => p.id))];

  return (
    <>
      <TopoVideo locale={locale} />
      {slides.length > 0 ? <CarrosselBanners banners={slides} /> : null}
      <PrecosCatalogo ids={ids}>
        {lancamentos.length > 0 ? <SecaoLancamentos produtos={lancamentos} locale={locale} /> : null}
        <SecaoCatalogo produtos={produtos} locale={locale} />
      </PrecosCatalogo>
      <SecaoSobre />
      <SecaoApp />
      <ContactForm />
    </>
  );
}
