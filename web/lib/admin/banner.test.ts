import { describe, expect, it } from "vitest";
import { situacaoBanner, validarBanner } from "./banner";

function form(campos: Record<string, string> = {}) {
  const f = new FormData();
  f.set("pt_titulo", "Nova linha NX");
  f.set("pt_imagem_alt", "Placa NX 4703");
  f.set("imagem_url", "https://res.cloudinary.com/x/image/upload/a.png");
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

const erro = (campos: Record<string, string>) => {
  const r = validarBanner(form(campos));
  return r.ok ? null : r.erro;
};

describe("validarBanner: textos", () => {
  it("exige título e descrição da imagem em português", () => {
    expect(erro({ pt_titulo: " " })).toBe("Informe o título em português.");
    expect(erro({ pt_imagem_alt: "" })).toBe("Descreva a imagem em português (acessibilidade).");
  });

  it.each([
    ["titulo", 81, "O título pode ter no máximo 80 caracteres."],
    ["selo", 21, "O selo pode ter no máximo 20 caracteres."],
    ["texto", 161, "O texto pode ter no máximo 160 caracteres."],
    ["link_rotulo", 31, "O texto do botão pode ter no máximo 30 caracteres."],
    ["imagem_alt", 201, "A descrição da imagem pode ter no máximo 200 caracteres."],
  ])("limita %s a partir de %i caracteres, em qualquer idioma", (campo, n, msg) => {
    for (const idioma of ["pt", "en", "es"]) {
      expect(erro({ pt_link_rotulo: "Ver", link_url: "/pt", [`${idioma}_${campo}`]: "a".repeat(n) })).toBe(msg);
    }
  });

  it("aceita exatamente o limite (contando caracteres, não bytes)", () => {
    expect(erro({ pt_titulo: "é".repeat(80), pt_selo: "😀".repeat(20) })).toBeNull();
  });

  it("omite en/es vazios do jsonb", () => {
    const r = validarBanner(form({ en_titulo: "New line", es_selo: "  " }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.dados.textos.en).toEqual({ titulo: "New line" });
    expect(r.dados.textos.es).toEqual({});
    expect(r.dados.textos.pt).toEqual({
      selo: "",
      titulo: "Nova linha NX",
      texto: "",
      link_rotulo: "",
      imagem_alt: "Placa NX 4703",
    });
  });
});

describe("validarBanner: imagem e link", () => {
  it("exige imagem https", () => {
    expect(erro({ imagem_url: "" })).toBe("Informe a imagem do banner (endereço https://).");
    expect(erro({ imagem_url: "http://a.com/a.png" })).toBe("Informe a imagem do banner (endereço https://).");
  });

  it.each(["javascript:alert(1)", "http://a.com", "//a.com", "/\\a.com", "/\t/evil.com", "/pt/\nx", "https://a.com/\u0000", "/pt\u007f"])(
    "recusa link %j",
    (link) => {
      expect(erro({ link_url: link, pt_link_rotulo: "Ver" })).toBe(
        "Link inválido: use um caminho do site (/pt/...) ou https://.",
      );
    },
  );

  it("aceita caminho do site e https, e vazio vira null", () => {
    for (const link of ["/pt/catalogo/nx-4703", "https://exemplo.com", "/"]) {
      const r = validarBanner(form({ link_url: link, pt_link_rotulo: "Ver" }));
      expect(r.ok && r.dados.link_url).toBe(link);
    }
    const r = validarBanner(form());
    expect(r.ok && r.dados.link_url).toBeNull();
  });

  it("link exige o texto do botão em português", () => {
    expect(erro({ link_url: "/pt/catalogo" })).toBe("Informe o texto do botão.");
    expect(erro({ link_url: "/pt/catalogo", pt_link_rotulo: "  " })).toBe("Informe o texto do botão.");
  });
});

describe("validarBanner: período, ordem e ativo", () => {
  it("inicio vazio vale agora", () => {
    const antes = Date.now();
    const r = validarBanner(form());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const t = new Date(r.dados.inicio).getTime();
    expect(t).toBeGreaterThanOrEqual(antes);
    expect(t).toBeLessThanOrEqual(Date.now());
    expect(r.dados.fim).toBeNull();
  });

  it("interpreta datetime-local como hora de Recife", () => {
    const r = validarBanner(form({ inicio: "2026-12-01T10:00", fim: "2026-12-31T23:30" }));
    expect(r.ok && r.dados.inicio).toBe("2026-12-01T13:00:00.000Z");
    expect(r.ok && r.dados.fim).toBe("2027-01-01T02:30:00.000Z");
  });

  it("fim deve ser depois do início", () => {
    expect(erro({ inicio: "2026-12-01T10:00", fim: "2026-12-01T10:00" })).toBe("O fim deve ser depois do início.");
    expect(erro({ inicio: "2026-12-02T10:00", fim: "2026-12-01T10:00" })).toBe("O fim deve ser depois do início.");
  });

  it("rejeita data inválida", () => {
    expect(erro({ inicio: "amanhã" })).toBe("Data inválida.");
    expect(erro({ fim: "31/12" })).toBe("Data inválida.");
  });

  it("ordem inteira (padrão 0) e ativo por checkbox", () => {
    const a = validarBanner(form());
    expect(a.ok && a.dados.ordem).toBe(0);
    expect(a.ok && a.dados.ativo).toBe(false);
    const b = validarBanner(form({ ordem: "3", ativo: "on" }));
    expect(b.ok && b.dados.ordem).toBe(3);
    expect(b.ok && b.dados.ativo).toBe(true);
    expect(erro({ ordem: "1,5" })).toBe("A ordem deve ser um número inteiro.");
  });
});

describe("situacaoBanner", () => {
  const agora = new Date("2026-12-10T12:00:00Z");
  it("cobre os 4 estados", () => {
    expect(situacaoBanner({ ativo: false, inicio: "2026-12-01T00:00:00Z", fim: null }, agora)).toBe("desativado");
    expect(situacaoBanner({ ativo: true, inicio: "2026-12-11T00:00:00Z", fim: null }, agora)).toBe("agendado");
    expect(situacaoBanner({ ativo: true, inicio: "2026-12-01T00:00:00Z", fim: "2026-12-10T12:00:00Z" }, agora)).toBe(
      "encerrado",
    );
    expect(situacaoBanner({ ativo: true, inicio: "2026-12-01T00:00:00Z", fim: "2026-12-20T00:00:00Z" }, agora)).toBe(
      "no_ar",
    );
    expect(situacaoBanner({ ativo: true, inicio: "2026-12-10T12:00:00Z", fim: null }, agora)).toBe("no_ar");
  });
});
