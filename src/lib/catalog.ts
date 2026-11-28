import { BIKE_TYPES, type ServiceFamilyKey, type ServicePrice } from "../content/site.ts";
import { formatClp, grossOfNet } from "./format.ts";

const listFormat = new Intl.ListFormat("es", { type: "conjunction" });

/** Las siglas ("MTB") se dejan como están; el resto va en minúsculas dentro de la frase. */
const inSentence = (label: string) => (label === label.toUpperCase() ? label : label.toLowerCase());

const pricedTypes = (prices: ServicePrice["prices"]) =>
  BIKE_TYPES.filter((type) => typeof prices[type.key] === "number");

/** Los tipos con precio, como frase: "MTB, ruta y gravel". */
function pricedTypesLabel(prices: ServicePrice["prices"]): string {
  return listFormat.format(pricedTypes(prices).map((type) => inSentence(type.label)));
}

/**
 * A qué bicicletas aplica el precio de un servicio, para el `description` de su `Offer`.
 * Sin esto, una oferta con precio solo para MTB se leería como válida para todas, que es
 * más de lo que muestra la tabla. Vacío cuando el precio vale para todos los tipos, o
 * cuando el servicio no tiene ninguno.
 */
export function priceAppliesTo(prices: ServicePrice["prices"]): string {
  const count = pricedTypes(prices).length;
  if (count === 0 || count === BIKE_TYPES.length) return "";
  return `Precio para ${pricedTypesLabel(prices)}.`;
}

export interface PriceLine {
  name: string;
  /** Precio con IVA más bajo, para armar el "desde". */
  min: number;
  /** "$65.331", o "$11.900 a $17.850" cuando cambia por tipo de bicicleta. */
  price: string;
  /** "MTB, ruta y gravel", o "todos los tipos de bicicleta". */
  appliesTo: string;
  allTypes: boolean;
}

/**
 * Precio con IVA de cada servicio de una familia que tenga precio, para responder
 * "¿cuánto cuesta?" en texto. Sale del mismo catálogo que la tabla: nunca se desincroniza.
 */
export function familyPriceLines(
  services: readonly ServicePrice[],
  family: ServiceFamilyKey,
): PriceLine[] {
  return services
    .filter((service) => service.family === family)
    .flatMap((service) => {
      const gross = Object.values(service.prices)
        .filter((net): net is number => typeof net === "number")
        .map(grossOfNet);
      if (gross.length === 0) return [];
      const min = Math.min(...gross);
      const max = Math.max(...gross);
      const allTypes = pricedTypes(service.prices).length === BIKE_TYPES.length;
      return [
        {
          name: service.name,
          min,
          price: min === max ? formatClp(min) : `${formatClp(min)} a ${formatClp(max)}`,
          appliesTo: allTypes ? "todos los tipos de bicicleta" : pricedTypesLabel(service.prices),
          allTypes,
        },
      ];
    });
}
