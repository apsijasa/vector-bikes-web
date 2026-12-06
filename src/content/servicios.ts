import type { BikeTypeKey } from "./site.ts";

/**
 * Fuente única de /servicios: cada servicio, su texto y su precio. La página, el catálogo
 * del schema y la respuesta de "¿cuánto cuesta?" salen de aquí; cambiar un precio es
 * editar una línea.
 *
 * Los precios son NETOS (sin IVA), igual que el catálogo de /taller/catalogo, del que son
 * copia (22-11-2026); la página suma el IVA. `null` = "Consultar". Solo cuatro servicios
 * tienen precio publicado; los valores referenciales del documento del taller NO se
 * publican hasta que se confirmen.
 */

export type CategoriaKey = "general" | "suspension" | "retractil" | "ruedas" | "otros";

/** Neto en pesos; `null` = "Consultar". */
export type Precio = number | null;

export type PrecioPorTipo = Readonly<Record<BikeTypeKey, Precio>>;

export interface Servicio {
  id: string;
  categoria: CategoriaKey;
  /** Nombre en la fila, en el catálogo del schema y en las respuestas. */
  nombre: string;
  /** Una línea, bajo el nombre. */
  resumen: string;
  /** Lista al desplegar. */
  incluye?: readonly string[];
  /** Letra chica al desplegar. */
  nota?: string;
  /** Único, o por tipo de bicicleta. */
  precio: Precio | PrecioPorTipo;
  /** Solo los niveles de mantención general, que se muestran como tarjeta. */
  tarjeta?: { nivel: string; titulo: string; destacada?: boolean };
}

export interface Categoria {
  key: CategoriaKey;
  /** "01" … "05", para el índice y el encabezado. */
  numero: string;
  titulo: string;
  /** Frase de marca del encabezado de la sección. */
  lema: string;
  /** Bajada del encabezado; en "general" la arma la página con el tipo elegido. */
  bajada: string;
}

