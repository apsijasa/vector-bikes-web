import { BIKE_TYPES, type BikeTypeKey } from "../content/site.ts";
import { SERVICIOS, type CategoriaKey, type Servicio } from "../content/servicios.ts";
import { formatClp, grossOfNet } from "./format.ts";

export const CONSULTAR = "Consultar";

/** Tipo de bicicleta elegido al cargar la página (y el que se renderiza sin JavaScript). */
export const TIPO_INICIAL: BikeTypeKey = "mtb";

const listFormat = new Intl.ListFormat("es", { type: "conjunction" });

/** Las siglas ("MTB") se dejan como están; el resto va en minúsculas dentro de la frase. */
const inSentence = (label: string) => (label === label.toUpperCase() ? label : label.toLowerCase());

/** Precio neto de un servicio para un tipo de bicicleta; `null` = "Consultar". */
export function precioNeto(servicio: Servicio, tipo: BikeTypeKey): number | null {
  const { precio } = servicio;
  if (precio === null || typeof precio === "number") return precio;
  return precio[tipo];
}

/** Precio con IVA, o `null` cuando hay que consultar. */
export function precioBruto(servicio: Servicio, tipo: BikeTypeKey): number | null {
  const neto = precioNeto(servicio, tipo);
  return neto === null ? null : grossOfNet(neto);
}

/** "$65.331" o "Consultar". */
export function precioTexto(servicio: Servicio, tipo: BikeTypeKey): string {
  const bruto = precioBruto(servicio, tipo);
  return bruto === null ? CONSULTAR : formatClp(bruto);
}

/** El texto del precio para cada tipo, para que el selector lo cambie sin volver a calcular. */
export function preciosTexto(servicio: Servicio): Record<BikeTypeKey, string> {
  return Object.fromEntries(
    BIKE_TYPES.map((type) => [type.key, precioTexto(servicio, type.key)]),
  ) as Record<BikeTypeKey, string>;
}

/** Los netos con valor, por tipo: la forma que usa `priceAppliesTo`. */
export function netosPorTipo(servicio: Servicio): Partial<Record<BikeTypeKey, number>> {
  return Object.fromEntries(
    BIKE_TYPES.flatMap((type) => {
      const neto = precioNeto(servicio, type.key);
      return neto === null ? [] : [[type.key, neto]];
    }),
  );
}

export function tienePrecio(servicio: Servicio): boolean {
  return BIKE_TYPES.some((type) => precioNeto(servicio, type.key) !== null);
}

/** ¿Cambia el precio según la bicicleta? Si no, el selector no necesita tocarlo. */
export function cambiaPorTipo(servicio: Servicio): boolean {
  return new Set(BIKE_TYPES.map((type) => precioTexto(servicio, type.key))).size > 1;
}

export function serviciosDe(categoria: CategoriaKey): readonly Servicio[] {
  return SERVICIOS.filter((servicio) => servicio.categoria === categoria);
}

/** Precio con IVA más bajo y más alto entre los tipos con precio; `null` si no tiene ninguno. */
export function rangoBruto(servicio: Servicio): { min: number; max: number } | null {
  const brutos = BIKE_TYPES.flatMap((type) => {
    const bruto = precioBruto(servicio, type.key);
    return bruto === null ? [] : [bruto];
  });
  if (brutos.length === 0) return null;
  return { min: Math.min(...brutos), max: Math.max(...brutos) };
}

const pricedTypes = (prices: Partial<Record<BikeTypeKey, number>>) =>
  BIKE_TYPES.filter((type) => typeof prices[type.key] === "number");

/** Tipos como frase: "MTB, ruta y gravel". */
function tiposEnFrase(keys: readonly BikeTypeKey[]): string {
  return listFormat.format(
    BIKE_TYPES.filter((type) => keys.includes(type.key)).map((type) => inSentence(type.label)),
  );
}

/**
 * A qué bicicletas aplica el precio de un servicio, para el `description` de su `Offer`.
 * Sin esto, una oferta con precio solo para MTB se leería como válida para todas, que es
 * más de lo que muestra la página. Vacío cuando el precio vale para todos los tipos, o
 * cuando el servicio no tiene ninguno.
 */
export function priceAppliesTo(prices: Partial<Record<BikeTypeKey, number>>): string {
  const types = pricedTypes(prices);
  if (types.length === 0 || types.length === BIKE_TYPES.length) return "";
  return `Precio para ${tiposEnFrase(types.map((type) => type.key))}.`;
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
  const basica = servicio("mantencion-basica");
  const full = servicio("mantencion-full");
  const rangoBasica = rangoBruto(basica);
  const rangoFull = rangoBruto(full);
  if (!rangoBasica || !rangoFull) {
    return "El valor depende de tu bicicleta. Cuéntanos al reservar qué necesita y te confirmamos el precio.";
  }
  const comunes = BIKE_TYPES.filter(
    (type) => precioNeto(basica, type.key) !== null && precioNeto(full, type.key) !== null,
  ).map((type) => type.key);
  return (
    `La mantención básica parte en ${formatClp(rangoBasica.min)} y la full en ` +
    `${formatClp(rangoFull.min)} para ${tiposEnFrase(comunes)}, con IVA incluido. ` +
    "Para otros tipos de bicicleta, cuéntanos al reservar y te confirmamos el valor."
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
      q: "¿Qué significa “Consultar”?",
      a: "Que el valor depende de tu bicicleta. Escríbenos o cuéntanos al reservar qué necesita y te respondemos con el precio antes de empezar.",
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

export interface FilaPrecios {
  nombre: string;
  precios: Record<BikeTypeKey, string>;
}

/**
 * Los servicios con al menos un precio, con el texto de cada tipo: la tabla "todos los
 * tipos" de /servicios. Una variante con los mismos precios que otro servicio de la lista
 * (la Full rígida repite la Full) no se repite.
 */
export function preciosServicios(servicios: readonly Servicio[]): FilaPrecios[] {
  const vistos = new Set<string>();
  return servicios.filter(tienePrecio).flatMap((item) => {
    const precios = preciosTexto(item);
    const firma = JSON.stringify(precios);
    if (item.categoria === "general" && !item.tarjeta && vistos.has(firma)) return [];
    vistos.add(firma);
    return [{ nombre: item.nombre, precios }];
  });
}
