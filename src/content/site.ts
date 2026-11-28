type BookingShop = {
  slug: string;
  name: string;
  addressShort: string;
  email?: string;
  pickupEnabled: boolean;
  pickupComunas: string[];
  pickupFeeClp: number;
  horizonDays: number;
  blockMinutes: number;
  codePrefix: string;
  privacyHref: string;
};

const identity = {
  name: "Vector Bikes",
  url: "https://vectorbikes.cl",
  logoPath: "/brand/vector-bikes-logo.png",
  /** `og:image:alt`. Cuando exista la imagen de 1200×630, describirla a ella. */
  logoAlt: "Logo de Vector Bikes, taller de bicicletas en Vitacura",
  certifications: [] as const as readonly string[],
  streetAddress: "Avenida Kennedy 7666",
  addressShort: "Av. Kennedy 7666, Vitacura",
  locality: "Vitacura",
  region: "Región Metropolitana",
  country: "CL",
  email: "info@vectorbikes.cl",
  phone: "+56985095780",
  phoneDisplay: "+56 9 8509 5780",
  // Con `www`: sin él, Instagram responde 301 y el `sameAs` del schema apuntaría a un redirect.
  instagramUrl: "https://www.instagram.com/vector.bikes",
  instagramHandle: "@vector.bikes",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Avenida+Kennedy+7666+Vitacura",
} as const;

// Misma forma que la isla, sin depender del código de la plataforma.
const islandShop: BookingShop = {
  slug: "vector-bikes",
  name: identity.name,
  addressShort: identity.addressShort,
  pickupEnabled: true,
  pickupComunas: ["Vitacura", "Las Condes"],
  pickupFeeClp: 15000,
  horizonDays: 14,
  blockMinutes: 30,
  codePrefix: "VB",
  privacyHref: "/privacidad",
  email: identity.email,
};

export type BikeTypeKey = "mtb" | "ruta" | "gravel" | "urbana" | "ebike";

export type ServiceFamilyKey = "general" | "suspension" | "ruedas";

export type ServiceFamily = {
  key: ServiceFamilyKey;
  /** Título del H2 que agrupa la familia en /servicios. */
  title: string;
};

/** Orden en que se muestran las familias en /servicios. */
export const SERVICE_FAMILIES: readonly ServiceFamily[] = [
  { key: "general", title: "Mantención general" },
  { key: "suspension", title: "Suspensión: horquilla y shock" },
  { key: "ruedas", title: "Ruedas y tubeless" },
];

export type ServicePrice = {
  name: string;
  family: ServiceFamilyKey;
  /** Precio neto (sin IVA) del catálogo, en pesos, por tipo de bicicleta; la página suma el IVA. Sin valor: "Consultar". */
  prices: Partial<Record<BikeTypeKey, number>>;
};

export const BIKE_TYPES: readonly { key: BikeTypeKey; label: string }[] = [
  { key: "mtb", label: "MTB" },
  { key: "ruta", label: "Ruta" },
  { key: "gravel", label: "Gravel" },
  { key: "urbana", label: "Urbana" },
  { key: "ebike", label: "E-bike" },
];

// Copia del catálogo de /taller/catalogo (22-11-2026), con nombres para el cliente (24-11-2026).
// Si cambia un precio allá, se cambia aquí.
export const SERVICE_PRICES: readonly ServicePrice[] = [
  { name: "Mantención básica de shock", family: "suspension", prices: {} },
  { name: "Mantención full de shock", family: "suspension", prices: {} },
  { name: "Mantención full de horquilla", family: "suspension", prices: {} },
  {
    name: "Relleno de líquido tubeless",
    family: "ruedas",
    prices: { mtb: 15000, ruta: 10000, gravel: 10000, urbana: 10000, ebike: 15000 },
  },
  { name: "Servicio básico de horquilla", family: "suspension", prices: { mtb: 35000 } },
  {
    name: "Servicio de mantención básico",
    family: "general",
    prices: { mtb: 54900, ruta: 54900, gravel: 54900, urbana: 54900 },
  },
  {
    name: "Servicio de mantención full",
    family: "general",
    prices: { mtb: 77500, ruta: 77500, gravel: 77500 },
  },
];

export type ShopBranch = {
  name: string;
  streetAddress: string;
  comuna: string;
  phone: string;
  phoneDisplay: string;
  mapsUrl: string;
  /** Coordenadas del local, para el `geo` del schema. Verificadas el 28-11-2026. */
  latitude: number;
  longitude: number;
  /**
   * Mes de apertura de un local que aún no abre ("enero de 2027"). Mientras exista, la página lo
   * anuncia y el schema no lo publica como tienda abierta. Se borra el día que abre.
   */
  opensIn?: string;
  /**
   * Ficha de Google Business Profile en formato `?cid=`, que es estable; los enlaces
   * `maps.app.goo.gl` son acortadores y pueden cambiar. Sin ficha: `undefined`, y el
   * schema cae al enlace genérico de Maps.
   */
  gbpUrl?: string;
};

