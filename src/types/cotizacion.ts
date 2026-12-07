export type CotizacionItem = {
  codigo: string;
  descripcion: string;
  detalle: string;
  um: string;
  cantidad: number;
  precioUnit: number;
};

/** Canales de origen del cliente. Deben coincidir con CANALES del backend (analitica.origen.ts). */
export const CANALES_ORIGEN = [
  "Google Ads",
  "Meta Ads",
  "Buscadores (orgánico)",
  "Perfil de Negocio (Maps)",
  "Redes sociales (orgánico)",
  "Otros sitios e IA",
  "Directo",
  "Recomendación o cliente antiguo",
  "Otro",
] as const;

export type Cotizacion = {
  id: string;
  numero: string;
  fecha: string;
  cliente: string;
  tipoDestinatario?: "empresa" | "persona";
  ruc: string;
  tipoDocumento?: "ruc" | "dni";
  direccion: string;
  sede?: string;
  guia?: string;
  atencion: string;
  observacionesMes?: string;
  formaPago?: "contado" | "credito";
  diasCredito?: string;
  /** De dónde llegó el cliente (mismos canales que Analítica). */
  origen?: string;
  items: CotizacionItem[];
  createdAt?: string;
};
