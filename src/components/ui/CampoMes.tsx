import { MESES } from "../../constants";

/**
 * Mes y año en español. Reemplaza a <input type="month">, que el navegador
 * muestra en su propio idioma («December 2026»). Valor: «AAAA-MM» (o "" si está vacío).
 */
export default function CampoMes({ value, onChange, className, permitirVacio = false, tema = "oscuro" }: {
  value: string;
  onChange: (valor: string) => void;
  className: string;
  permitirVacio?: boolean;
  tema?: "claro" | "oscuro";
}) {
  const [anioTxt, mesTxt] = (value || "").split("-");
  const anioActual = new Date().getFullYear();
  const anio = anioTxt || String(anioActual);
  const mes = mesTxt ? String(Number(mesTxt)) : "";
  const anios = Array.from({ length: 12 }, (_, i) => String(anioActual - 5 + i));
  if (!anios.includes(anio)) anios.unshift(anio);
  const fijar = (m: string, a: string) => onChange(m ? `${a}-${m.padStart(2, "0")}` : "");
  const opcion = tema === "oscuro" ? "bg-zinc-900" : undefined;
  return (
    <div className="grid grid-cols-[1fr_auto] gap-2">
      <select aria-label="Mes" className={className} value={mes} onChange={(e) => fijar(e.target.value, anio)}>
        {(permitirVacio || !mes) && <option value="" className={opcion}>Mes…</option>}
        {MESES.map((m) => <option key={m.value} value={m.value} className={opcion}>{m.label}</option>)}
      </select>
      <select aria-label="Año" className={className} value={anio} onChange={(e) => fijar(mes || "1", e.target.value)}>
        {anios.map((a) => <option key={a} value={a} className={opcion}>{a}</option>)}
      </select>
    </div>
  );
}
