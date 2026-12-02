import Image from "next/image";
import { GalleryHorizontal, Pencil, Plus } from "lucide-react";
import { redirect } from "next/navigation";
import AcoesBanner from "@/components/admin/AcoesBanner";
import CabecalhoAdmin from "@/components/admin/CabecalhoAdmin";
import { CelulaAdmin, LinhaAdmin, TabelaAdmin, VazioAdmin } from "@/components/admin/TabelaAdmin";
import Botao from "@/components/ui/Botao";
import Selo, { type TomSelo } from "@/components/ui/Selo";
import { situacaoBanner, type SituacaoBanner } from "@/lib/admin/banner";
import { formatarDiaHoraRecife } from "@/lib/admin/datas";
import { ehAdmin } from "@/lib/auth/exigir-admin";
import { imagemNaoOtimizada } from "@/lib/imagem";
import { listarBannersAdmin } from "@/services/banners-admin";

const SITUACAO: Record<SituacaoBanner, { rotulo: string; tom: TomSelo }> = {
  no_ar: { rotulo: "No ar", tom: "verde" },
  agendado: { rotulo: "Agendado", tom: "ambar" },
  encerrado: { rotulo: "Encerrado", tom: "neutro" },
  desativado: { rotulo: "Desativado", tom: "neutro" },
};

export default async function ListaBannersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!(await ehAdmin())) redirect(`/${locale}`);
  const banners = await listarBannersAdmin();
  const agora = new Date();

  return (
    <div>
      <CabecalhoAdmin titulo="Banners" descricao="Faixas da página inicial, com período de exibição e textos em 3 idiomas.">
        <Botao href={`/${locale}/admin/banners/novo`} icone={Plus}>
          Novo banner
        </Botao>
      </CabecalhoAdmin>

      {banners.length === 0 ? (
        <VazioAdmin icone={GalleryHorizontal}>Nenhum banner cadastrado.</VazioAdmin>
      ) : (
        <TabelaAdmin
          colunas={[
            "Imagem",
            "Título",
            "Período",
            "Ordem",
            "Situação",
            <span key="a" className="sr-only">Ações</span>,
          ]}
        >
          {banners.map((b) => {
            const s = SITUACAO[situacaoBanner(b, agora)];
            return (
              <LinhaAdmin key={b.id}>
                <CelulaAdmin>
                  <span className="relative block h-12 w-20 overflow-hidden rounded-lg bg-marca-cinza-100">
                    <Image
                      src={b.imagem_url}
                      alt=""
                      fill
                      sizes="80px"
                      unoptimized={imagemNaoOtimizada(b.imagem_url)}
                      className="object-contain"
                    />
                  </span>
                </CelulaAdmin>
                <CelulaAdmin className="font-medium text-marca-preto">
                  <span className="break-words">{b.textos.pt.titulo}</span>
                </CelulaAdmin>
                <CelulaAdmin rotulo="Período" className="text-marca-cinza-800 md:whitespace-nowrap">
                  {`${formatarDiaHoraRecife(b.inicio)} → ${b.fim ? formatarDiaHoraRecife(b.fim) : "sem fim"}`}
                </CelulaAdmin>
                <CelulaAdmin rotulo="Ordem" className="whitespace-nowrap">{b.ordem}</CelulaAdmin>
                <CelulaAdmin rotulo="Situação">
                  <Selo tom={s.tom}>{s.rotulo}</Selo>
                </CelulaAdmin>
                <CelulaAdmin alinhar="direita" className="justify-end gap-1 whitespace-nowrap">
                  <Botao href={`/${locale}/admin/banners/${b.id}`} variante="fantasma" tamanho="sm" icone={Pencil}>
                    Editar
                  </Botao>
                  <AcoesBanner id={b.id} ativo={b.ativo} />
                </CelulaAdmin>
              </LinhaAdmin>
            );
          })}
        </TabelaAdmin>
      )}
    </div>
  );
}
