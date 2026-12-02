// Datas dos formulários do admin (puro, sem I/O). America/Recife é UTC-3 o ano todo (sem horário de verão).
const FUSO = "-03:00";

// "2026-12-25" vira início do dia (ou fim, se `fim`); "2026-12-25T10:30" vira o minuto exato.
// Vazio vale null; formato inválido vale undefined.
export function lerData(valor: string, fim: boolean): string | null | undefined {
  if (!valor) return null;
  let iso: string;
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) iso = `${valor}T${fim ? "23:59:59" : "00:00:00"}${FUSO}`;
  else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(valor)) {
    iso = `${valor.length === 16 ? `${valor}:00` : valor}${FUSO}`;
  } else return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

// Valor de <input type="datetime-local"> (YYYY-MM-DDTHH:mm) em hora de Recife; vazio se não houver.
export function paraDataHoraRecife(iso: string | null): string {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() - 3 * 3600 * 1000).toISOString().slice(0, 16);
}

// "01/12 10:00" em hora de Recife.
export function formatarDiaHoraRecife(iso: string): string {
  const [, mes, dia, hora, min] = /^\d{4}-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(paraDataHoraRecife(iso)) ?? [];
  return `${dia}/${mes} ${hora}:${min}`;
}
