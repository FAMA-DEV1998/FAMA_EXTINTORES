import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";

/**
 * Distrito con buscador para todo el Perú (códigos UBIGEO del INEI).
 * - Lima y Callao se guardan solo con el nombre (como hasta ahora): «Miraflores».
 * - Fuera de Lima se guarda con el departamento para no confundir: «Chincha Alta (Ica)».
 * - Si se escribe algo que no está en la lista, se respeta lo escrito.
 */

type Distrito = { distrito: string; provincia: string; departamento: string; valor: string; busqueda: string };

const normal = (t: string) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

let cache: Promise<Distrito[]> | null = null;
function cargarDistritos(): Promise<Distrito[]> {
  cache ??= import("../../constants/distritosPeru").then(({ DISTRITOS_PERU }) =>
    DISTRITOS_PERU.map((fila) => {
      const [distrito, provincia, departamento] = fila.split("|");
      const enLima = provincia === "Lima" || departamento === "Callao";
      return { distrito, provincia, departamento, valor: enLima ? distrito : `${distrito} (${departamento})`, busqueda: normal(`${distrito} ${provincia} ${departamento}`) };
    }),
  );
  return cache;
}

interface Props {
  value: string;
  onChange: (valor: string) => void;
  /** Clases del campo de texto (para que se vea igual que los demás campos del formulario). */
  className: string;
  tema?: "claro" | "oscuro";
  placeholder?: string;
  id?: string;
}

export default function CampoDistrito({ value, onChange, className, tema = "oscuro", placeholder = "Escribe el distrito…", id }: Props) {
  const [lista, setLista] = useState<Distrito[] | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const listaId = useId();

  useEffect(() => {
    if (!abierto || lista) return;
    let vivo = true;
    // Sin señal y sin la lista guardada: se puede escribir el distrito a mano.
    cargarDistritos().then((l) => { if (vivo) setLista(l); }).catch(() => { cache = null; if (vivo) setLista([]); });
    return () => { vivo = false; };
  }, [abierto, lista]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);

  const q = normal(value.replace(/\(.*\)$/, ""));
  const opciones = useMemo(() => {
    if (!lista) return [];
    if (!q) return lista.filter((d) => d.provincia === "Lima").slice(0, 8);
    const empieza = lista.filter((d) => normal(d.distrito).startsWith(q));
    const contiene = lista.filter((d) => !normal(d.distrito).startsWith(q) && d.busqueda.includes(q));
    // Lima y Callao primero: son la mayoría de los clientes.
    // Orden: Lima y Callao primero (la mayoría de clientes); luego los de una provincia con ese mismo nombre
    // (así «Chincha» muestra primero Chincha Alta); luego el nombre más corto.
    const peso = (d: Distrito) => (d.provincia === "Lima" || d.departamento === "Callao" ? 0 : normal(d.provincia).startsWith(q) ? 1 : 2);
    return [...empieza.sort((a, b) => peso(a) - peso(b) || a.distrito.length - b.distrito.length), ...contiene].slice(0, 8);
  }, [lista, q]);

  const elegir = (d: Distrito) => { onChange(d.valor); setAbierto(false); };
  const oscuro = tema === "oscuro";

  return (
    <div ref={ref} className="relative">
      <input
        id={id}
        className={className}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={abierto}
        aria-controls={listaId}
        aria-autocomplete="list"
        onFocus={() => setAbierto(true)}
        onChange={(e) => { onChange(e.target.value); setAbierto(true); setActivo(0); }}
        onKeyDown={(e) => {
          if (!abierto) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActivo((i) => Math.min(i + 1, opciones.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActivo((i) => Math.max(i - 1, 0)); }
          else if (e.key === "Enter" && opciones[activo]) { e.preventDefault(); elegir(opciones[activo]); }
          else if (e.key === "Escape") { e.stopPropagation(); setAbierto(false); }
        }}
      />
      {abierto && (
        <ul id={listaId} role="listbox"
          className={`absolute z-50 left-0 right-0 mt-1 max-h-72 overflow-y-auto rounded-xl border shadow-xl p-1 ${oscuro ? "bg-zinc-900 border-zinc-700" : "bg-white border-zinc-200"}`}>
          {!lista && <li className={`px-3 py-2.5 text-sm ${oscuro ? "text-zinc-400" : "text-zinc-500"}`}>Cargando distritos…</li>}
          {lista && opciones.length === 0 && (
            <li className={`px-3 py-2.5 text-sm ${oscuro ? "text-zinc-400" : "text-zinc-500"}`}>No está en la lista. Se guardará tal como lo escribiste.</li>
          )}
          {opciones.map((d, i) => (
            <li key={`${d.distrito}|${d.provincia}|${d.departamento}`} role="option" aria-selected={i === activo}
              onPointerDown={(e) => { e.preventDefault(); elegir(d); }}
              onMouseEnter={() => setActivo(i)}
              className={`flex items-start gap-2 px-3 py-2 rounded-lg cursor-pointer ${i === activo ? (oscuro ? "bg-zinc-800" : "bg-zinc-100") : ""}`}>
              <MapPin className={`w-4 h-4 mt-0.5 shrink-0 ${oscuro ? "text-zinc-500" : "text-zinc-400"}`} />
              <span className="min-w-0">
                <span className={`block text-sm font-bold ${oscuro ? "text-zinc-100" : "text-zinc-800"}`}>{d.distrito}</span>
                <span className={`block text-xs ${oscuro ? "text-zinc-400" : "text-zinc-500"}`}>{d.provincia === d.departamento ? d.departamento : `${d.provincia}, ${d.departamento}`}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
