import type { ReactNode } from "react";
import { CircleAlert, Megaphone, MessageCircle, MousePointerClick, Search, Target, Wallet } from "lucide-react";
import { Bloque, Delta, Grafico, Indicador, Tabla, Vacio, cambio, dinero, num, pct, type MetricaSerie } from "./componentes";

/* Pestaña «Publicidad»: Google Ads (vía GA4) y Meta Ads (Facebook e Instagram). */

type Informe = any;

function Dato({ label, valor, antes, invertido, neutro }: { label: string; valor: ReactNode; antes?: { a: number | null | undefined; b: number | null | undefined }; invertido?: boolean; neutro?: boolean }) {
  return (
    <div className="rounded-xl bg-zinc-900/50 p-3 min-w-0">
      <p className="text-[11px] font-bold text-zinc-500">{label}</p>
      <p className="text-lg font-black text-white tabular-nums mt-0.5 break-all">{valor}</p>
      {antes && !neutro && cambio(antes.a, antes.b) !== null && <div className="mt-1"><Delta a={antes.a} b={antes.b} invertido={invertido} /></div>}
    </div>
  );
}

function SinConexion({ titulo, pasos }: { titulo: string; pasos: string[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-zinc-800 p-4">
      <p className="flex items-center gap-2 text-sm font-black text-zinc-200"><CircleAlert className="w-4 h-4 text-amber-400" />{titulo}</p>
      <ol className="list-decimal pl-5 text-xs text-zinc-400 space-y-1">{pasos.map((p) => <li key={p}>{p}</li>)}</ol>
    </div>
  );
}

export function Publicidad({ inf, dias }: { inf: Informe; dias: number }) {
  const pb = inf.publicidad;
  const mon = pb?.moneda ?? "PEN";
  const $ = (x: number | null | undefined) => dinero(x, mon);
  const k = inf.kpis;
  const g = pb.google, m = pb.meta;
  const metricas: MetricaSerie[] = [
    { id: "gastoGoogle", label: "Inversión Google Ads", color: "bg-sky-500", formato: $ },
    { id: "gastoMeta", label: "Inversión Meta Ads", color: "bg-indigo-500", formato: $ },
  ];

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Indicador icono={Wallet} tono="ambar" titulo="Inversión total" valor={k.gastoAnuncios?.[0]} anterior={k.gastoAnuncios?.[1]} formato={$} detalle={`Google ${$(g.gasto)} · Meta ${$(m.gasto)}`} ayuda="Lo invertido en anuncios en el periodo. Más inversión no es buena ni mala por sí sola: mira el costo por contacto." />
        <Indicador icono={MessageCircle} tono="verde" titulo="Contactos desde anuncios" valor={k.contactosAnuncios?.[0]} anterior={k.contactosAnuncios?.[1]} detalle={`Google ${num(g.contactos)} · Meta ${num(m.contactos)}`} ayuda="Google: contactos en la web de visitas que llegaron por un anuncio (GA4). Meta: conversaciones de WhatsApp/Messenger, formularios, llamadas y contactos en la web." />
        <Indicador icono={Target} titulo="Costo por contacto" valor={k.costoContacto?.[0]} anterior={k.costoContacto?.[1]} formato={$} invertido ayuda="Inversión total dividida entre contactos. Más bajo es mejor." />
        <Indicador icono={MousePointerClick} titulo="Clics en anuncios" valor={(g.clics ?? 0) + (m.clics ?? 0)} anterior={(g.prev?.clics ?? 0) + (m.prev?.clics ?? 0)} detalle={`Google ${num(g.clics)} · Meta ${num(m.clics)}`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Bloque titulo="Google Ads" icono={Search} ayuda="Llega por la vinculación de Google Ads con GA4. Los contactos son los de la web (WhatsApp, llamadas y formularios) de visitas que vinieron de un anuncio.">
          {g.conDatos ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Dato label="Inversión" valor={$(g.gasto)} />
              <Dato label="Clics" valor={num(g.clics)} antes={{ a: g.clics, b: g.prev?.clics }} />
              <Dato label="CTR" valor={pct(g.ctr)} />
              <Dato label="Costo por clic" valor={$(g.cpc)} />
              <Dato label="Impresiones" valor={num(g.impresiones)} antes={{ a: g.impresiones, b: g.prev?.impresiones }} />
              <Dato label="Visitas a la web" valor={num(g.sesiones)} antes={{ a: g.sesiones, b: g.prev?.sesiones }} />
              <Dato label="Contactos" valor={num(g.contactos)} antes={{ a: g.contactos, b: g.prev?.contactos }} />
              <Dato label="Costo por contacto" valor={$(g.costoContacto)} />
            </div>
          ) : (
            <SinConexion titulo="Aún no llegan datos de Google Ads" pasos={[
              "En GA4: Administrar → Vinculación de productos → Vínculos de Google Ads → Vincular.",
              "Elige la cuenta de Google Ads de la empresa y activa «Etiquetado automático».",
              "Espera 24 a 48 horas y pulsa «Sincronizar».",
            ]} />
          )}
        </Bloque>
        <Bloque titulo="Meta Ads (Facebook e Instagram)" icono={Megaphone} ayuda="Datos de la cuenta publicitaria de Meta. Las conversaciones son chats de WhatsApp o Messenger iniciados desde un anuncio.">
          {m.conDatos ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Dato label="Inversión" valor={$(m.gasto)} />
              <Dato label="Impresiones" valor={num(m.impresiones)} antes={{ a: m.impresiones, b: m.prev?.impresiones }} />
              <Dato label="Clics al enlace" valor={num(m.clics)} antes={{ a: m.clics, b: m.prev?.clics }} />
              <Dato label="CTR" valor={pct(m.ctr)} />
              <Dato label="Conversaciones" valor={num(m.mensajes)} antes={{ a: m.mensajes, b: m.prev?.mensajes }} />
              <Dato label="Formularios y llamadas" valor={num((m.leads ?? 0) + (m.llamadas ?? 0))} />
              <Dato label="Visitas a la web" valor={num(m.web?.sesiones)} />
              <Dato label="Costo por contacto" valor={$(m.costoContacto)} />
            </div>
          ) : (
            <SinConexion titulo="Meta Ads no está conectado" pasos={[
              "Sigue el paso «Meta Ads» de la guía de accesos para crear el usuario del sistema.",
              "Agrega META_ACCESS_TOKEN y META_AD_ACCOUNT_ID al .env del backend y reinícialo.",
              "En «Conexiones», pulsa «Probar» en Meta Ads y luego «Sincronizar».",
            ]} />
          )}
        </Bloque>
      </div>

      {(g.conDatos || m.conDatos) && (
        <Bloque titulo="Inversión por día" icono={Wallet} ayuda="Con periodos largos se agrupa por semana o por mes.">
          <Grafico serie={inf.gsc.serie} dias={dias} metricas={metricas} />
        </Bloque>
      )}

      {g.conDatos && (
        <Bloque titulo="Campañas de Google Ads" icono={Search} ayuda="Ordena por costo por contacto para ver qué campaña rinde mejor.">
          <Tabla filas={g.campanas as any[]} buscar={(c) => c.campana} cols={[
            { t: "Campaña", v: (c) => c.campana, orden: (c) => c.campana, ancho: true },
            { t: "Inversión", v: (c) => $(c.gasto), orden: (c) => c.gasto, der: true },
            { t: "Clics", v: (c) => num(c.clics), orden: (c) => c.clics, der: true },
            { t: "CTR", v: (c) => pct(c.ctr), orden: (c) => c.ctr, der: true },
            { t: "Visitas", v: (c) => num(c.sesiones), orden: (c) => c.sesiones ?? 0, der: true },
            { t: "Contactos", v: (c) => num(c.contactos), orden: (c) => c.contactos, der: true },
            { t: "Costo/contacto", v: (c) => $(c.costoContacto), orden: (c) => c.costoContacto ?? 1e9, der: true },
          ]} />
        </Bloque>
      )}
      {g.conDatos && (
        <Bloque titulo="Lo que buscaron antes de hacer clic en el anuncio" icono={Search} ayuda="Búsquedas reales de Google que activaron tus anuncios. Útil para agregar palabras negativas o crear páginas nuevas.">
          <Tabla filas={g.busquedas as any[]} buscar={(b) => b.busqueda} vacio="Google aún no reporta búsquedas para este periodo." cols={[
            { t: "Búsqueda", v: (b) => b.busqueda, orden: (b) => b.busqueda, ancho: true },
            { t: "Visitas", v: (b) => num(b.sesiones), orden: (b) => b.sesiones, der: true },
            { t: "Contactos", v: (b) => num(b.contactos), orden: (b) => b.contactos, der: true },
          ]} />
        </Bloque>
      )}
      {m.conDatos && (
        <Bloque titulo="Campañas de Meta Ads" icono={Megaphone}>
          <Tabla filas={m.campanas as any[]} buscar={(c) => c.campana} cols={[
            { t: "Campaña", v: (c) => c.campana, orden: (c) => c.campana, ancho: true },
            { t: "Inversión", v: (c) => $(c.gasto), orden: (c) => c.gasto, der: true },
            { t: "Impresiones", v: (c) => num(c.impresiones), orden: (c) => c.impresiones, der: true },
            { t: "Clics", v: (c) => num(c.clics), orden: (c) => c.clics, der: true },
            { t: "Conversaciones", v: (c) => num(c.mensajes), orden: (c) => c.mensajes ?? 0, der: true },
            { t: "Costo/contacto", v: (c) => $(c.costoContacto), orden: (c) => c.costoContacto ?? 1e9, der: true },
          ]} />
        </Bloque>
      )}
      {!g.conDatos && !m.conDatos && <Vacio texto="Cuando conectes Google Ads o Meta Ads, aquí verás inversión, campañas y costo por contacto." />}
    </>
  );
}
