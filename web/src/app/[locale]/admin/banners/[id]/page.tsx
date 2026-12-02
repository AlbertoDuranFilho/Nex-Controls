import { notFound, redirect } from "next/navigation";
import CabecalhoAdmin from "@/components/admin/CabecalhoAdmin";
import VoltarAdmin from "@/components/admin/VoltarAdmin";
import FormBanner from "@/components/admin/FormBanner";
import { ehAdmin } from "@/lib/auth/exigir-admin";
import { obterBannerAdmin } from "@/services/banners-admin";

type Props = { params: Promise<{ locale: string; id: string }> };

export default async function EditarBannerPage({ params }: Props) {
  const { locale, id } = await params;
  if (!(await ehAdmin())) redirect(`/${locale}`);
  const banner = await obterBannerAdmin(id);
  if (!banner) notFound();

  return (
    <div>
      <VoltarAdmin href={`/${locale}/admin/banners`}>Voltar para banners</VoltarAdmin>
      <CabecalhoAdmin titulo={banner.textos.pt.titulo} descricao="Editar banner" />
      <FormBanner key={banner.id} banner={banner} locale={locale} />
    </div>
  );
}
