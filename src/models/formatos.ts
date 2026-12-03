const dois = (n: number) => String(n).padStart(2, '0');

/** Data local no formato AAAA-MM-DD (sem converter para UTC). */
export const isoData = (d: Date): string => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const agoraIso = (): string => {
  const d = new Date();
  return `${isoData(d)}T${dois(d.getHours())}:${dois(d.getMinutes())}:${dois(d.getSeconds())}`;
};
export const data = (iso: string): string => iso.slice(0, 10).split('-').reverse().join('/');
export const diaMes = (iso: string): string => data(iso).slice(0, 5);
export const hora = (iso: string): string => iso.slice(11, 16);
export const dataHora = (iso: string): string => `${data(iso)} ${hora(iso)}`;
export const megabytes = (bytes: number): string => `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`;
export const nota = (n: number): string => n.toFixed(1).replace('.', ',');
