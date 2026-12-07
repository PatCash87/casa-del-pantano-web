import type { GuestGuideConfig } from "@/types/booking";

export const DEFAULT_GUEST_GUIDE_CONFIG: GuestGuideConfig = {
  accessPin: "2868",
  pinVersion: 1,
  checkInTime: "15:00",
  checkOutTime: "11:00",
  seasonalBanner: {
    enabled: true,
    tone: "pine",
    title: {
      en: "Saltwater Pool Season & Pine Forest Notes",
      es: "Temporada de Piscina Salada y Notas del Pinar",
    },
    body: {
      en: "Our elevated saltwater pool is open from late April to late October (unheated, serviced bi-weekly). Outside summer, enjoy the freestanding wood log burner and central Primagas heating.",
      es: "Nuestra piscina elevada de agua salada abre desde finales de abril hasta finales de octubre (sin climatizar, con mantenimiento quincenal). En temporada fresca, disfruta de la chimenea de leña y la calefacción central.",
    },
  },
  secrets: {
    wifi: {
      ssid: "Starlink_Casa_Pinos8",
      password: "Set-Your-WiFi-Password-In-Admin",
      routerLocation: {
        en: "Main level living area (Starlink white router). If connection ever slows, unplug for 30 seconds and plug back in.",
        es: "Salón de la planta principal (router blanco Starlink). Si la conexión va lenta, desenchúfalo 30 segundos y vuelve a conectarlo.",
      },
      speedNote: {
        en: "High-speed Starlink satellite Wi-Fi (~100 Mbps) — reliable for remote work and streaming.",
        es: "Wi-Fi satelital Starlink de alta velocidad (~100 Mbps), ideal para teletrabajo y streaming.",
      },
    },
    arrival: {
      exactAddress:
        "Av. de los Pinos 8, Urb. Costa de Madrid (Virgen de la Nueva), 28680 San Martín de Valdeiglesias, Madrid",
      lat: 40.3712,
      lng: -4.3496,
      lastMileTip: {
        en: "Turn off the M-501 toward Pantano de San Juan / Urb. Costa de Madrid (Virgen de la Nueva). Follow Avenida de los Pinos through the pines and look for our signature red sliding driveway gate on the street front (number 8).",
        es: "Toma el desvío desde la M-501 hacia Pantano de San Juan / Urb. Costa de Madrid (Virgen de la Nueva). Sigue por Avenida de los Pinos entre los pinos y busca nuestro característico portón corredero rojo en la fachada (número 8).",
      },
      gateInstructions: {
        en: "Slide open the red driveway gate at Av. de los Pinos 8. Please keep the gate closed when unattended, especially with young children or pets in the garden.",
        es: "Abre el portón corredero rojo en Av. de los Pinos 8. Por favor, mantén el portón cerrado cuando no estés entrando o saliendo, especialmente si viajáis con niños pequeños.",
      },
      keyHandoverNotes: {
        en: "Our local property manager will greet you personally at the house to hand over the keys, walk you through the main systems, and answer any questions. Please message your estimated arrival time at least 1 hour before reaching San Martín de Valdeiglesias.",
        es: "Nuestra persona de confianza en la zona os recibirá personalmente en la casa para entregaros las llaves y enseñaros los sistemas principales. Por favor, avisad por WhatsApp al menos 1 hora antes de llegar.",
      },
      parkingNotes: {
        en: "Free off-street parking inside the private driveway behind the red gate, plus ample quiet street parking directly outside along Avenida de los Pinos.",
        es: "Aparcamiento privado gratuito dentro de la parcela tras el portón rojo, además de fácil aparcamiento gratuito justo frente a la casa en la tranquila Avenida de los Pinos.",
      },
      alarmNotes: {
        en: "The Securitas Direct indoor alarm remains completely disarmed throughout your stay — you do not need to arm or disarm anything. For transparency, exterior cameras cover only the main entrance door (zero cameras inside the house, bedrooms, pool, or garden).",
        es: "La alarma interior Securitas Direct permanece totalmente desactivada durante toda vuestra estancia; no tenéis que activarla ni introducir ningún código. Por total transparencia, existen cámaras exteriores que cubren únicamente la puerta principal (cero cámaras en interiores, piscina o jardín).",
      },
    },
    contacts: {
      localManagerName: "Local Property Manager (Update in /admin)",
      localManagerPhone: "+34 648 404 421",
      localManagerWhatsapp: "+34 648 404 421",
      localManagerEmail: "clarabauza@hotmail.com",
      hostWhatsapp: "+34 648 404 421",
      hostEmail: "patricke@gmail.com",
    },
    rubbishLocation: {
      en: "Municipal rubbish and recycling bins (contenedores) are located on the main street in Urb. Costa de Madrid (exact nearest corner editable in /admin).",
      es: "Los contenedores municipales de basura y reciclaje se encuentran en la calle principal de Urb. Costa de Madrid (esquina exacta editable en /admin).",
    },
    storageLocations: {
      en: "Extra linens, pool towels, and baby kit (wooden cot, travel cot, high chair, baby bath, kids' tableware) are stored neatly in the hallway cupboards and semisótano laundry area. Ping-pong paddles & balls are kept next to the table tennis setup.",
      es: "La ropa de cama extra, toallas de piscina y el kit de bebé (cuna de madera, cuna de viaje, trona, bañera y vajilla infantil) se encuentran en los armarios del pasillo y la zona de lavandería del semisótano. Las palas y pelotas de ping-pong están junto a la mesa.",
    },
  },
  manualSections: [
    {
      id: "wifi-workspace",
      icon: "wifi",
      title: {
        en: "Starlink Wi-Fi & Workspace",
        es: "Wi-Fi Starlink y Teletrabajo",
      },
      summary: {
        en: "Fast 100 Mbps Starlink satellite Wi-Fi across the house for streaming and remote calls.",
        es: "Internet satelital Starlink de 100 Mbps en toda la casa, perfecto para videollamadas y streaming.",
      },
      steps: [
        {
          en: "Connect to network Starlink_Casa_Pinos8 using the password in the Access tab above (or tap 'Show Wi-Fi QR' to scan directly with your camera).",
          es: "Conéctate a la red Starlink_Casa_Pinos8 con la contraseña de la pestaña Acceso (o pulsa «Ver QR Wi-Fi» para escanearlo directamente con la cámara).",
        },
        {
          en: "Mobile cellular reception can be patchy inside the pine forest, so enable Wi-Fi Calling on your phone once connected.",
          es: "La cobertura móvil puede ser irregular entre los pinos; activa las Llamadas Wi-Fi en tu teléfono en cuanto te conectes.",
        },
        {
          en: "If the connection ever pauses, unplug the white Starlink router for 30 seconds, plug it back in, and allow 2–3 minutes to reconnect to satellites.",
          es: "Si en algún momento se detiene la señal, desenchufa el router blanco Starlink 30 segundos, vuelve a enchufarlo y espera 2–3 minutos.",
        },
      ],
      enabled: true,
    },
    {
      id: "saltwater-pool",
      icon: "pool",
      title: {
        en: "Elevated Saltwater Pool & Garden",
        es: "Piscina Elevada de Agua Salada y Jardín",
      },
      summary: {
        en: "Open end of April to end of October (unheated), with shallow sun shelf and outdoor shower.",
        es: "Abierta de finales de abril a finales de octubre (sin climatizar), con playa somera y ducha exterior.",
      },
      steps: [
        {
          en: "Season: The saltwater pool opens at the end of April and closes at the end of October. It is naturally sun-warmed (unheated) and gentle on skin and eyes.",
          es: "Temporada: La piscina de agua salada abre a finales de abril y cierra a finales de octubre. No es climatizada y su agua salina es muy suave para la piel y los ojos.",
        },
        {
          en: "Pool Maintenance: Our pool technician visits approximately once every two weeks to clean and balance the water — they enter quietly via the exterior garden and will not disturb your stay.",
          es: "Mantenimiento: Nuestro técnico de piscina pasa aproximadamente cada dos semanas para limpiar y equilibrar el agua; accede por el jardín exterior sin molestaros.",
        },
        {
          en: "Please rinse off sun cream and pine needles at the outdoor shower before entering the pool.",
          es: "Por favor, enjuagaos en la ducha exterior antes de meteros en la piscina para retirar crema solar o restos de pino.",
        },
        {
          en: "Use only plastic or unbreakable drinkware around the pool deck, sunken lounge, and pergola — strictly no glass near the pool.",
          es: "Utilizad únicamente vasos irrompibles en la zona de piscina y salón hundido: está prohibido el cristal junto a la piscina.",
        },
      ],
      warning: {
        en: "Safety First: The pool is elevated with no fence and includes a shallow shelf. Children must be supervised by an adult at all times near the pool, sun deck, and garden terraces.",
        es: "Seguridad ante todo: La piscina es elevada sin valla perimetral y cuenta con playa somera. Los niños deben estar vigilados por un adulto en todo momento cerca de la piscina y terrazas.",
      },
      enabled: true,
    },
    {
      id: "fireplace-log-burner",
      icon: "flame",
      title: {
        en: "Wood-Burning Fireplace (Log Burner) — 101 Guide",
        es: "Chimenea de Leña — Guía Práctica y Seguridad",
      },
      summary: {
        en: "Freestanding black wood log burner in the main living room (not a cooking stove). Easy 101 lighting guide & fire safety.",
        es: "Chimenea de leña negra en el salón principal (no apta para cocinar). Guía rápida para encenderla y normas de seguridad.",
      },
      steps: [
        {
          en: "1. Prep the Airflow: Make sure the ash tray is not overflowing and open the air intake vent fully before lighting so fresh oxygen feeds the flame.",
          es: "1. Abre el tiro de aire: Comprueba que el cenicero no esté lleno y abre al máximo la entrada de aire antes de encender para asegurar un buen tiro.",
        },
        {
          en: "2. Build a Base (Top-Down Method): Place 2 dry medium logs on the bottom, stack smaller dry kindling sticks criss-cross on top, and tuck 1–2 firelighters between the kindling.",
          es: "2. Prepara la base: Coloca 2 troncos medianos bien secos abajo, apila astillas secas en cruz encima y añade 1 o 2 pastillas de encendido.",
        },
        {
          en: "3. Light & Warm the Flue: Light the firelighters and leave the glass door slightly ajar (1–2 cm) for 5–10 minutes until the kindling catches strongly and smoke rises cleanly up the chimney.",
          es: "3. Enciende y calienta el tiro: Prende las pastillas y deja la puerta ligeramente entreabierta (1–2 cm) durante 5–10 minutos hasta que prenda con fuerza sin humo.",
        },
        {
          en: "4. Close Door & Regulate: Close the glass door firmly once burning brightly. When a bed of glowing embers forms, dial the air intake down halfway for a steady, warm burn. Add 1–2 dry logs at a time using the fireplace tool/glove.",
          es: "4. Cierra la puerta y regula: Cierra bien la puerta cuando haya buena llama. Al formarse brasas, reduce el tiro de aire a la mitad para un calor duradero y eficiente.",
        },
        {
          en: "5. Safety: Never leave the fireplace burning unattended or overnight, keep rugs and furniture at least 1 m away, and never use petrol/alcohol or burn rubbish/plastics. Let embers burn completely cold before sleeping or checking out.",
          es: "5. Seguridad: Nunca dejes el fuego encendido sin vigilancia ni al dormir, mantén objetos a más de 1 metro y no uses líquidos inflamables ni quemes basura. Deja que las brasas se apaguen totalmente antes de acostarte o salir.",
        },
      ],
      warning: {
        en: "Please Do NOT Use the Wood Drying Outside the Front: You may spot stacked firewood seasoning outside the front of the house — it is still green/drying and not ready to burn (it will smoke heavily). Please use only dry seasoned logs from the indoor starter basket or bought locally at the petrol station / supermarket in San Martín de Valdeiglesias.",
        es: "Por favor, NO uséis la leña que está secándose en la parte delantera: Veréis leña apilada secando en el exterior delantero; todavía está verde y no lista para quemar (genera mucho humo). Usad únicamente leña seca de la cesta interior o comprada en gasolineras/supermercados de San Martín de Valdeiglesias.",
      },
      enabled: true,
    },
    {
      id: "heating-ac",
      icon: "thermometer",
      title: {
        en: "Heating (Primagas) & Air Conditioning",
        es: "Calefacción (Primagas) y Aire Acondicionado",
      },
      summary: {
        en: "Central propane radiator heating with thermostats, upstairs split A/C units, and semisótano ceiling fans.",
        es: "Calefacción central por radiadores con termostatos, aire acondicionado split en planta principal y ventiladores de techo en semisótano.",
      },
      steps: [
        {
          en: "Central Heating: Use the wall thermostats to set your preferred comfortable temperature (20–21 °C is ideal). The Primagas bulk propane boiler warms all steel radiators evenly.",
          es: "Calefacción central: Ajusta el termostato de pared a una temperatura agradable (20–21 °C es ideal). La caldera de propano Primagas calienta todos los radiadores de forma uniforme.",
        },
        {
          en: "Air Conditioning (Upstairs): Use the wall-mounted split A/C remotes in the main level rooms (cool mode in summer, heat-pump boost in winter). Please keep windows and terrace doors closed while A/C is running.",
          es: "Aire acondicionado (Planta principal): Usa los mandos de los splits (modo frío en verano o bomba de calor en invierno). Por favor, mantén puertas y ventanas cerradas mientras esté encendido.",
        },
        {
          en: "Pool Level (Semisótano): Naturally stays much cooler in summer; both lower bedrooms feature whisper-quiet ceiling fans controlled by their wall/remote switches.",
          es: "Planta piscina (Semisótano): Se mantiene naturalmente fresca en verano; ambos dormitorios inferiores disponen de ventiladores de techo silenciosos.",
        },
      ],
      enabled: true,
    },
    {
      id: "hot-water",
      icon: "droplets",
      title: {
        en: "Hot Water & Bathrooms (Groups up to 14)",
        es: "Agua Caliente y Baños (Grupos hasta 14)",
      },
      summary: {
        en: "Ariston electric storage water heater — a quick tip so everyone in a big group enjoys a hot shower.",
        es: "Termo eléctrico Ariston de acumulación: un pequeño truco para que todo el grupo disfrute de agua caliente.",
      },
      steps: [
        {
          en: "The house uses an Ariston electric storage water heater located in the semisótano laundry room.",
          es: "La casa cuenta con un termo eléctrico Ariston ubicado en el cuarto de lavandería del semisótano.",
        },
        {
          en: "For full groups of 10–14 guests, please space out very long hot showers (or split morning and evening showers) so the storage tank has time to reheat between waves.",
          es: "Para grupos grandes de 10 a 14 personas, recomendamos espaciar las duchas muy largas (o repartirlas entre mañana y tarde) para dar tiempo al depósito a recuperar temperatura.",
        },
        {
          en: "Please dispose of wet wipes and sanitary items in the bathroom bins rather than the toilets to protect the residential drainage.",
          es: "Por favor, deposita toallitas y productos de higiene en las papeleras de los baños y nunca en el inodoro.",
        },
      ],
      enabled: true,
    },
    {
      id: "kitchen-laundry-bbq",
      icon: "utensils",
      title: {
        en: "Kitchen, LG Laundry & BBQ Fire Safety",
        es: "Cocina, Lavandería LG y Seguridad Barbacoa",
      },
      summary: {
        en: "Fully stocked kitchen, stacked LG washer & dryer in semisótano, and indoor-outdoor BBQ room with Madrid pine-forest rules.",
        es: "Cocina totalmente equipada, lavadora y secadora LG en semisótano y cuarto barbacoa con normativa forestal de Madrid.",
      },
      steps: [
        {
          en: "Dishwasher & Kitchen: Tablets are stocked under the sink. Use the Eco or 1-hour cycle after meals. Coffee makers, oven, and tableware for up to 14 are ready in the cabinets and open pantry.",
          es: "Lavavajillas y cocina: Encontraréis pastillas bajo el fregadero. Cafeteras, horno y menaje completo para hasta 14 huéspedes listos en armarios y despensa.",
        },
        {
          en: "LG Washer & Dryer (Semisótano Laundry Room): Stacked LG washer (bottom) and tumble dryer (top). Select Cotton or Mixed Load, press Start, and empty the dryer lint filter after each cycle.",
          es: "Lavadora y secadora LG (Lavandería semisótano): Lavadora abajo y secadora arriba. Selecciona Algodón o Mixto, pulsa Inicio y limpia el filtro de pelusas tras usar la secadora.",
        },
        {
          en: "BBQ Room & Pergola: Clean the grill grates after use and ensure coals are completely doused with water and cold before disposing of ashes.",
          es: "Cuarto barbacoa y pérgola: Limpia la parrilla tras usarla y asegúrate de apagar completamente las brasas con agua antes de desechar las cenizas.",
        },
      ],
      warning: {
        en: "Madrid Pine Forest Fire Rules (INFOMA): Because Casa del Pantano sits inside a Mediterranean pine forest, Comunidad de Madrid strictly regulates open flames during high fire-risk summer months (typically June–September). Never use open wood/charcoal fires on windy days or during red-alert bans.",
        es: "Normativa Forestal Comunidad de Madrid (INFOMA): Al estar rodeados de pinar mediterráneo, los fuegos al aire libre están estrictamente regulados en época de riesgo alto (junio–septiembre). Nunca enciendas brasas con viento fuerte ni en alertas de riesgo extremo.",
      },
      enabled: true,
    },
    {
      id: "where-everything-lives",
      icon: "bed",
      title: {
        en: "Where Everything Lives — Day-Beds, Baby Kit & Games",
        es: "Dónde Está Todo — Camas Diván, Kit Bebé y Juegos",
      },
      summary: {
        en: "How to extend the 2 day-beds (Bedrooms 2 & 3) plus where to find extra linens, baby equipment, and ping-pong.",
        es: "Cómo abrir las 2 camas diván (Dormitorios 2 y 3) y dónde encontrar toallas extra, equipamiento de bebé y ping-pong.",
      },
      steps: [
        {
          en: "Sleeping Setup (10 Beds · Sleeps 14): Bedroom 1 (Double) + Bedroom 2 (Extendable Day-Bed, sleeps 2) + Bedroom 3 (Extendable Day-Bed, sleeps 2) on the Main Level; Bedroom 4 (Double) + Bedroom 5 (6 Single Bunks) on the Pool Level.",
          es: "Distribución (10 camas · hasta 14 plazas): Dormitorio 1 (doble), Dormitorios 2 y 3 (cama diván extensible para 2 en cada uno) en planta principal; Dormitorio 4 (doble) y Dormitorio 5 (6 literas individuales) en planta piscina.",
        },
        {
          en: "Extending the Day-Beds (Bedrooms 2 & 3): Gently pull the lower slatted frame straight out toward the center of the room until it locks flat, then lay the second mattress side-by-side to form a wide double sleeping surface.",
          es: "Abrir las camas diván (Dormitorios 2 y 3): Tira suavemente del somier inferior hacia el centro de la habitación hasta extenderlo por completo y coloca el segundo colchón al lado para formar una cama doble amplia.",
        },
        {
          en: "Baby Kit & Kids' Gear: Standard wooden cot, portable travel cot, high chair, baby bath, children's tableware, books & toys are ready for families — see the storage note in the Access tab or message us ahead of arrival.",
          es: "Kit de bebé y juegos: Cuna de madera, cuna de viaje, trona, bañera de bebé, vajilla infantil, libros y juguetes disponibles para familias.",
        },
        {
          en: "Table Tennis (Ping-Pong): Paddles and balls are stored alongside the table — please bring paddles inside if rain is forecast.",
          es: "Tenis de mesa (Ping-Pong): Las palas y pelotas están guardadas junto a la mesa; por favor, recógelas bajo techo si amenaza lluvia.",
        },
      ],
      enabled: true,
    },
    {
      id: "quick-fixes-rubbish",
      icon: "wrench",
      title: {
        en: "Quick Fixes, Breaker Panel & Rubbish",
        es: "Soluciones Rápidas, Cuadro Eléctrico y Basura",
      },
      summary: {
        en: "What to do if a fuse trips, where to drop rubbish/recycling, and local 24h medical help.",
        es: "Qué hacer si salta un automático, dónde tirar la basura y urgencias médicas cercanas.",
      },
      steps: [
        {
          en: "Power Tripped? The main electrical breaker panel (cuadro eléctrico) is located inside the main entrance hall. Open the cover and flip any downward-pointing switch back UP. Tip: avoid running oven + dryer + multiple A/C units simultaneously.",
          es: "¿Se ha ido la luz? El cuadro eléctrico principal está en el recibidor de entrada. Abre la tapa y sube cualquier interruptor que esté bajado. Consejo: evita encender horno, secadora y varios aires acondicionados al mismo tiempo.",
        },
        {
          en: "Rubbish & Recycling: Please tie bags securely and drop them in the Costa de Madrid municipal contenedores (green/grey for general waste, yellow for plastics/cans, blue for paper, green igloo for glass) — exact spot shown in the Access tab.",
          es: "Basura y reciclaje: Cierra bien las bolsas y deposítalas en los contenedores municipales de Urb. Costa de Madrid (orgánico/resto, amarillo envases, azul papel, iglú verde vidrio).",
        },
        {
          en: "Quiet Hours: Please respect our peaceful pine-forest neighbors by keeping outdoor music and voices low between 23:00 and 08:00.",
          es: "Horas de descanso: Por respeto a la tranquilidad del pinar y los vecinos, mantened el volumen exterior moderado entre las 23:00 y las 08:00.",
        },
      ],
      tip: {
        en: "Nearest 24h Medical Care: Centro de Salud San Martín de Valdeiglesias (~10 min drive) and 112 for all EU emergencies.",
        es: "Urgencias médicas cercanas: Centro de Salud de San Martín de Valdeiglesias (~10 min en coche) y 112 para cualquier emergencia.",
      },
      enabled: true,
    },
  ],
  localSpots: [
    {
      id: "playa-virgen-de-la-nueva",
      category: "beaches",
      name: "Playa de la Virgen de la Nueva",
      distanceLabel: { en: "7 min walk", es: "7 min a pie" },
      description: {
        en: "Madrid's iconic Blue Flag freshwater beach on Embalse de San Juan — calm swimming coves, pine shade, and relaxed lakeside chiringuitos.",
        es: "La icónica playa con Bandera Azul de Madrid en el Pantano de San Juan: aguas tranquilas, sombra de pinos y chiringuitos frente al agua.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Playa+Virgen+de+la+Nueva+San+Martin+de+Valdeiglesias",
      highlight: true,
      enabled: true,
    },
    {
      id: "pine-forest-trails",
      category: "trails",
      name: "Costa de Madrid Pine Forest Trails",
      distanceLabel: { en: "4 min walk", es: "4 min a pie" },
      description: {
        en: "Scenic morning runs, family walks, and mountain-bike paths winding straight from the urbanization along the forested hills above the reservoir.",
        es: "Senderos entre pinares perfectos para caminar en familia, correr por la mañana o hacer bici de montaña con vistas al embalse.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Urbanizacion+Costa+de+Madrid+San+Martin+de+Valdeiglesias",
      highlight: true,
      enabled: true,
    },
    {
      id: "playa-del-muro",
      category: "beaches",
      name: "Playa del Muro & Water Sports Bay",
      distanceLabel: { en: "8 min drive", es: "8 min en coche" },
      description: {
        en: "Wide sandy shoreline near the dam wall with paddleboarding, kayaking, wakeboarding, and sunset views over the Sierra Oeste.",
        es: "Amplia playa cerca de la presa con alquiler de paddle surf, kayaks, actividades náuticas y atardeceres espectaculares.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Playa+del+Muro+Pantano+de+San+Juan",
      enabled: true,
    },
    {
      id: "kayak-boat-rentals",
      category: "activities",
      name: "Embalse de San Juan Kayak, SUP & Boat Hire",
      distanceLabel: { en: "7–10 min", es: "7–10 min" },
      description: {
        en: "Rent kayaks, stand-up paddleboards, or small motorboats (no license needed for low-HP boats) to explore hidden coves around the reservoir.",
        es: "Alquila kayaks, tablas de paddle surf o pequeñas embarcaciones sin licencia para descubrir calas escondidas del pantano.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Alquiler+kayak+Pantano+de+San+Juan",
      enabled: true,
    },
    {
      id: "bosque-encantado",
      category: "activities",
      name: "El Bosque Encantado (Botanical Garden)",
      distanceLabel: { en: "12 min drive", es: "12 min en coche" },
      description: {
        en: "Whimsical botanical park with over 300 living plant sculptures, mazes, and waterfalls — a massive hit with kids.",
        es: "Jardín botánico mágico con más de 300 esculturas vegetales, laberintos y cascadas; un plan fantástico para niños.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=El+Bosque+Encantado+San+Martin+de+Valdeiglesias",
      highlight: true,
      enabled: true,
    },
    {
      id: "smv-dining-favorite-1",
      category: "dining",
      name: "San Martín de Valdeiglesias Town Square & Tapas",
      distanceLabel: { en: "10 min drive", es: "10 min en coche" },
      description: {
        en: "Stroll Plaza Real for traditional Madrid roast meats, Sierra Oeste tapas, and local Garnacha wines. (Patrick & Clara: add your favorite restaurant names in /admin!)",
        es: "Pasea por la Plaza Real para disfrutar de asados tradicionales, tapas de la Sierra Oeste y vinos locales de Garnacha. (Editable en /admin con vuestros favoritos).",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Restaurantes+San+Martin+de+Valdeiglesias",
      enabled: true,
    },
    {
      id: "lakeside-chiringuitos",
      category: "dining",
      name: "Virgen de la Nueva Lakeside Chiringuitos",
      distanceLabel: { en: "7 min walk", es: "7 min a pie" },
      description: {
        en: "Casual beachfront spots right on the reservoir for cold drinks, paella, and sunset snacks during spring and summer.",
        es: "Chiringuitos a pie de playa en el embalse para tomar algo frío, arroz o picoteo al atardecer en primavera y verano.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Chiringuito+Virgen+de+la+Nueva+Pantano+de+San+Juan",
      enabled: true,
    },
    {
      id: "mercadona-smv",
      category: "groceries",
      name: "Mercadona & Supermarkets (San Martín de Valdeiglesias)",
      distanceLabel: { en: "10 min drive", es: "10 min en coche" },
      description: {
        en: "Full supermarket for weekly food shops, fresh fish/meat, ice, and BBQ supplies — plus local bakeries and butchers in town.",
        es: "Supermercado completo para compras grandes, carne y pescado fresco, hielo y barbacoa, además de panaderías locales en el pueblo.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Mercadona+San+Martin+de+Valdeiglesias",
      enabled: true,
    },
    {
      id: "pharmacy-health-smv",
      category: "groceries",
      name: "Farmacia & Centro de Salud (SMV)",
      distanceLabel: { en: "10 min drive", es: "10 min en coche" },
      description: {
        en: "Local pharmacies and 24-hour primary medical center in San Martín de Valdeiglesias town center.",
        es: "Farmacias locales y Centro de Salud con atención continuada en el centro de San Martín de Valdeiglesias.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Centro+de+Salud+San+Martin+de+Valdeiglesias",
      enabled: true,
    },
    {
      id: "monasterio-pelayos",
      category: "daytrips",
      name: "Monasterio de Santa María la Real de Valdeiglesias",
      distanceLabel: { en: "12 min drive", es: "12 min en coche" },
      description: {
        en: "Atmospheric 12th-century Cistercian abbey ruins nestled in Pelayos de la Presa — stunning photography and weekend guided visits.",
        es: "Impresionante monasterio cisterciense del siglo XII en Pelayos de la Presa, ideal para pasear y hacer visitas guiadas.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Monasterio+Santa+Maria+la+Real+de+Valdeiglesias+Pelayos+de+la+Presa",
      enabled: true,
    },
    {
      id: "sierra-oeste-wineries",
      category: "daytrips",
      name: "DO Vinos de Madrid — Garnacha Wineries",
      distanceLabel: { en: "10–15 min drive", es: "10–15 min en coche" },
      description: {
        en: "San Martín de Valdeiglesias is famous for high-altitude old-vine Garnacha & Albillo Real — book a tasting at historic local bodegas.",
        es: "La subzona de San Martín de Valdeiglesias destaca por sus vinos de Garnacha y Albillo Real; reserva una cata en las bodegas locales.",
      },
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=Bodegas+San+Martin+de+Valdeiglesias",
      enabled: true,
    },
  ],
  checkoutChecklist: [
    {
      id: "dishwasher",
      label: {
        en: "Load & start the dishwasher (no need to wait for it to finish)",
        es: "Coloca los platos y pon en marcha el lavavajillas (no hace falta esperar a que termine)",
      },
      enabled: true,
    },
    {
      id: "rubbish",
      label: {
        en: "Drop bagged rubbish & recycling in the municipal contenedores",
        es: "Deposita las bolsas de basura y reciclaje en los contenedores municipales",
      },
      enabled: true,
    },
    {
      id: "ac-lights",
      label: {
        en: "Switch off all A/C units, ceiling fans, and indoor/outdoor lights",
        es: "Apaga todos los aires acondicionados, ventiladores y luces interiores/exteriores",
      },
      enabled: true,
    },
    {
      id: "fireplace-cold",
      label: {
        en: "Confirm the wood-burning fireplace is completely cold with the door closed",
        es: "Comprueba que la chimenea de leña esté totalmente apagada y con la puerta cerrada",
      },
      enabled: true,
    },
    {
      id: "windows-doors",
      label: {
        en: "Close and lock all windows, terrace doors, and semisótano sliding doors",
        es: "Cierra con seguro todas las ventanas y puertas correderas de terraza y piscina",
      },
      enabled: true,
    },
    {
      id: "keys-handover",
      label: {
        en: "Hand over keys to our local manager by 11:00 (no need to strip beds!)",
        es: "Entrega las llaves a nuestra persona de contacto antes de las 11:00 (¡no hace falta quitar sábanas!)",
      },
      enabled: true,
    },
  ],
  emergencyContacts: [
    {
      id: "eu-112",
      label: { en: "General Emergency (Police / Fire / Ambulance)", es: "Emergencias Generales (Policía / Bomberos / Ambulancia)" },
      number: "112",
      note: { en: "24/7 English & Spanish dispatch across Spain", es: "Atención 24h en toda España" },
    },
    {
      id: "guardia-civil",
      label: { en: "Guardia Civil (Local Rural Police)", es: "Guardia Civil" },
      number: "062",
      note: { en: "San Martín de Valdeiglesias / Sierra Oeste", es: "San Martín de Valdeiglesias / Sierra Oeste" },
    },
    {
      id: "centro-salud",
      label: { en: "Centro de Salud San Martín de Valdeiglesias", es: "Centro de Salud San Martín de Valdeiglesias" },
      number: "+34 918 61 23 11",
      note: { en: "Nearest medical clinic (~10 min drive)", es: "Centro médico más cercano (~10 min en coche)" },
    },
  ],
  updatedAt: "2026-12-06T11:00:00.000Z",
  updatedBy: "system-default",
};