// La reserva en línea es una sola (Llave 15 es de una sucursal): Santiago se indica al reservar.
export const BRANCHES: readonly ShopBranch[] = [
  {
    name: "Vitacura",
    streetAddress: identity.streetAddress,
    comuna: identity.locality,
    phone: identity.phone,
    phoneDisplay: identity.phoneDisplay,
    mapsUrl: identity.mapsUrl,
    // Coordenadas de la propia ficha de Google, no geocodificadas: 19 m de diferencia.
    latitude: -33.3919761,
    longitude: -70.5556389,
    gbpUrl: "https://www.google.com/maps?cid=3994233868302599088",
  },
  {
    name: "Santiago",
    streetAddress: "Chiloé 1927",
    comuna: "Santiago",
    phone: "+56976234264",
    phoneDisplay: "+56 9 7623 4264",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Chilo%C3%A9+1927+Santiago",
    latitude: -33.471077,
    longitude: -70.645363,
    opensIn: "enero de 2027",
  },
];

export const VECTOR_BIKES_SITE = {
  ...identity,
  heroLabel: "Taller de bicicletas · Vitacura",
  addressCity: "Vitacura, Santiago",
  pickupComunas: islandShop.pickupComunas,
  islandShop,
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "15:00",
      closes: "20:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Saturday"],
      opens: "10:00",
      closes: "14:00",
    },
  ],
  receptionHours: {
    weekdays: { from: 15 * 60, to: 20 * 60, range: "15:00 – 20:00" },
    saturday: { from: 10 * 60, to: 14 * 60, range: "10:00 – 14:00" },
  },
  bookingDescription:
    "Recibimos bicicletas de lunes a viernes de 15:00 a 20:00 y los sábados de 10:00 a 14:00. El retiro a domicilio parte a las 09:00 de lunes a viernes. Puedes reservar desde dos horas antes y hasta 30 días adelante.",
  blockDescription:
    "Bloques de 30 minutos. Nos cuentas qué le pasa a tu bici o qué quieres hacerle.",
  pickupDuration: "Ocupa 1 hora de agenda (2 bloques)",
  faq: [
    {
      q: "¿Qué pasa si encuentran un problema extra?",
      a: "Te llamamos antes de hacer cualquier trabajo que no estaba en tu descripción. Te explicamos qué encontramos y cuál es la solución; algunas no tienen costo extra y otras sí. Tú decides.",
    },
    {
      q: "¿Cómo pago?",
      a: "En efectivo, por transferencia o con tarjeta, al momento de recibir tu bicicleta. En los retiros a domicilio llevamos POS.",
    },
    {
      q: "¿Puedo cambiar o cancelar mi hora?",
      a: "Sí. En el correo de confirmación viene un enlace para cancelar. Si quieres otro horario, cancela y reserva de nuevo.",
    },
    {
      q: "¿Hasta dónde llega el retiro a domicilio?",
      a: "Vitacura y Las Condes. Los $15.000 incluyen ir a buscar y devolver tu bicicleta.",
    },
    {
      q: "¿Atienden domingos y feriados?",
      a: "No. El sitio bloquea automáticamente los feriados, como el 18 y 19 de septiembre.",
    },
  ],
  home: {
    title: "Taller de bicicletas en Vitacura | Mecánica Vector Bikes",
    description:
      "Taller de bicicletas en Vitacura: mantención y reparación de precisión en Av. Kennedy 7666. Reserva en línea y la dejas, o te la vamos a buscar.",
  },
  services: {
    // Keyword comercial al inicio; "taller de bicicletas Vitacura" le pertenece a la portada.
    title: "Precios de mantención de bicicletas | Vector Bikes, Vitacura",
    // Sin precios en cifras: quedarían escritos a mano y se desincronizarían de SERVICE_PRICES.
    description:
      "Precios de mantención de bicicletas MTB, ruta, gravel, urbana y e-bike, con IVA incluido. Taller en Av. Kennedy 7666, Vitacura. Reserva tu hora en línea.",
  },
  branches: {
    // Navegacional (dirección y horario): no compite con la portada por "taller de bicicletas".
    title: "Sucursales y horarios | Vector Bikes en Vitacura y Santiago",
    // Cuando abra Santiago, sacar "desde enero de 2027" junto con el `opensIn`.
    description:
      "Dirección, horario y teléfono de Vector Bikes: Av. Kennedy 7666, Vitacura, y desde enero de 2027 Chiloé 1927, Santiago. Reserva tu hora en línea.",
  },
  privacy: {
    title: "Aviso de privacidad | Vector Bikes",
    description:
      "Cómo Vector Bikes usa los datos de tu reserva: qué guardamos, para qué, con quién se comparte, cuánto tiempo y cómo ejercer tus derechos.",
  },
  privacyNotice:
    "Usamos tus datos solo para gestionar tu reserva y contactarte sobre tu bicicleta. Escríbenos a info@vectorbikes.cl para revisarlos o eliminarlos.",
} as const;

/** Nombre de cada página para el `BreadcrumbList`; la portada es la raíz y no lleva entrada. */
export const BREADCRUMB_LABELS: Readonly<Record<string, string>> = {
  "/servicios": "Servicios y precios",
  "/sucursales": "Sucursales",
  "/privacidad": "Aviso de privacidad",
};

export const BOOKING_URL = "https://llave15.cl/vector-bikes/reservar";

/**
 * ID de medición de GA4. No es un secreto: viaja en el HTML de toda página con GA4.
 * Va como valor por omisión para que producción mida sin depender de una variable en
 * Replit; `PUBLIC_GA4_ID` lo sobrescribe si hace falta apuntar a otra propiedad.
 */
export const GA4_MEASUREMENT_ID =
  (import.meta.env.PUBLIC_GA4_ID ?? "").trim() || "G-M18EB6D02Y";
