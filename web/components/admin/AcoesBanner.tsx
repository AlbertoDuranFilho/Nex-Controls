"use client";

import { Power, PowerOff, Trash2 } from "lucide-react";
import Botao from "@/components/ui/Botao";
import { useAcao } from "@/lib/react/destravar-transicao";
import type { ResultadoAdmin } from "@/lib/admin/resultado";
import { definirBannerAtivo, excluirBanner } from "@/services/banners-admin";

const estiloErro =
  "ml-2 max-w-48 rounded-xl border border-marca-cinza-300 bg-marca-cinza-50 px-2 py-1 text-xs break-words whitespace-normal text-marca-preto";

// Ativar/desativar e excluir (com confirmação) de um banner na lista.
export default function AcoesBanner({ id, ativo }: { id: string; ativo: boolean }) {
  const [estadoAtivo, acaoAtivo, pendenteAtivo] = useAcao<ResultadoAdmin | null, FormData>(
    async () => definirBannerAtivo(id, !ativo),
    null,
  );
  const [estadoExcluir, acaoExcluir, pendenteExcluir] = useAcao<ResultadoAdmin | null, FormData>(
    async () => excluirBanner(id),
    null,
  );
  const erro = (estadoAtivo && !estadoAtivo.ok && estadoAtivo.erro) || (estadoExcluir && !estadoExcluir.ok && estadoExcluir.erro) || null;
  return (
    <>
      <form action={acaoAtivo} className="inline-flex items-center">
        <Botao type="submit" variante="fantasma" tamanho="sm" icone={ativo ? PowerOff : Power} carregando={pendenteAtivo}>
          {ativo ? "Desativar" : "Ativar"}
        </Botao>
      </form>
      <form
        action={acaoExcluir}
        onSubmit={(e) => {
          if (!window.confirm("Excluir este banner? Isso não pode ser desfeito.")) e.preventDefault();
        }}
        className="inline-flex items-center"
      >
        <Botao type="submit" variante="fantasma" tamanho="sm" icone={Trash2} carregando={pendenteExcluir}>
          Excluir
        </Botao>
      </form>
      {erro ? (
        <span role="alert" className={estiloErro}>
          {erro}
        </span>
      ) : null}
    </>
  );
}
