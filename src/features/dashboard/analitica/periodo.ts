/**
 * Periodos del panel de analítica: semana, mes, trimestre, año, últimos 28 días o rango libre,
 * con su periodo de comparación (anterior o mismo periodo del año pasado).
 * Todas las fechas en formato YYYY-MM-DD, hora local.
 */
export type Modo = "semana" | "mes" | "trimestre" | "anio" | "28d" | "rango";
export type Comparar = "anterior" | "anio";

export interface Seleccion {
  modo: Modo;
  /** Fecha de referencia del periodo (cualquier día dentro de él). */
  ref: string;
  /** Solo para «rango». */
  desde?: string;
  hasta?: string;
  comparar: Comparar;
}

export interface Periodo {
  desde: string;
  hasta: string;
  prevDesde: string;
  prevHasta: string;
  etiqueta: string;
  etiquetaPrev: string;
  dias: number;
  /** El periodo no ha terminado: se compara contra los mismos días del anterior. */
  enCurso: boolean;
}

export const MODOS: { id: Modo; label: string }[] = [
  { id: "semana", label: "Semana" },
  { id: "mes", label: "Mes" },
  { id: "trimestre", label: "Trimestre" },
  { id: "anio", label: "Año" },
  { id: "28d", label: "Últimos 28 días" },
  { id: "rango", label: "Rango" },
];

const p2 = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const fecha = (s: string) => new Date(`${s}T12:00:00`);
export const sumar = (s: string, n: number) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const diasEntre = (a: string, b: string) => Math.round((fecha(b).getTime() - fecha(a).getTime()) / 86400000) + 1;
export const ayer = () => sumar(iso(new Date()), -1);
const min = (a: string, b: string) => (a < b ? a : b);
const restarAnio = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  const ult = new Date(y - 1, m, 0).getDate();
  return `${y - 1}-${p2(m)}-${p2(Math.min(d, ult))}`;
};

const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
const MES_L = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Setiembre", "Octubre", "Noviembre", "Diciembre"];
export const corta = (s: string, conAnio = true) => { const d = fecha(s); return `${d.getDate()} ${MES[d.getMonth()]}${conAnio ? ` ${d.getFullYear()}` : ""}`; };
export const rangoTexto = (a: string, b: string) =>
  a === b ? corta(a) : a.slice(0, 4) === b.slice(0, 4) ? `${corta(a, false)} – ${corta(b)}` : `${corta(a)} – ${corta(b)}`;

/** Inicio y fin del periodo calendario que contiene `ref`. */
function limites(modo: Modo, ref: string): [string, string] {
  const d = fecha(ref);
  const y = d.getFullYear(), m = d.getMonth();
  if (modo === "semana") {
    const lunes = sumar(ref, -((d.getDay() + 6) % 7));
    return [lunes, sumar(lunes, 6)];
  }
  if (modo === "mes") return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
  if (modo === "trimestre") { const q = Math.floor(m / 3) * 3; return [iso(new Date(y, q, 1)), iso(new Date(y, q + 3, 0))]; }
  if (modo === "anio") return [`${y}-01-01`, `${y}-12-31`];
  return [sumar(ref, -27), ref]; // 28d: ref = último día
}

function etiqueta(modo: Modo, desde: string, hasta: string) {
  const d = fecha(desde);
  if (modo === "mes") return `${MES_L[d.getMonth()]} ${d.getFullYear()}`;
  if (modo === "trimestre") return `${Math.floor(d.getMonth() / 3) + 1}.er trimestre ${d.getFullYear()}`.replace("2.er", "2.º").replace("4.er", "4.º");
  if (modo === "anio") return String(d.getFullYear());
  if (modo === "semana") return `Semana del ${rangoTexto(desde, hasta)}`;
  return rangoTexto(desde, hasta);
}

export function calcular(s: Seleccion): Periodo {
  const tope = ayer();
  let desde: string, hasta: string, fin: string;
  if (s.modo === "rango") {
    desde = s.desde ?? sumar(tope, -27);
    hasta = min(s.hasta ?? tope, tope);
    if (desde > hasta) desde = hasta;
    fin = hasta;
  } else {
    [desde, fin] = limites(s.modo, s.modo === "28d" ? min(s.ref, tope) : s.ref);
    hasta = min(fin, tope);
    if (desde > hasta) hasta = desde;
  }
  const dias = diasEntre(desde, hasta);
  const enCurso = hasta < fin;
  let prevDesde: string, prevHasta: string;
  if (s.comparar === "anio") {
    prevDesde = restarAnio(desde);
    prevHasta = restarAnio(hasta);
  } else if (s.modo === "rango" || s.modo === "28d" || s.modo === "semana") {
    prevDesde = sumar(desde, -dias);
    prevHasta = sumar(desde, -1);
  } else {
    // Mes, trimestre o año anterior; si el actual va en curso, los mismos días.
    const [a, b] = limites(s.modo, sumar(desde, -1));
    prevDesde = a;
    prevHasta = min(sumar(a, dias - 1), b);
  }
  return {
    desde, hasta, prevDesde, prevHasta, dias, enCurso,
    etiqueta: etiqueta(s.modo, desde, hasta),
    etiquetaPrev: rangoTexto(prevDesde, prevHasta),
  };
}

/** Mover el periodo hacia atrás (-1) o adelante (+1). */
export function mover(s: Seleccion, dir: -1 | 1): Seleccion {
  if (s.modo === "rango") {
    const p = calcular(s);
    return { ...s, desde: sumar(p.desde, dir * p.dias), hasta: sumar(p.hasta, dir * p.dias) };
  }
  if (s.modo === "28d") return { ...s, ref: sumar(min(s.ref, ayer()), dir * 28) };
  const [a, b] = limites(s.modo, s.ref);
  return { ...s, ref: dir < 0 ? sumar(a, -1) : sumar(b, 1) };
}

export function puedeAvanzar(s: Seleccion) {
  const p = calcular(s);
  return p.hasta < ayer() && !(s.modo !== "rango" && p.enCurso);
}

/** Agrupación de la serie según el largo del periodo. */
export function agrupacion(dias: number): "dia" | "semana" | "mes" {
  return dias <= 45 ? "dia" : dias <= 200 ? "semana" : "mes";
}
export function claveGrupo(f: string, g: "dia" | "semana" | "mes") {
  if (g === "dia") return f;
  if (g === "mes") return `${f.slice(0, 7)}-01`;
  return limites("semana", f)[0];
}
export function etiquetaGrupo(f: string, g: "dia" | "semana" | "mes") {
  const d = fecha(f);
  if (g === "mes") return `${MES[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
  if (g === "semana") return `Sem. ${corta(f, false)}`;
  return corta(f, false);
}
