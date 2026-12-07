#!/usr/bin/env node
/**
 * Optimizes all 44 Casa del Pantano professional photos from ../media/photos/
 * into web/public/images/photos/ (max 2000px longest edge, EXIF auto-rotated,
 * progressive mozjpeg quality 82) and generates typed metadata in web/src/data/photos.ts.
 *
 * Source files in ../media/photos/ are strictly read-only and never modified.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_DIR = path.resolve(__dirname, "..");
const SOURCE_ROOT = path.resolve(WEB_DIR, "..", "media", "photos");
const OUTPUT_DIR = path.resolve(WEB_DIR, "public", "images", "photos");
const GENERATED_TS = path.resolve(WEB_DIR, "src", "data", "photos.ts");

const MAX_EDGE = 2000;
const JPEG_QUALITY = 82;

/**
 * Curated catalog of all 44 professional photographs (ordered for gallery storytelling:
 * hero shots first, then featured highlights, then room-by-room visual tour).
 */
const PHOTO_MANIFEST = [
  // --- 4 HERO SHOTS (heroOrder 1..4) ---
  {
    photoNumber: 31,
    folder: "fachada-y-vistas-zona",
    slug: "photo-31-rear-facade-pines",
    category: "exterior",
    featured: true,
    heroOrder: 1,
    caption: {
      en: "Stepped three-volume rear facade nestled beneath mature Mediterranean pines and terraced gardens",
      es: "Fachada trasera escalonada en tres volúmenes rodeada de pinos maduros y jardines en terraza",
    },
    alt: {
      en: "Casa del Pantano stepped brick and terracotta rear facade framed by pine trees and sunlit garden terraces",
      es: "Fachada trasera de Casa del Pantano entre pinares, terrazas soleadas y jardín escalonado",
    },
  },
  {
    photoNumber: 20,
    folder: "basement-y-jardin",
    slug: "photo-20-pool-sun-deck",
    category: "pool-garden",
    featured: true,
    heroOrder: 2,
    caption: {
      en: "Elevated white saltwater pool with shallow sun shelf, concrete sun deck and complete pine-canopy privacy",
      es: "Piscina blanca de agua salada sobreelevada entre copas de pinos, con zona somera y solárium privado",
    },
    alt: {
      en: "Elevated rectangular white saltwater swimming pool with shallow lounge area, concrete deck and pine trees",
      es: "Piscina rectangular blanca de agua salada con zona poco profunda, solárium y pinar alrededor",
    },
  },
  {
    photoNumber: 11,
    folder: "planta-baja",
    slug: "photo-11-living-dining-wood-stove",
    category: "living",
    featured: true,
    heroOrder: 3,
    caption: {
      en: "Open-plan living and dining space with lofty pitched wood ceiling, black wood-burning stove and kitchen",
      es: "Salón-comedor diáfano de techos altos de madera a dos aguas, estufa de leña negra y cocina abierta",
    },
    alt: {
      en: "Wide open-plan living and dining room with pitched timber ceiling, freestanding black wood stove and kitchen",
      es: "Amplio salón-comedor abierto con techo inclinado de madera, estufa de leña negra y cocina",
    },
  },
  {
    photoNumber: 21,
    folder: "fachada-y-vistas-zona",
    slug: "photo-21-embalse-san-juan-panorama",
    category: "exterior",
    featured: true,
    heroOrder: 4,
    caption: {
      en: "Panoramic views over the Embalse de San Juan reservoir — beaches just a 7-minute walk from the house",
      es: "Panorámica del Pantano de San Juan, con sus playas naturales a solo 7 minutos a pie desde la casa",
    },
    alt: {
      en: "Panoramic landscape of the Embalse de San Juan reservoir and pine-covered hills in Madrid",
      es: "Vista panorámica del Embalse de San Juan y las colinas de pinares de San Martín de Valdeiglesias",
    },
  },

  // --- REMAINING 6 FEATURED CURATED PICKS ---
  {
    photoNumber: 41,
    folder: "basement-y-jardin",
    slug: "photo-41-pergola-sunken-lounge",
    category: "pool-garden",
    featured: true,
    caption: {
      en: "Shaded pergola dining table and sunken outdoor lounge pit framed by Mediterranean planters",
      es: "Comedor exterior bajo pérgola sombreada y salón hundido de obra rodeado de jardineras mediterráneas",
    },
    alt: {
      en: "Shaded wooden pergola with long outdoor dining table beside a sunken lounge pit and sun umbrella",
      es: "Pérgola sombreada con mesa de comedor exterior junto al salón hundido con sombrilla y jardín",
    },
  },
  {
    photoNumber: 30,
    folder: "planta-baja",
    slug: "photo-30-upper-deck-terrace",
    category: "exterior",
    featured: true,
    caption: {
      en: "Upper wooden-deck terrace with al-fresco dining table and parasol overlooking the pine canopy",
      es: "Terraza superior de madera con mesa exterior y sombrilla abierta a las copas de los pinos",
    },
    alt: {
      en: "Elevated timber deck terrace with outdoor dining table, white umbrella and pine forest backdrop",
      es: "Terraza elevada de tarima de madera con mesa de comedor, sombrilla y vistas al pinar",
    },
  },
  {
    photoNumber: 38,
    folder: "basement-y-jardin",
    slug: "photo-38-bedroom-4-pool-access",
    category: "bedrooms",
    featured: true,
    caption: {
      en: "Pool-level guest suite (Bedroom 4) with natural timber headboard and sliding glass doors to the garden patio",
      es: "Dormitorio doble a nivel de piscina (Dormitorio 4) con cabecero de madera y ventanal directo al patio",
    },
    alt: {
      en: "Bright renovated double bedroom with warm wood headboard and glass sliding doors opening to pool patio",
      es: "Luminoso dormitorio doble reformado con cabecero de madera y puertas correderas hacia el patio de la piscina",
    },
  },
  {
    photoNumber: 45,
    folder: "basement-y-jardin",
    slug: "photo-45-bedroom-5-kids-bunk-room",
    category: "bedrooms",
    featured: true,
    caption: {
      en: "Custom white bunk room (Bedroom 5) designed for children and groups, with jute rug and garden light",
      es: "Dormitorio infantil de literas a medida en blanco (Dormitorio 5), con alfombra de yute y luz de jardín",
    },
    alt: {
      en: "Spacious kids bedroom featuring custom white wooden bunk beds, natural jute rug and bright daylight",
      es: "Amplia habitación infantil con literas blancas de madera a medida, alfombra de yute y luz natural",
    },
  },
  {
    photoNumber: 25,
    folder: "primera-planta",
    slug: "photo-25-bedroom-1-master-king",
    category: "bedrooms",
    featured: true,
    caption: {
      en: "Primary upstairs suite (Bedroom 1) with king bed, pitched timber ceiling, jute rug and clerestory light",
      es: "Dormitorio principal (Dormitorio 1) con cama king, techo inclinado de madera y lucernarios luminosos",
    },
    alt: {
      en: "Master bedroom with king bed, high pitched wood ceiling, woven rug and clerestory windows",
      es: "Dormitorio principal con cama king, techo alto de madera, alfombra natural y ventanas altas",
    },
  },
  {
    photoNumber: 10,
    folder: "basement-y-jardin",
    slug: "photo-10-semisotano-bath-shower",
    category: "bathrooms",
    featured: true,
    caption: {
      en: "Newly renovated lower-level bathroom with walk-in rain shower and stone-style double vanity",
      es: "Baño recién reformado en planta semisótano con ducha de obra a ras de suelo y lavabo doble",
    },
    alt: {
      en: "Renovated minimalist bathroom with walk-in shower enclosure and built-in double basin vanity",
      es: "Baño reformado de diseño con ducha amplia a ras de suelo y encimera de obra con doble lavabo",
    },
  },

  // --- POOL, PERGOLA & GARDEN ---
  {
    photoNumber: 2,
    folder: "basement-y-jardin",
    slug: "photo-02-pergola-dining-garden",
    category: "pool-garden",
    caption: {
      en: "Pergola outdoor dining table looking across the sunken lounge toward terraced Mediterranean planting",
      es: "Comedor bajo la pérgola con vistas al salón exterior hundido y los bancales ajardinados",
    },
    alt: {
      en: "Outdoor dining table under a shaded pergola overlooking a sunken garden lounge and greenery",
      es: "Mesa de comedor bajo pérgola sombreada mirando hacia el salón exterior y el jardín",
    },
  },
  {
    photoNumber: 16,
    folder: "basement-y-jardin",
    slug: "photo-16-pergola-bbq-room",
    category: "pool-garden",
    caption: {
      en: "Seamless indoor-outdoor flow from the pergola dining area straight into the sheltered BBQ room",
      es: "Transición directa desde la mesa de la pérgola al cuarto barbacoa acristalado",
    },
    alt: {
      en: "Pergola outdoor dining table opening directly through wide glass doors into the indoor BBQ room",
      es: "Comedor exterior bajo pérgola conectado directamente con el cuarto barbacoa interior",
    },
  },
  {
    photoNumber: 23,
    folder: "basement-y-jardin",
    slug: "photo-23-bbq-room-interior",
    category: "pool-garden",
    caption: {
      en: "Sheltered garden BBQ room with built-in masonry bench and wide sliding glass doors to the terrace",
      es: "Interior del cuarto barbacoa con banco de obra y grandes cristaleras correderas hacia el patio",
    },
    alt: {
      en: "Bright garden BBQ room with polished concrete floor, built-in bench and wide sliding glass doors",
      es: "Interior del cuarto barbacoa con banco de obra y puertas correderas de cristal al jardín",
    },
  },
  {
    photoNumber: 34,
    folder: "basement-y-jardin",
    slug: "photo-34-garden-lounge-pool-sky",
    category: "pool-garden",
    caption: {
      en: "White terraced planters, sunken lounge seating and elevated saltwater pool beneath clear Madrid skies",
      es: "Jardineras blancas escalonadas, salón hundido y piscina elevada de agua salada bajo el cielo de Madrid",
    },
    alt: {
      en: "Vertical garden view across terraced planters, sunken lounge pit and elevated pool under blue sky",
      es: "Vista vertical de las jardineras escalonadas, salón exterior y piscina elevada bajo cielo azul",
    },
  },
  {
    photoNumber: 37,
    folder: "basement-y-jardin",
    slug: "photo-37-garden-pergola-facade",
    category: "pool-garden",
    caption: {
      en: "Garden perspective looking back across the sunken lounge and shaded pergola to the brick facade",
      es: "Perspectiva desde el jardín hacia el salón hundido, la pérgola y la fachada de ladrillo",
    },
    alt: {
      en: "Vertical view from the garden looking over the sunken outdoor lounge and pergola toward the house",
      es: "Vista vertical desde el jardín hacia el salón hundido, la pérgola y la fachada de la casa",
    },
  },
  {
    photoNumber: 9,
    folder: "basement-y-jardin",
    slug: "photo-09-pergola-to-lounge-vertical",
    category: "pool-garden",
    caption: {
      en: "Long summer lunches under the timber pergola opening onto the sun-drenched lounge pit",
      es: "Sobremesas de verano bajo la pérgola de madera frente al salón exterior con sombrilla",
    },
    alt: {
      en: "Vertical view down the pergola outdoor dining table toward the sunken lounge and parasol",
      es: "Vista vertical a lo largo de la mesa bajo pérgola hacia el salón exterior y la sombrilla",
    },
  },
  {
    photoNumber: 24,
    folder: "basement-y-jardin",
    slug: "photo-24-poolside-acapulco-chairs",
    category: "pool-garden",
    caption: {
      en: "Sculptural black Acapulco-style chairs beside the sunlit saltwater pool deck",
      es: "Sillas Acapulco negras junto al solárium de la piscina de agua salada",
    },
    alt: {
      en: "Detail of black woven Acapulco lounge chairs resting on the concrete pool terrace",
      es: "Detalle de sillones Acapulco negros junto a la terraza de la piscina",
    },
  },
  {
    photoNumber: 27,
    folder: "basement-y-jardin",
    slug: "photo-27-terraced-planters-pool",
    category: "pool-garden",
    caption: {
      en: "Crisp white terraced planters stepping gently up toward the elevated pool deck",
      es: "Jardineras blancas en terraza que ascienden hacia el solárium de la piscina",
    },
    alt: {
      en: "White stucco terraced garden planters leading up to the elevated swimming pool terrace",
      es: "Jardineras blancas escalonadas que suben hacia la terraza elevada de la piscina",
    },
  },
  {
    photoNumber: 32,
    folder: "basement-y-jardin",
    slug: "photo-32-garden-lavender-detail",
    category: "pool-garden",
    caption: {
      en: "Fragrant lavender and rosemary blooming in the sunlit Mediterranean garden borders",
      es: "Lavanda aromática en flor en los bancales soleados del jardín mediterráneo",
    },
    alt: {
      en: "Close-up of blooming purple lavender in a sunlit Mediterranean garden planter",
      es: "Primer plano de lavanda en flor en una jardinera mediterránea soleada",
    },
  },

  // --- LIVING, DINING, KITCHEN & FOYER ---
  {
    photoNumber: 14,
    folder: "planta-baja",
    slug: "photo-14-living-room-lounge",
    category: "living",
    caption: {
      en: "Sun-filled living lounge with comfortable sofa, wooden armchairs, wood stove and wide terrace doors",
      es: "Zona de estar inundada de luz con sofá, butacas de madera, estufa de leña y salida a la terraza",
    },
    alt: {
      en: "Living room lounge with neutral sofa, vintage wooden armchairs, black stove and glass terrace doors",
      es: "Salón con sofá, butacas de madera, estufa de leña negra y ventanales a la terraza",
    },
  },
  {
    photoNumber: 26,
    folder: "planta-baja",
    slug: "photo-26-dining-table-kitchen",
    category: "living",
    caption: {
      en: "Generous indoor dining table beside the wood-burning stove with open sightlines into the kitchen",
      es: "Amplia mesa de comedor junto a la estufa de leña con vista directa hacia la cocina abierta",
    },
    alt: {
      en: "Wooden dining table and freestanding black wood stove looking toward the kitchen and split A/C unit",
      es: "Mesa de comedor de madera y estufa de leña frente a la cocina abierta con aire acondicionado",
    },
  },
  {
    photoNumber: 29,
    folder: "planta-baja",
    slug: "photo-29-dining-terrace-windows",
    category: "living",
    caption: {
      en: "Floor-to-ceiling glazing brings the pine forest and upper wooden deck right into the dining room",
      es: "Ventanales de suelo a techo que integran el pinar y la terraza de madera en el comedor",
    },
    alt: {
      en: "Dining table and black wood stove framed by full-height windows opening onto the timber terrace",
      es: "Comedor y estufa de leña junto a ventanales de altura completa hacia la terraza de madera",
    },
  },
  {
    photoNumber: 22,
    folder: "planta-baja",
    slug: "photo-22-sofa-to-kitchen-view",
    category: "living",
    caption: {
      en: "Split-level architecture connecting the sunken living lounge, open kitchen and entrance gallery",
      es: "Arquitectura a medias alturas que conecta el salón, la cocina abierta y el recibidor superior",
    },
    alt: {
      en: "View from living room sofa toward wood stove, steps up to entrance hall and open kitchen",
      es: "Vista desde el sofá hacia la estufa de leña, los escalones al recibidor y la cocina",
    },
  },
  {
    photoNumber: 3,
    folder: "planta-baja",
    slug: "photo-03-kitchen-pantry-view",
    category: "living",
    caption: {
      en: "Thoughtfully stocked kitchen pantry looking straight through the living area to the pines beyond",
      es: "Despensa abierta de la cocina con perspectiva a través del salón-comedor hasta el jardín",
    },
    alt: {
      en: "View past open kitchen pantry shelving through the sunlit dining and living room to the garden",
      es: "Vista desde las estanterías de la cocina a través del salón-comedor hacia el jardín",
    },
  },
  {
    photoNumber: 6,
    folder: "planta-baja",
    slug: "photo-06-kitchen-open-shelving",
    category: "living",
    caption: {
      en: "Bright cottagecore kitchen with open shelving, full appliances and easy access to both levels",
      es: "Cocina luminosa de estética cottagecore con estanterías abiertas y acceso a las dos plantas",
    },
    alt: {
      en: "Kitchen workspace with open shelving, appliances, stairs to foyer and doorway to lower level",
      es: "Cocina equipada con estanterías abiertas, escalera hacia el recibidor y acceso al semisótano",
    },
  },
  {
    photoNumber: 17,
    folder: "planta-baja",
    slug: "photo-17-living-room-vertical",
    category: "living",
    caption: {
      en: "Nordic-Mediterranean warmth: soaring timber ceilings, curated art and soft natural textures",
      es: "Calidez nórdico-mediterránea: techos altos de madera, arte cuidado y texturas naturales",
    },
    alt: {
      en: "Vertical view of the living room lounge with sofa, framed artwork and high wood-paneled ceiling",
      es: "Vista vertical del salón con sofá, cuadros y techo alto revestido en madera",
    },
  },
  {
    photoNumber: 18,
    folder: "planta-baja",
    slug: "photo-18-wood-stove-sunlight",
    category: "living",
    caption: {
      en: "Afternoon sunlight streaming across the freestanding black wood-burning stove for cozy winter escapes",
      es: "Luz de tarde sobre la estufa de leña negra, ideal para escapadas de otoño e invierno",
    },
    alt: {
      en: "Vertical sunlit shot of the living room and freestanding black wood-burning fireplace stove",
      es: "Vista vertical soleada del salón y la estufa de leña independiente en color negro",
    },
  },
  {
    photoNumber: 28,
    folder: "primera-planta",
    slug: "photo-28-entrance-foyer-sideboard",
    category: "living",
    caption: {
      en: "Split-level entrance foyer with vintage sideboard overlooking the main living space below",
      es: "Recibidor a doble altura con aparador vintage abierto sobre el salón principal",
    },
    alt: {
      en: "Split-level entrance hall with wooden vintage sideboard looking down into the open living room",
      es: "Recibidor en entreplanta con aparador de madera vintage con vistas al salón inferior",
    },
  },
  {
    photoNumber: 35,
    folder: "primera-planta",
    slug: "photo-35-foyer-pitched-ceiling",
    category: "living",
    caption: {
      en: "Timber-lined pitched ceiling and warm afternoon light welcoming guests into the foyer",
      es: "Techos infinitos de madera y cálida luz natural al entrar en el recibidor de la casa",
    },
    alt: {
      en: "Vertical view of the entrance foyer showing vintage sideboard and steep pitched timber ceiling",
      es: "Vista vertical del recibidor con aparador vintage y techo alto inclinado de madera",
    },
  },
  {
    photoNumber: 42,
    folder: "primera-planta",
    slug: "photo-42-foyer-front-door",
    category: "living",
    caption: {
      en: "Relaxed arrival foyer bathed in clerestory daylight with woven sun hats ready for the reservoir",
      es: "Recibidor luminoso con luz cenital y sombreros de paja listos para bajar al pantano",
    },
    alt: {
      en: "Bright entrance foyer looking toward the front door with woven straw hats and clerestory windows",
      es: "Recibidor luminoso hacia la puerta principal con sombreros de paja y ventanas altas",
    },
  },
  {
    photoNumber: 1,
    folder: "primera-planta",
    slug: "photo-01-upper-hallway-steps",
    category: "living",
    caption: {
      en: "Charming upper hallway niche and steps connecting the bedrooms to the main entrance foyer",
      es: "Distribuidor superior con rincón de almacenaje y peldaños hacia el vestíbulo de entrada",
    },
    alt: {
      en: "Upper hallway built-in storage cubby and tiled steps leading down to the entrance vestibule",
      es: "Pasillo superior con hornacina de almacenaje y escalones hacia el vestíbulo",
    },
  },
  {
    photoNumber: 39,
    folder: "planta-baja",
    slug: "photo-39-vintage-armchair-stove",
    category: "living",
    caption: {
      en: "Cottagecore details: vintage timber reading chair beside the crackling wood stove",
      es: "Detalles con alma: butaca vintage de madera junto a la estufa de leña",
    },
    alt: {
      en: "Detail of a vintage wooden armchair positioned beside the freestanding black wood stove",
      es: "Detalle de butaca vintage de madera junto a la estufa de leña negra",
    },
  },
  {
    photoNumber: 43,
    folder: "planta-baja",
    slug: "photo-43-gingham-armchair-detail",
    category: "living",
    caption: {
      en: "Red gingham cushions by the terrace window — a sunny nook for morning coffee",
      es: "Cojines de cuadros vichy junto al ventanal de la terraza, rincón perfecto para el café de la mañana",
    },
    alt: {
      en: "Close-up of red gingham cushions on a wooden armchair next to the sunlit terrace window",
      es: "Primer plano de cojines de cuadros vichy rojos en una butaca junto a la ventana de la terraza",
    },
  },

  // --- BEDROOMS ---
  {
    photoNumber: 33,
    folder: "primera-planta",
    slug: "photo-33-bedroom-1-ensuite-view",
    category: "bedrooms",
    caption: {
      en: "Primary suite (Bedroom 1) looking toward its private ensuite bathroom and dressing corridor",
      es: "Dormitorio principal (Dormitorio 1) con acceso directo a su baño en suite y distribuidor",
    },
    alt: {
      en: "Reverse view of the primary king bedroom looking toward the private ensuite bathroom",
      es: "Vista del dormitorio principal hacia su baño privado en suite y el pasillo",
    },
  },
  {
    photoNumber: 19,
    folder: "primera-planta",
    slug: "photo-19-bedroom-2-single-beds",
    category: "bedrooms",
    caption: {
      en: "Bedroom 2 with two single beds (trundle daybed), split air conditioning and high timber ceiling",
      es: "Dormitorio 2 con dos camas individuales (cama nido), aire acondicionado y techo alto de madera",
    },
    alt: {
      en: "Second upstairs bedroom with white trundle single beds, wall-mounted split A/C and wood ceiling",
      es: "Segundo dormitorio con cama nido blanca de dos plazas individuales, aire acondicionado y techo de madera",
    },
  },
  {
    photoNumber: 5,
    folder: "primera-planta",
    slug: "photo-05-bedroom-3-striped",
    category: "bedrooms",
    caption: {
      en: "Bedroom 3 dressed in crisp blue-and-white coastal stripes with radiator heating and garden outlook",
      es: "Dormitorio 3 con ropa de cama a rayas azul y blanco, calefacción por radiador y ventana luminosa",
    },
    alt: {
      en: "Bright bedroom with blue-and-white striped bedding, radiator and sunlit pine-view window",
      es: "Dormitorio luminoso con textiles a rayas azules y blancas, radiador y ventana exterior",
    },
  },
  {
    photoNumber: 12,
    folder: "primera-planta",
    slug: "photo-12-bedroom-3-pitched-ceiling",
    category: "bedrooms",
    caption: {
      en: "Soaring timber-paneled ceiling giving Bedroom 3 an airy Nordic cabin feel",
      es: "Techo inclinado de madera en el Dormitorio 3 con aire de refugio nórdico",
    },
    alt: {
      en: "Vertical view of the blue-and-white striped bedroom highlighting the high pitched wood ceiling",
      es: "Vista vertical del dormitorio a rayas destacando la altura del techo de madera",
    },
  },
  {
    photoNumber: 44,
    folder: "basement-y-jardin",
    slug: "photo-44-bedroom-5-bunks-vertical",
    category: "bedrooms",
    caption: {
      en: "Kids' bunk room (Bedroom 5) with whisper-quiet ceiling fan and custom built-in white bunks",
      es: "Habitación de literas (Dormitorio 5) con ventilador de techo silencioso y literas blancas a medida",
    },
    alt: {
      en: "Vertical shot of the kids bunk bedroom showing ceiling fan and custom white wooden bunk beds",
      es: "Vista vertical de la habitación infantil con ventilador de techo y literas blancas de obra",
    },
  },

  // --- BATHROOMS ---
  {
    photoNumber: 4,
    folder: "basement-y-jardin",
    slug: "photo-04-semisotano-bath-vanity",
    category: "bathrooms",
    caption: {
      en: "Pool-level bathroom with sculpted double vanity, warm backlit mirror and separate WC cabin",
      es: "Baño de planta semisótano con doble lavabo de obra, espejo retroiluminado e inodoro independiente",
    },
    alt: {
      en: "Renovated lower-level bathroom with built-in double vanity, illuminated mirror and enclosed WC",
      es: "Baño del semisótano con encimera de doble lavabo, espejo iluminado y cabina de WC separada",
    },
  },
  {
    photoNumber: 8,
    folder: "primera-planta",
    slug: "photo-08-upstairs-green-bathroom",
    category: "bathrooms",
    caption: {
      en: "Upstairs family bathroom with botanical green tiles, glass shower enclosure and crisp white vanity",
      es: "Baño completo en planta principal con azulejo verde botánico, mampara de cristal y mueble blanco",
    },
    alt: {
      en: "Green-tiled upstairs bathroom with walk-in glass shower enclosure, toilet and white vanity",
      es: "Baño superior con azulejos verdes, ducha con mampara de cristal, inodoro y lavabo blanco",
    },
  },
  {
    photoNumber: 40,
    folder: "primera-planta",
    slug: "photo-40-master-ensuite-bathroom",
    category: "bathrooms",
    caption: {
      en: "Primary ensuite bathroom finished in warm earth-toned ceramics with full bathtub and pedestal sink",
      es: "Baño en suite del dormitorio principal en tonos tierra, con bañera completa y lavabo de pedestal",
    },
    alt: {
      en: "Ensuite bathroom featuring warm earth-toned tiles, bathtub with shower and classic pedestal basin",
      es: "Baño en suite con cerámica en tonos tierra, bañera con ducha y lavabo clásico de pedestal",
    },
  },

  // --- ADDITIONAL EXTERIOR & AREA VIEWS ---
  {
    photoNumber: 36,
    folder: "planta-baja",
    slug: "photo-36-upper-terrace-pool-view",
    category: "exterior",
    caption: {
      en: "Upper deck looking back toward the living-room glass doors, sun lounger and saltwater pool beyond",
      es: "Terraza superior mirando hacia los ventanales del salón, la tumbona y la piscina al fondo",
    },
    alt: {
      en: "Wooden upper deck terrace with sun lounger overlooking the living room glass doors and pool",
      es: "Terraza superior de madera con tumbona mirando hacia el salón y la zona de piscina",
    },
  },
  {
    photoNumber: 7,
    folder: "fachada-y-vistas-zona",
    slug: "photo-07-front-entrance-gate",
    category: "exterior",
    caption: {
      en: "Private street entrance on Avenida de los Pinos with signature red sliding gate and off-street parking",
      es: "Entrada privada en Avenida de los Pinos con puerta corredera roja y aparcamiento en la parcela",
    },
    alt: {
      en: "Front street facade of Casa del Pantano with red sliding driveway gate, stone plinth and brick exterior",
      es: "Fachada principal de Casa del Pantano con portón corredero rojo, zócalo de piedra y aparcamiento",
    },
  },
  {
    photoNumber: 15,
    folder: "fachada-y-vistas-zona",
    slug: "photo-15-reservoir-through-pines",
    category: "exterior",
    caption: {
      en: "Glimpses of sailboats on the Embalse de San Juan framed through fragrant pine trails minutes away",
      es: "Veleros sobre el Pantano de San Juan asomando entre los senderos de pinos a pocos minutos a pie",
    },
    alt: {
      en: "Vertical view of boats on the Embalse de San Juan reservoir framed by Mediterranean pine branches",
      es: "Vista vertical de barcos en el Embalse de San Juan enmarcados por ramas de pino",
    },
  },
];

