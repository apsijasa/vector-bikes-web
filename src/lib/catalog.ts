import { CATEGORIAS, SERVICIOS, type CategoriaKey, type Servicio } from "../content/servicios.ts";
import { formatClp, grossOfNet } from "./format.ts";

export const CONSULTAR = "Consultar";

/** Precio con IVA, o `null` cuando no hay monto fijo. */
export function precioBruto(servicio: Servicio): number | null {
  const neto = servicio.precio;
  return neto === null ? null : grossOfNet(neto);
}

/** "$65.331", "Desde $92.225", "Variable" o "Consultar". */
export function precioTexto(servicio: Servicio): string {
  const bruto = precioBruto(servicio);
  if (bruto === null) return servicio.precioEtiqueta ?? CONSULTAR;
  return servicio.tarjeta?.desde ? `Desde ${formatClp(bruto)}` : formatClp(bruto);
}

/**
 * Servicios con oferta propia en el catálogo del schema: con monto fijo y sin la tarjeta
 * "desde", que solo resume a sus variantes.
 */
export function serviciosConOferta(): readonly Servicio[] {
  return SERVICIOS.filter((item) => item.precio !== null && !item.tarjeta?.desde);
}

export function serviciosDe(categoria: CategoriaKey): readonly Servicio[] {
  return SERVICIOS.filter((servicio) => servicio.categoria === categoria);
}

function servicio(id: string): Servicio {
  const found = SERVICIOS.find((item) => item.id === id);
  if (!found) throw new Error(`Servicio desconocido en src/content/servicios.ts: ${id}`);
  return found;
}

/**
 * Respuesta a "¿cuánto cuesta una mantención de bicicleta?", armada con los precios del
 * archivo de datos para que nunca quede un monto escrito a mano.
 */
export function respuestaCuantoCuesta(): string {
  const bruto = (id: string) => formatClp(precioBruto(servicio(id)) ?? 0);
  const fulls = serviciosDe("general")
    .filter((item) => !item.tarjeta)
    .map((item) => precioBruto(item) ?? 0);
  return (
    `La mantención básica cuesta ${bruto("mantencion-basica")}, la media ` +
    `${bruto("mantencion-media")} y la full va de ${formatClp(Math.min(...fulls))} a ` +
    `${formatClp(Math.max(...fulls))} según tu bicicleta, con IVA incluido.`
  );
}

export interface PreguntaFrecuente {
  q: string;
  a: string;
}

/** Las cuatro preguntas de /servicios; también alimentan su `FAQPage`. */
export function preguntasServicios(): readonly PreguntaFrecuente[] {
  return [
    { q: "¿Cuánto cuesta una mantención de bicicleta?", a: respuestaCuantoCuesta() },
    {
      q: "¿Por qué algunos precios dicen “Variable”?",
      a: "Porque dependen de tu rueda o de tu bicicleta. Escríbenos o cuéntanos al reservar qué necesita y te confirmamos el valor antes de empezar.",
    },
    {
      q: "¿Qué pasa si mi bici necesita algo más?",
      a: "Te llamamos antes de hacerlo. Te explicamos qué encontramos y tú decides.",
    },
    {
      q: "¿Los precios incluyen repuestos?",
      a: "No. Los precios son por el trabajo. Si hace falta un repuesto, te avisamos su valor antes de instalarlo.",
    },
  ];
}

export interface GrupoPrecios {
  titulo: string;
  filas: readonly { nombre: string; precio: string }[];
}

/**
 * El resumen de precios de /servicios, por categoría. La tarjeta "desde" no se repite:
 * sus variantes ya están en la lista.
 */
export function resumenPrecios(): readonly GrupoPrecios[] {
  return CATEGORIAS.map((categoria) => ({
    titulo: categoria.titulo,
    filas: serviciosDe(categoria.key)
      .filter((item) => !item.tarjeta?.desde)
      .map((item) => ({ nombre: item.nombre, precio: precioTexto(item) })),
  }));
}
