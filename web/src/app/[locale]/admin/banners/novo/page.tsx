import { redirect } from "next/navigation";
import CabecalhoAdmin from "@/components/admin/CabecalhoAdmin";
import VoltarAdmin from "@/components/admin/VoltarAdmin";
import FormBanner from "@/components/admin/FormBanner";
import { ehAdmin } from "@/lib/auth/exigir-admin";

export default async function NovoBannerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!(await ehAdmin())) redirect(`/${locale}`);
  return (
    <div>
      <VoltarAdmin href={`/${locale}/admin/banners`}>Voltar para banners</VoltarAdmin>
      <CabecalhoAdmin titulo="Novo banner" descricao="Português é obrigatório; inglês e espanhol são opcionais." />
      <FormBanner locale={locale} />
    </div>
  );
}
