import { BIKE_TYPES, type ServicePrice } from "../content/site.ts";

const listFormat = new Intl.ListFormat("es", { type: "conjunction" });

/** Las siglas ("MTB") se dejan como están; el resto va en minúsculas dentro de la frase. */
const inSentence = (label: string) => (label === label.toUpperCase() ? label : label.toLowerCase());

/**
 * A qué bicicletas aplica el precio de un servicio, para el `description` de su `Offer`.
 * Sin esto, una oferta con precio solo para MTB se leería como válida para todas, que es
 * más de lo que muestra la tabla. Vacío cuando el precio vale para todos los tipos, o
 * cuando el servicio no tiene ninguno.
 */
export function priceAppliesTo(prices: ServicePrice["prices"]): string {
  const priced = BIKE_TYPES.filter((type) => typeof prices[type.key] === "number");
  if (priced.length === 0 || priced.length === BIKE_TYPES.length) return "";
  return `Precio para ${listFormat.format(priced.map((type) => inSentence(type.label)))}.`;
}