export const CATEGORIAS: readonly Categoria[] = [
  {
    key: "general",
    numero: "01",
    titulo: "Mantención general",
    lema: "Tres niveles, según el uso.",
    bajada:
      "Ningún nivel incluye repuestos: si hace falta uno, te avisamos el valor antes de instalarlo.",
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

// Precios netos publicados hoy (copia del catálogo de /taller/catalogo).
const MANTENCION_BASICA: PrecioPorTipo = {
  mtb: 54900,
  ruta: 54900,
  gravel: 54900,
  urbana: 54900,
  ebike: null,
};
const MANTENCION_FULL: PrecioPorTipo = {
  mtb: 77500,
  ruta: 77500,
  gravel: 77500,
  urbana: null,
  ebike: null,
};
const HORQUILLA_BASICO: PrecioPorTipo = {
  mtb: 35000,
  ruta: null,
  gravel: null,
  urbana: null,
  ebike: null,
};
const RELLENO_TUBELESS: PrecioPorTipo = {
  mtb: 15000,
  ruta: 10000,
  gravel: 10000,
  urbana: 10000,
  ebike: 15000,
};

const FULL_INCLUYE = [
  "Limpieza general y desarmada completa.",
  "Cambio de piolas y fundas de transmisión y frenos, si aplica.",
  "Cadena: revisión y lubricación.",
  "Frenos: pastillas, disco y aire en el sistema.",
  "Limpieza y engrase de rodamientos de motor y dirección.",
  "Centrado de ruedas y ajuste de rayos.",
  "Engrase de rodamientos de maza delantera y trasera.",
  "Desarme, limpieza y engrase de núcleo y pata de cambio.",
  "Calibración completa y ajuste con torquímetro.",
  "Revisión de aire en neumáticos.",
] as const;

export const SERVICIOS: readonly Servicio[] = [
  // 01 · Mantención general: tres tarjetas y tres variantes de la Full.
  {
    id: "mantencion-basica",
    categoria: "general",
    nombre: "Mantención básica",
    resumen: "Ajuste y limpieza para una bici que funciona bien y quiere seguir así.",
    incluye: [
      "Limpieza general.",
      "Calibración de transmisión.",
      "Ajuste de frenos y revisión de pastillas o patines.",
      "Ajuste general.",
    ],
    precio: MANTENCION_BASICA,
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
      "Frenos: pastillas, disco y aire en el sistema.",
      "Limpieza y engrase de rodamientos de dirección y de motor.",
      "Revisión y rectificación de la pata de cambio.",
      "Calibración completa y ajuste con torquímetro.",
      "Revisión de aire en neumáticos.",
    ],
    precio: null,
    tarjeta: { nivel: "Nivel 2", titulo: "Medio" },
  },
  {
    id: "mantencion-full",
    categoria: "general",
    nombre: "Mantención full",
    resumen: "Desarmamos la bicicleta completa y la volvemos a armar pieza por pieza.",
    incluye: FULL_INCLUYE,
    precio: MANTENCION_FULL,
    tarjeta: { nivel: "Nivel 3 · La más completa", titulo: "Full", destacada: true },
  },
  {
    id: "full-rigida",
    categoria: "general",
    nombre: "Full · Rígida XC o ruta",
    resumen: "La lista completa de arriba.",
    nota: "No incluye sangrado de frenos ni repuestos.",
    precio: MANTENCION_FULL,
  },
  {
    id: "full-triatlon",
    categoria: "general",
    nombre: "Full · Triatlón",
    resumen: "La lista completa, con revisión general de torques.",
    nota: "El centrado de rueda que requiera desmontar el neumático se cobra por separado.",
    precio: null,
  },
  {
    id: "full-doble-suspension",
    categoria: "general",
    nombre: "Full · Doble suspensión",
    resumen: "Suma el desarme del basculante y sus rodamientos.",
    incluye: [
      "Desarme del basculante, limpieza y engrase de rodamientos (links).",
      "Cambio de piola y funda del tubo de asiento retráctil, si aplica.",
    ],
    nota: "No incluye sangrado de frenos ni carga de líquido tubeless.",
    precio: null,
  },

  // 02 · Suspensión
  {
    id: "horquilla-basico",
    categoria: "suspension",
    nombre: "Horquilla · Servicio básico",
    resumen: "Limpieza y aceite de lubricación.",
    incluye: [
      "Desarme y limpieza.",
      "Limpieza de guardapolvos y retenes.",
      "Cambio de aceite de lubricación exterior.",
    ],
    precio: HORQUILLA_BASICO,
  },
  {
    id: "horquilla-full",
    categoria: "suspension",
    nombre: "Horquilla · Mantención full",
    resumen: "El básico, más cámara de aire y cartucho.",
    incluye: [
      "Todo lo del servicio básico.",
      "Limpieza y engrase de cámara de aire.",
      "Cambio de aceite del cartucho hidráulico.",
    ],
    precio: null,
  },
  {
    id: "shock-basica",
    categoria: "suspension",
    nombre: "Shock · Mantención básica",
    resumen: "Cámara de aire y guardapolvo.",
    incluye: ["Desarme, limpieza y lubricación de cámara de aire.", "Limpieza de guardapolvo."],
    precio: null,
  },
  {
    id: "shock-full",
    categoria: "suspension",
    nombre: "Shock · Mantención full",
    resumen: "La básica, más sistema hidráulico y nitrógeno.",
    incluye: [
      "Todo lo de la mantención básica.",
      "Cambio de aceite del sistema hidráulico.",
      "Limpieza, engrase y ajuste del control de rebote, bloqueo e IFP.",
      "Carga con nitrógeno.",
    ],
    precio: null,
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
    precio: null,
  },
  {
    id: "retractil-mecanico",
    categoria: "retractil",
    nombre: "Retráctil mecánico",
    resumen: "Limpieza, engrase y cable nuevo.",
    incluye: [
      "Desarme completo, limpieza y engrase.",
      "Limpieza y engrase de guardapolvo.",
      "Cambio de cable y funda del activador.",
    ],
    precio: null,
  },

  // 04 · Ruedas y tubeless
  {
    id: "relleno-tubeless",
    categoria: "ruedas",
    nombre: "Relleno de líquido tubeless",
    resumen: "Por rueda.",
    nota: "Carga de líquido sellante en una rueda tubeless.",
    precio: RELLENO_TUBELESS,
  },
  {
    id: "armado-tubeless",
    categoria: "ruedas",
    nombre: "Armado tubeless",
    resumen: "Por rueda. Cinta, válvula y líquido.",
    nota: "Armado de la rueda tubeless; incluye cinta, válvula y carga de líquido.",
    precio: null,
  },
  {
    id: "centrado-ruedas",
    categoria: "ruedas",
    nombre: "Centrado de ruedas",
    resumen: "Alineación dentro de rango.",
    nota: "Desmontaje de ruedas y verificación de alineación dentro de los rangos específicos.",
    precio: null,
  },
  {
    id: "armado-ruedas",
    categoria: "ruedas",
    nombre: "Armado de ruedas",
    resumen: "Aplican condiciones.",
    nota: "Cuéntanos qué aro, maza y rayos tienes y te confirmamos el valor.",
    precio: null,
  },
  {
    id: "reemplazo-rayo",
    categoria: "ruedas",
    nombre: "Reemplazo de rayo",
    resumen: "Valor variable.",
    nota: "El valor cambia si la rueda es tubeless.",
    precio: null,
  },
  {
    id: "cambio-neumatico",
    categoria: "ruedas",
    nombre: "Cambio de neumático",
    resumen: "Solo mano de obra.",
    nota: "No incluye el neumático ni la carga de líquido tubeless.",
    precio: null,
  },
  {
    id: "rodamientos-mazas",
    categoria: "ruedas",
    nombre: "Cambio de rodamientos de mazas",
    resumen: "Maza y núcleo.",
    nota: "No incluye repuestos.",
    precio: null,
  },

  // 05 · Otros servicios
  {
    id: "armado-bicicleta",
    categoria: "otros",
    nombre: "Armado de bicicleta",
    resumen: "De la caja a rodar.",
    nota: "Armado, engrase de piezas, ajuste con torquímetro y calibración de transmisión y frenos. Incluye cortar la espiga de la horquilla y el poste de asiento.",
    precio: null,
  },
  {
    id: "sangrado-frenos",
    categoria: "otros",
    nombre: "Sangrado de frenos",
    resumen: "Delantero y trasero.",
    nota: "Cambio de todo el líquido y eliminación del aire del sistema hidráulico.",
    precio: null,
  },
  {
    id: "rodamientos-cuadro",
    categoria: "otros",
    nombre: "Cambio de rodamientos de cuadro",
    resumen: "Cuadro y basculante.",
    nota: "No incluye repuestos.",
    precio: null,
  },
  {
    id: "empacado",
    categoria: "otros",
    nombre: "Empacado de bicicleta",
    resumen: "Lista para viajar.",
    nota: "Desarmada y empacada, con caja de cartón incluida. El arriendo de maleta rígida se cobra por separado.",
    precio: null,
  },
];
