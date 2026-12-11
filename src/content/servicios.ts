/**
 * Fuente única de /servicios: cada servicio, su detalle y su precio. La página, el catálogo
 * del schema y la respuesta de "¿cuánto cuesta?" salen de aquí; cambiar un precio es
 * editar una línea.
 *
 * Los precios son NETOS (sin IVA), copia de la lista de precios del taller (11-12-2026);
 * la página suma el IVA. `null` = "Consultar", o el texto de `precioEtiqueta` si lo hay.
 */

export type CategoriaKey = "general" | "suspension" | "retractil" | "ruedas" | "otros";

/** Neto en pesos; `null` = sin monto fijo. */
export type Precio = number | null;

export interface Servicio {
  id: string;
  categoria: CategoriaKey;
  /** Nombre en la fila, en el catálogo del schema y en las respuestas. */
  nombre: string;
  /** Una línea, bajo el nombre. */
  resumen: string;
  /** Detalle de lo que incluye, punto por punto. */
  incluye: readonly string[];
  /** Letra chica bajo el detalle. */
  nota?: string;
  precio: Precio;
  /** Texto en lugar de "Consultar" cuando no hay monto fijo (ej. "Variable"). */
  precioEtiqueta?: string;
  /**
   * Solo los niveles de mantención general, que se muestran como tarjeta. `desde`: el precio
   * es el más bajo de sus variantes y se muestra como "Desde …"; no entra al catálogo del
   * schema, porque cada variante ya tiene su oferta.
   */
  tarjeta?: { nivel: string; titulo: string; destacada?: boolean; desde?: boolean };
}

export interface Categoria {
  key: CategoriaKey;
  /** "01" … "05", para el índice y el encabezado. */
  numero: string;
  titulo: string;
  /** Frase de marca del encabezado de la sección. */
  lema: string;
  /** Bajada del encabezado. */
  bajada: string;
}

export const CATEGORIAS: readonly Categoria[] = [
  {
    key: "general",
    numero: "01",
    titulo: "Mantención general",
    lema: "Tres niveles, según el uso.",
    bajada:
      "Precios con IVA incluido. Ningún nivel incluye repuestos: si hace falta uno, te avisamos el valor antes de instalarlo.",
  },
  {
    key: "suspension",
    numero: "02",
    titulo: "Suspensión",
    lema: "Horquilla y shock.",
    bajada: "Usamos el aceite y la grasa que indica el fabricante. No incluye repuestos.",
  },
  {
    key: "retractil",
    numero: "03",
    titulo: "Tubo retráctil",
    lema: "Tubo de asiento retráctil.",
    bajada: "Grasas y aceites según el fabricante. No incluye repuestos.",
  },
  {
    key: "ruedas",
    numero: "04",
    titulo: "Ruedas y tubeless",
    lema: "Ruedas y tubeless.",
    bajada: "Los valores por rueda lo dicen en su nombre.",
  },
  {
    key: "otros",
    numero: "05",
    titulo: "Otros servicios",
    lema: "Armado, frenos y viaje.",
    bajada: "Trabajos puntuales que puedes reservar solos o sumar a tu mantención.",
  },
];

const FULL_RIGIDA = 77500;
const FULL_TRIATLON = 106500;
const FULL_DOBLE = 106500;