async function main() {
  if (PHOTO_MANIFEST.length !== 44) {
    throw new Error(`Expected 44 photos in manifest, found ${PHOTO_MANIFEST.length}`);
  }

  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.mkdir(path.dirname(GENERATED_TS), { recursive: true });

  // Clean existing generated JPEGs in web/public/images/photos/ only
  const existingFiles = await fs.readdir(OUTPUT_DIR);
  for (const file of existingFiles) {
    if (file.endsWith(".jpg") || file.endsWith(".jpeg")) {
      await fs.unlink(path.join(OUTPUT_DIR, file));
    }
  }

  const assets = [];
  let totalSourceBytes = 0;
  let totalOutputBytes = 0;

  for (const entry of PHOTO_MANIFEST) {
    const sourceFilename = `AC_Pantano_San_Juan - ${entry.photoNumber} de 45.jpg`;
    const sourcePath = path.join(SOURCE_ROOT, entry.folder, sourceFilename);
    const outFilename = `${entry.slug}.jpg`;
    const outPath = path.join(OUTPUT_DIR, outFilename);

    const srcStat = await fs.stat(sourcePath);
    totalSourceBytes += srcStat.size;

    const info = await sharp(sourcePath)
      .rotate()
      .resize({
        width: MAX_EDGE,
        height: MAX_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({
        quality: JPEG_QUALITY,
        mozjpeg: true,
        progressive: true,
      })
      .toFile(outPath);

    totalOutputBytes += info.size;

    const orientation = info.width >= info.height ? "landscape" : "portrait";

    const asset = {
      id: entry.slug,
      photoNumber: entry.photoNumber,
      src: `/images/photos/${outFilename}`,
      width: info.width,
      height: info.height,
      orientation,
      category: entry.category,
      ...(entry.featured ? { featured: true } : {}),
      ...(entry.heroOrder ? { heroOrder: entry.heroOrder } : {}),
      caption: entry.caption,
      alt: entry.alt,
    };

    assets.push(asset);
  }

  const tsContent = `// AUTO-GENERATED by scripts/prepare-photos.mjs — do not edit manually.
// Re-run with: npm run prepare-photos

import type { PhotoAsset, PhotoCategory } from "@/types/booking";

export const PHOTOS: PhotoAsset[] = ${JSON.stringify(assets, null, 2)};

const photoByNumber = new Map<number, PhotoAsset>(
  PHOTOS.map((photo) => [photo.photoNumber, photo]),
);

function pickPhotos(numbers: number[]): PhotoAsset[] {
  return numbers
    .map((num) => photoByNumber.get(num))
    .filter((photo): photo is PhotoAsset => photo !== undefined);
}

/** 4 primary hero slides ordered by heroOrder (#31, #20, #11, #21) */
export const HERO_PHOTOS: PhotoAsset[] = PHOTOS.filter(
  (photo) => typeof photo.heroOrder === "number",
).sort((a, b) => (a.heroOrder ?? 99) - (b.heroOrder ?? 99));

/** Curated 5-photo showcase for the above-the-fold Bento grid (#31, #20, #11, #41, #38) */
export const BENTO_PHOTOS: PhotoAsset[] = pickPhotos([31, 20, 11, 41, 38]);

/** All 10 featured editorial highlights */
export const FEATURED_PHOTOS: PhotoAsset[] = PHOTOS.filter((photo) => photo.featured);

export function getPhotosByCategory(category: PhotoCategory | "all"): PhotoAsset[] {
  if (category === "all") {
    return PHOTOS;
  }
  return PHOTOS.filter((photo) => photo.category === category);
}

export function getPhotoByNumber(photoNumber: number): PhotoAsset | undefined {
  return photoByNumber.get(photoNumber);
}
`;

  await fs.writeFile(GENERATED_TS, tsContent, "utf8");

  const srcMb = (totalSourceBytes / (1024 * 1024)).toFixed(2);
  const outMb = (totalOutputBytes / (1024 * 1024)).toFixed(2);
  console.log(`Processed ${assets.length} photos successfully.`);
  console.log(`Source total: ${srcMb} MB -> Optimized total: ${outMb} MB`);
  console.log(`Output directory: ${OUTPUT_DIR}`);
  console.log(`Generated catalog: ${GENERATED_TS}`);
}

main().catch((err) => {
  console.error("Failed to prepare photos:", err);
  process.exit(1);
});
