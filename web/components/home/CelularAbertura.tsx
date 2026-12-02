import Image from "next/image";

// Celular desenhado em CSS (moldura preta, ilha), inclinado -6°, com a tela de abertura do app:
// logo Nex centralizada e a barrinha de carregamento (parada com "reduzir movimento").
export default function CelularAbertura({ alt }: { alt: string }) {
  return (
    <div className="-rotate-6" role="img" aria-label={alt}>
      <div className="h-[450px] w-[220px] rounded-[42px] bg-marca-preto p-2.5 shadow-[0_50px_80px_rgb(0_0_0/0.28),inset_0_0_0_2px_var(--color-marca-cinza-700)]">
        <div className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[33px] bg-marca-branco">
          <span aria-hidden="true" className="absolute top-2.5 left-1/2 h-[19px] w-[66px] -translate-x-1/2 rounded-full bg-marca-preto" />
          <Image src="/images/logo.png" alt="" width={130} height={68} className="h-auto w-[130px]" />
          <span aria-hidden="true" className="relative mt-6 block h-0.5 w-[34px] overflow-hidden rounded-full bg-marca-cinza-200">
            <span className="animate-carregar-abertura absolute inset-y-0 left-0 w-3 rounded-full bg-marca-preto" />
          </span>
        </div>
      </div>
    </div>
  );
}