export const SERVICIOS: readonly Servicio[] = [
  // 01 · Mantención general: tres tarjetas y las tres variantes de la Full.
  {
    id: "mantencion-basica",
    categoria: "general",
    nombre: "Mantención básica",
    resumen: "Ajuste y limpieza para una bici que funciona bien y quiere seguir así.",
    incluye: [
      "Limpieza general.",
      "Calibración de transmisión.",
      "Ajuste de frenos y revisión del estado de pastillas o patines.",
      "Ajuste general.",
    ],
    nota: "No incluye repuestos.",
    precio: 32500,
    tarjeta: { nivel: "Nivel 1", titulo: "Básico" },
  },
  {
    id: "mantencion-media",
    categoria: "general",
    nombre: "Mantención media",
    resumen: "Suma piolas, rodamientos y una calibración completa con torquímetro.",
    incluye: [
      "Limpieza general.",
      "Cambio de piolas de transmisión y frenos, si aplica.",
      "Cadena: revisión y lubricación.",
      "Frenos: revisión del estado de pastillas, disco y aire dentro del sistema.",
      "Limpieza, engrase y lubricación de rodamientos de dirección.",
      "Limpieza, engrase y lubricación de rodamientos de motor.",
      "Revisión y rectificación de la pata de cambio (hanger) después de pista.",
      "Calibración completa.",
      "Ajuste con torquímetro.",
      "Revisión de aire en neumáticos.",
    ],
    precio: 54900,
    tarjeta: { nivel: "Nivel 2", titulo: "Medio" },
  },
  {
    id: "mantencion-full",
    categoria: "general",
    nombre: "Mantención full",
    resumen: "Desarmamos la bicicleta completa y la volvemos a armar pieza por pieza.",
    incluye: [
      "Desarmada completa y limpieza general.",
      "Cambio de piolas y fundas.",
      "Centrado de ruedas y ajuste de rayos.",
      "Engrase de rodamientos de mazas, núcleo, motor y dirección.",
      "Desarme, limpieza y engrase de la pata de cambio.",
      "Calibración completa con torquímetro.",
      "El precio y el detalle exacto dependen de tu bicicleta: míralos abajo.",
    ],
    precio: Math.min(FULL_RIGIDA, FULL_TRIATLON, FULL_DOBLE),
    tarjeta: { nivel: "Nivel 3 · La más completa", titulo: "Full", destacada: true, desde: true },
  },
  {
    id: "full-rigida",
    categoria: "general",
    nombre: "Full · Rígida XC o ruta",
    resumen: "Para bicicletas rígidas de XC y de ruta.",
    incluye: [
      "Limpieza general.",
      "Desarmada completa.",
      "Cambio de piolas y fundas de transmisión y frenos, si aplica.",
      "Cadena: revisión y lubricación.",
      "Frenos: revisión del estado de pastillas, disco y aire dentro del sistema (no incluye sangrado).",
      "Limpieza, engrase y lubricación de rodamientos de motor y dirección.",
      "Centrado de ruedas y ajuste de rayos.",
      "Engrase de rodamientos de maza delantera y trasera.",
      "Desarme, limpieza y engrase de rodamientos de núcleo.",
      "Calibración completa.",
      "Ajuste con torquímetro.",
      "Revisión de aire en neumáticos.",
      "Desarme, limpieza y engrase de la pata de cambio.",
    ],
    nota: "No incluye repuestos.",
    precio: FULL_RIGIDA,
  },
  {
    id: "full-triatlon",
    categoria: "general",
    nombre: "Full · Triatlón",
    resumen: "Para bicicletas de triatlón.",
    incluye: [
      "Limpieza general.",
      "Desarmada completa.",
      "Cambio de piolas y fundas de transmisión y frenos, si aplica.",
      "Cadena: revisión y lubricación.",
      "Frenos: revisión del estado de pastillas, disco y aire dentro del sistema.",
      "Limpieza, engrase y lubricación de rodamientos de motor y dirección.",
      "Centrado de ruedas y ajuste de rayos.",
      "Engrase de rodamientos de maza delantera y trasera.",
      "Desarme, limpieza y engrase de rodamientos de núcleo.",
      "Calibración completa.",
      "Revisión general con torquímetro.",
      "Revisión de aire en neumáticos.",
      "Desarme, limpieza y engrase de la pata de cambio.",
    ],
    nota: "El centrado de rueda que requiera desmontar el neumático se cobra por separado.",
    precio: FULL_TRIATLON,
  },
  {
    id: "full-doble-suspension",
    categoria: "general",
    nombre: "Full · Doble suspensión",
    resumen: "Suma el desarme del basculante y sus rodamientos.",
    incluye: [
      "Limpieza general.",
      "Desarmada completa.",
      "Desarme del basculante, limpieza y engrase de rodamientos (links).",
      "Cambio de piolas y fundas de transmisión y del tubo de asiento retráctil, si aplica.",
      "Cadena: revisión y lubricación.",
      "Frenos: revisión del estado de pastillas, disco y aire dentro del sistema (no incluye sangrado).",
      "Limpieza, engrase y lubricación de rodamientos de motor y dirección.",
      "Centrado de ruedas y ajuste de rayos.",
      "Engrase de rodamientos de maza delantera y trasera.",
      "Desarme, limpieza y engrase de rodamientos de núcleo.",
      "Calibración completa.",
      "Ajuste con torquímetro.",
      "Revisión de aire en neumáticos.",
      "Desarme, limpieza y engrase de la pata de cambio.",
    ],
    nota: "No incluye carga de líquido tubeless.",
    precio: FULL_DOBLE,
  },

  // 02 · Suspensión
  {
    id: "horquilla-basico",
    categoria: "suspension",
    nombre: "Horquilla · Mantención básica",
    resumen: "Limpieza y aceite de lubricación.",
    incluye: [
      "Desarme y limpieza.",
      "Limpieza de guardapolvos y retenes.",
      "Cambio de aceite de lubricación exterior.",
    ],
    nota: "Aceite original recomendado por el fabricante. No incluye repuestos.",
    precio: 35000,
  },
  {
    id: "horquilla-full",
    categoria: "suspension",
    nombre: "Horquilla · Mantención full",
    resumen: "La básica, más cámara de aire y cartucho hidráulico.",
    incluye: [
      "Desarme y limpieza.",
      "Limpieza de guardapolvos y retenes.",
      "Cambio de aceite de lubricación exterior.",
      "Limpieza y engrase de la cámara de aire.",
      "Cambio de aceite del cartucho hidráulico.",
    ],
    nota: "Aceite original recomendado por el fabricante. No incluye repuestos.",
    precio: 60000,
  },
  {
    id: "shock-basica",
    categoria: "suspension",
    nombre: "Shock · Mantención básica",
    resumen: "Cámara de aire y guardapolvo.",
    incluye: [
      "Desarme, limpieza y lubricación de la cámara de aire.",
      "Limpieza de guardapolvo.",
    ],
    nota: "Grasa y lubricante según especificaciones del fabricante. No incluye repuestos.",
    precio: 45000,
  },
  {
    id: "shock-full",
    categoria: "suspension",
    nombre: "Shock · Mantención full",
    resumen: "La básica, más sistema hidráulico y nitrógeno.",
    incluye: [
      "Desarme, limpieza y lubricación de la cámara de aire.",
      "Limpieza de guardapolvo.",
      "Cambio de aceite del sistema hidráulico.",
      "Limpieza, engrase y ajuste del control de rebote, bloqueo e IFP.",
      "Carga con nitrógeno.",
    ],
    nota: "Aceites y grasas según especificaciones del fabricante. No incluye repuestos.",
    precio: 60000,
  },

  // 03 · Tubo retráctil
  {
    id: "retractil-hidraulico",
    categoria: "retractil",
    nombre: "Retráctil hidráulico",
    resumen: "Incluye RockShox. Cartucho, línea y sangrado.",
    incluye: [
      "Desarme completo, limpieza y engrase de guardapolvo.",
      "Cambio de aceite del cartucho y de la línea hidráulica.",
      "Sangrado de todo el sistema.",
      "Cambio de piola y funda, si aplica.",
    ],
    nota: "Aceites y grasas según especificaciones del fabricante. No incluye repuestos.",
    precio: 60000,
  },
  {
    id: "retractil-mecanico",
    categoria: "retractil",
    nombre: "Retráctil mecánico",
    resumen: "Limpieza, engrase y cable nuevo.",
    incluye: [
      "Desarme completo, limpieza y engrase.",
      "Limpieza y engrase de guardapolvo.",
      "Cambio de cable y funda del activador mecánico.",
    ],
    nota: "Aceites y grasas según especificaciones del fabricante. No incluye repuestos.",
    precio: 25000,
  },

  // 04 · Ruedas y tubeless
  {
    id: "relleno-tubeless",
    categoria: "ruedas",
    nombre: "Carga de líquido tubeless",
    resumen: "Valor por rueda.",
    incluye: ["Carga de líquido sellante en una rueda tubeless."],
    precio: 10000,
  },
  {
    id: "armado-tubeless",
    categoria: "ruedas",
    nombre: "Servicio tubeless",
    resumen: "Valor por rueda. Cinta, válvula y líquido.",
    incluye: [
      "Armado de la rueda tubeless.",
      "Incluye cinta, válvula y carga de líquido sellante.",
    ],
    precio: 35000,
  },
  {
    id: "centrado-ruedas",
    categoria: "ruedas",
    nombre: "Centrado de ruedas",
    resumen: "Alineación dentro de rango.",
    incluye: [
      "Desmontaje de ruedas.",
      "Verificación y ajuste de la alineación dentro de los rangos específicos.",
    ],
    precio: 20000,
  },
  {
    id: "armado-ruedas",
    categoria: "ruedas",
    nombre: "Armado de ruedas",
    resumen: "Aplican condiciones.",
    incluye: ["Armado de rueda completa."],
    nota: "Aplican condiciones: cuéntanos qué aro, maza y rayos tienes y te confirmamos.",
    precio: 35000,
  },
  {
    id: "reemplazo-rayo",
    categoria: "ruedas",
    nombre: "Reemplazo de rayo",
    resumen: "Valor variable.",
    incluye: ["Reemplazo del rayo dañado."],
    nota: "El valor cambia según la rueda (tubular o tubeless). Te lo confirmamos antes de empezar.",
    precio: null,
    precioEtiqueta: "Variable",
  },
  {
    id: "cambio-neumatico",
    categoria: "ruedas",
    nombre: "Cambio de neumático",
    resumen: "Solo mano de obra.",
    incluye: ["Reemplazo de neumático."],
    nota: "No incluye el neumático ni la carga de líquido tubeless.",
    precio: 6000,
  },
  {
    id: "rodamientos-mazas",
    categoria: "ruedas",
    nombre: "Cambio de rodamientos de mazas",
    resumen: "Maza y núcleo.",
    incluye: ["Cambio de rodamientos de maza y de núcleo."],
    nota: "No incluye repuestos.",
    precio: 15000,
  },

  // 05 · Otros servicios
  {
    id: "armado-bicicleta",
    categoria: "otros",
    nombre: "Armado de bicicleta",
    resumen: "De la caja a rodar.",
    incluye: [
      "Armado de la bicicleta y engrase de piezas.",
      "Ajuste con torquímetro.",
      "Calibración de transmisión y frenos.",
      "Corte de la espiga de la horquilla y del poste de asiento.",
    ],
    precio: 30000,
  },
  {
    id: "sangrado-frenos",
    categoria: "otros",
    nombre: "Sangrado de frenos",
    resumen: "Delantero y trasero.",
    incluye: [
      "Cambio de todo el líquido del sistema de freno.",
      "Eliminación del aire del sistema hidráulico.",
    ],
    precio: 20000,
  },
  {
    id: "rodamientos-cuadro",
    categoria: "otros",
    nombre: "Cambio de rodamientos de cuadro",
    resumen: "Cuadro y basculante.",
    incluye: ["Cambio de los rodamientos del cuadro y del basculante."],
    nota: "No incluye repuestos.",
    precio: 35000,
  },
  {
    id: "empacado",
    categoria: "otros",
    nombre: "Empacado de bicicleta",
    resumen: "Lista para viajar.",
    incluye: ["Desarmada y empacada para viaje.", "Incluye caja de cartón."],
    nota: "El arriendo de maleta rígida se cobra por separado.",
    precio: 30000,
  },
];
