// Cabeçalho padrão das seções da home: rótulo pequeno espaçado + título leve com a segunda parte em negrito.
export default function TituloSecao({
  id,
  rotulo,
  titulo1,
  titulo2,
  escuro = false,
  centro = false,
  quebra = false,
}: {
  id: string;
  rotulo: string;
  titulo1: string;
  titulo2: string;
  escuro?: boolean;
  centro?: boolean;
  /** Segunda parte do título em linha própria. */
  quebra?: boolean;
}) {
  return (
    <div className={centro ? "text-center" : ""}>
      <p
        className={`text-[11px] font-medium tracking-[0.32em] uppercase sm:text-xs ${
          escuro ? "text-marca-cinza-400" : "text-marca-cinza-500"
        }`}
      >
        {rotulo}
      </p>
      <h2
        id={id}
        className={`mt-3 text-3xl leading-[1.08] font-light tracking-[-0.025em] text-balance md:text-[2.5rem] ${
          escuro ? "text-marca-branco" : "text-marca-preto"
        }`}
      >
        {titulo1}
        {quebra ? <br /> : " "}
        <span className="font-semibold">{titulo2}</span>
      </h2>
    </div>
  );
}
