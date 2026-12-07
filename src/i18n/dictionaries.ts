import type { Locale, PhotoCategory } from "@/types/booking";

export interface BedroomSpec {
  id: string;
  name: string;
  level: string;
  beds: string;
  details: string;
  photoNumber: number;
}

export interface AmenityGroup {
  id: string;
  title: string;
  description: string;
  items: string[];
}

export interface LocationHighlight {
  id: string;
  distance: string;
  title: string;
  description: string;
}

export interface ReviewHighlight {
  id: string;
  guestName: string;
  stayLabel: string;
  rating: number;
  quote: string;
}

export interface HouseRuleItem {
  id: string;
  title: string;
  detail: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface Dictionary {
  locale: Locale;
  meta: {
    siteName: string;
    title: string;
    description: string;
    vutCode: string;
    vutFull: string;
    addressShort: string;
    addressFull: string;
  };
  nav: {
    space: string;
    gallery: string;
    amenities: string;
    location: string;
    reviews: string;
    rules: string;
    bookNow: string;
    askQuestion: string;
    menuOpen: string;
    menuClose: string;
    languageLabel: string;
    currencyLabel: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    directBadge: string;
    ctaBook: string;
    ctaGallery: string;
    scrollHint: string;
    stats: {
      guests: string;
      bedrooms: string;
      beds: string;
      bathrooms: string;
      pool: string;
      trails: string;
      beaches: string;
      madrid: string;
    };
  };
  gallery: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAll: string;
    showLess: string;
    photoCountLabel: string;
    categories: Record<PhotoCategory | "all", string>;
    lightbox: {
      close: string;
      previous: string;
      next: string;
      keyboardHint: string;
    };
  };
  space: {
    eyebrow: string;
    title: string;
    lead: string;
    editorialBody: string;
    highlights: Array<{ label: string; value: string }>;
    levelsTitle: string;
    levels: {
      plantaBaja: {
        badge: string;
        title: string;
        summary: string;
      };
      semisotano: {
        badge: string;
        title: string;
        summary: string;
      };
    };
    sleepingTitle: string;
    sleepingSubtitle: string;
    bedrooms: BedroomSpec[];
  };
  booking: {
    eyebrow: string;
    title: string;
    saveBadge: string;
    bestRateNote: string;
    perNight: string;
    nightSingular: string;
    nightPlural: string;
    guestSingular: string;
    guestPlural: string;
    checkInLabel: string;
    checkOutLabel: string;
    selectDate: string;
    guestsLabel: string;
    maxGuestsHint: string;
    clearDates: string;
    calendarLegend: {
      available: string;
      selected: string;
      unavailable: string;
    };
    calendarSyncNote: string;
    minStayNotice: string;
    breakdown: {
      accommodation: string;
      weeklyDiscount: string;
      extraGuests: string;
      cleaningFee: string;
      stayTotal: string;
      airbnbComparison: string;
      savingsCallout: string;
      depositLabel: string;
      depositExplainer: string;
      totalDueNow: string;
      ivaExemptNote: string;
      currencyReferenceNote: string;
    };
    cancellationPill: string;
    guestForm: {
      title: string;
      fullName: string;
      email: string;
      phone: string;
      notes: string;
      notesPlaceholder: string;
    };
    houseRulesCheckbox: string;
    paymentMethodsNote: string;
    demoBanner: {
      title: string;
      body: string;
    };
    ctaReserve: string;
    ctaLoading: string;
    ctaSelectDates: string;
    askQuestionCta: string;
    errors: {
      selectDates: string;
      unavailableDates: string;
      minNights: string;
      missingFields: string;
      acceptHouseRules: string;
      generic: string;
    };
  };
  amenities: {
    eyebrow: string;
    title: string;
    subtitle: string;
    badge: string;
    groups: AmenityGroup[];
  };
  location: {
    eyebrow: string;
    title: string;
    subtitle: string;
    openMaps: string;
    highlights: LocationHighlight[];
    gettingHereTitle: string;
    gettingHereBody: string;
    exactLocationNote: string;
  };
  reviews: {
    eyebrow: string;
    title: string;
    ratingValue: string;
    reviewCountText: string;
    hostMetrics: string;
    airbnbLinkText: string;
    highlights: ReviewHighlight[];
  };
  rules: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: HouseRuleItem[];
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: FaqItem[];
  };
  hosts: {
    eyebrow: string;
    title: string;
    names: string;
    role: string;
    bio: string;
    localSupportNote: string;
    responseBadge: string;
    contactCta: string;
  };
  inquiry: {
    triggerButton: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    checkInLabel: string;
    checkOutLabel: string;
    guestsLabel: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitButton: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    closeButton: string;
    errorMessage: string;
  };
  whatsapp: {
    label: string;
    ariaLabel: string;
    prefilledMessage: string;
  };
  checkoutStatus: {
    success: {
      badge: string;
      demoBadge: string;
      title: string;
      subtitle: string;
      confirmationCode: string;
      dates: string;
      guests: string;
      stayTotal: string;
      depositHeld: string;
      totalCharged: string;
      depositNote: string;
      nextStepsTitle: string;
      nextSteps: string[];
      sesCta: string;
      backHome: string;
      loading: string;
      notFoundTitle: string;
      notFoundBody: string;
    };
    cancel: {
      badge: string;
      title: string;
      subtitle: string;
      holdReleased: string;
      tryAgainCta: string;
      askQuestionCta: string;
      backHome: string;
    };
  };
  sesCheckin: {
    eyebrow: string;
    title: string;
    subtitle: string;
    legalNotice: string;
    lookupTitle: string;
    confirmationCodeLabel: string;
    emailLabel: string;
    lookupButton: string;
    lookingUp: string;
    bookingFoundTitle: string;
    guestSectionTitle: string;
    addGuestButton: string;
    removeGuestButton: string;
    fields: {
      fullName: string;
      firstSurname: string;
      secondSurname: string;
      documentType: string;
      documentNumber: string;
      documentSupportNumber: string;
      documentIssueDate: string;
      dateOfBirth: string;
      nationality: string;
      sex: string;
      address: string;
      postalCode: string;
      city: string;
      country: string;
      email: string;
      phone: string;
      relationshipToMinors: string;
    };
    documentTypes: {
      DNI: string;
      NIE: string;
      PASSPORT: string;
    };
    sexOptions: {
      M: string;
      F: string;
      O: string;
    };
    submitButton: string;
    submitting: string;
    alreadyCompletedTitle: string;
    alreadyCompletedBody: string;
    successTitle: string;
    successBody: string;
    privacyNote: string;
    backHome: string;
  };
  legal: {
    footerTagline: string;
    vutBadge: string;
    links: {
      avisoLegal: string;
      privacy: string;
      cancellation: string;
      sesCheckin: string;
      admin: string;
    };
    avisoLegal: {
      title: string;
      ownerLine: string;
      addressLine: string;
      licenseLine: string;
      lssiBody: string;
      ivaBody: string;
    };
    privacy: {
      title: string;
      controller: string;
      purposes: string;
      sesCompliance: string;
      retentionAndRights: string;
    };
    cancellation: {
      title: string;
      freeWindow: string;
      lateCancellation: string;
      depositPolicy: string;
    };
    closeModal: string;
  };
  admin: {
    title: string;
    subtitle: string;
    signInTitle: string;
    signInSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    signInButton: string;
    signingIn: string;
    signOutButton: string;
    invalidCredentials: string;
    tabs: {
      bookings: string;
      pricing: string;
      calendar: string;
      inquiries: string;
    };
    bookings: {
      title: string;
      empty: string;
      refundDeposit: string;
      refunding: string;
      depositRefunded: string;
      sesDone: string;
      sesPending: string;
      exportSes: string;
      statusLabels: {
        PENDING_HOLD: string;
        CONFIRMED: string;
        CANCELLED: string;
        EXPIRED: string;
      };
      depositLabels: {
        PENDING: string;
        HELD_UPFRONT: string;
        REFUNDED: string;
        PARTIALLY_CAPTURED: string;
      };
    };
    pricing: {
      title: string;
      subtitle: string;
      directDiscountPct: string;
      midweekRef: string;
      weekendRef: string;
      highSeasonRef: string;
      midweekFloor: string;
      weekendFloor: string;
      highSeasonFloor: string;
      cleaningFee: string;
      securityDeposit: string;
      extraGuestFee: string;
      weeklyDiscountPct: string;
      minNightsMidweek: string;
      minNightsWeekend: string;
      minNightsHighSeason: string;
      saveButton: string;
      saving: string;
      savedSuccess: string;
      syncAirbnbButton: string;
      syncing: string;
      lastSyncLabel: string;
    };
    calendar: {
      title: string;
      icalExportTitle: string;
      copyUrl: string;
      copied: string;
      airbnbSyncTitle: string;
      configured: string;
      notConfigured: string;
      addBlockTitle: string;
      startDate: string;
      endDate: string;
      reason: string;
      reasonPlaceholder: string;
      addBlockButton: string;
      deleteBlock: string;
      existingBlocksTitle: string;
      noBlocks: string;
    };
    inquiries: {
      title: string;
      empty: string;
      statusNew: string;
      statusReplied: string;
    };
  };
}

export const dictionaries: Record<Locale, Dictionary> = {
  en: {
    locale: "en",
    meta: {
      siteName: "Casa del Pantano",
      title: "Casa del Pantano — Designer House with Saltwater Pool in a Pine Forest | Embalse de San Juan",
      description:
        "Book Casa del Pantano directly and save 10% vs Airbnb. Nordic-Mediterranean 5-bedroom retreat for up to 14 guests with elevated saltwater pool, 4 min from pine trails and 7 min from Embalse de San Juan beaches (VUT VT-15396).",
      vutCode: "VT-15396",
      vutFull: "Registered Tourist Dwelling · Comunidad de Madrid VUT VT-15396",
      addressShort: "San Martín de Valdeiglesias, Madrid",
      addressFull:
        "Urb. Costa de Madrid (Virgen de la Nueva), San Martín de Valdeiglesias, Madrid",
    },
    nav: {
      space: "The House",
      gallery: "Gallery",
      amenities: "Amenities",
      location: "Location",
      reviews: "Reviews",
      rules: "House Rules",
      bookNow: "Check Dates",
      askQuestion: "Ask a Question",
      menuOpen: "Open menu",
      menuClose: "Close menu",
      languageLabel: "Language",
      currencyLabel: "Currency",
    },
    hero: {
      eyebrow: "Nordic-Mediterranean Pine Forest Retreat · Madrid",
      title: "Casa del Pantano",
      subtitle:
        "A serene, architect-renovated five-bedroom sanctuary with soaring timber ceilings, an elevated white saltwater pool tucked among the pines, and the beaches of Embalse de San Juan just a 7-minute stroll away.",
      directBadge: "Book Direct · Save 10% vs Airbnb",
      ctaBook: "Check Availability",
      ctaGallery: "Explore All 44 Photos",
      scrollHint: "Discover the retreat",
      stats: {
        guests: "Up to 14 Guests",
        bedrooms: "5 Bedrooms",
        beds: "10 Beds",
        bathrooms: "3 Bathrooms",
        pool: "Elevated Saltwater Pool",
        trails: "4 min to Pine Trails",
        beaches: "7 min to Reservoir Beaches",
        madrid: "55 min from Madrid",
      },
    },
    gallery: {
      eyebrow: "Visual Tour",
      title: "Light, Pine & Mediterranean Calm",
      subtitle:
        "Browse all 44 professional photographs across the two levels, elevated saltwater pool, shaded pergola, and surrounding reservoir landscapes.",
      viewAll: "View all 44 photos",
      showLess: "Show curated highlights",
      photoCountLabel: "photos",
      categories: {
        all: "All Photos",
        exterior: "Exterior & Views",
        living: "Living & Dining",
        bedrooms: "Bedrooms",
        bathrooms: "Bathrooms",
        "pool-garden": "Pool & Garden",
      },
      lightbox: {
        close: "Close gallery",
        previous: "Previous photo",
        next: "Next photo",
        keyboardHint: "Use arrow keys to navigate · Esc to close",
      },
    },
    space: {
      eyebrow: "The Architecture & Space",
      title: "Infinite Timber Ceilings & Indoor-Outdoor Living",
      lead: "Wake to birdsong and the scent of sun-warmed Mediterranean pines — just 10 minutes off the scenic road skirting the Embalse de San Juan.",
      editorialBody:
        "Freshly reimagined in 2025–2026, Casa del Pantano blends Nordic minimalism with warm cottagecore textures across 193 m² of bright living space and a private 1,087 m² terraced pine plot. Upstairs, a sweeping open-plan living room gathers around a freestanding black wood-burning stove and opens directly onto a timber deck in the treetops. Below, the newly created pool level flows effortlessly from two garden suites into a sheltered BBQ room, a shaded pergola dining table, a sunken lounge pit, and the elevated white saltwater pool.",
      highlights: [
        { label: "Private Plot", value: "1,087 m² Pine Garden" },
        { label: "Interior Living", value: "193 m² · 2 Levels" },
        { label: "Swimming Pool", value: "Elevated Saltwater + Shallow Shelf" },
        { label: "Connectivity", value: "Starlink 100 Mbps Wi-Fi" },
      ],
      levelsTitle: "Two Distinct, Sun-Filled Levels",
      levels: {
        plantaBaja: {
          badge: "Main Level · Planta Baja",
          title: "Lofty Living Room, Wood Stove & Treetop Terrace",
          summary:
            "Split-level entrance foyer, sweeping open-plan living-dining room with pitched timber ceilings, freestanding black wood stove, bright open kitchen, elevated wooden dining terrace, Bedrooms 1–3, and 2 full bathrooms.",
        },
        semisotano: {
          badge: "Pool & Garden Level · Semisótano",
          title: "Poolside Suites, Kids' Bunk Room & Outdoor Entertaining",
          summary:
            "Newly renovated lower level featuring the poolside guest double suite (Bedroom 4), custom kids' bunk room (Bedroom 5), stone-vanity double bathroom, laundry room with LG washer/dryer, indoor-outdoor BBQ room, pergola dining, sunken lounge, and elevated saltwater pool.",
        },
      },
      sleepingTitle: "Where You’ll Sleep",
      sleepingSubtitle:
        "5 thoughtfully styled bedrooms and 10 beds (2 doubles, 2 day-beds, and 6 single bunks) designed for multi-generational families and groups of up to 14 guests.",
      bedrooms: [
        {
          id: "bedroom-1",
          name: "Bedroom 1 — Primary Suite",
          level: "Main Level (Planta Baja)",
          beds: "1 Double bed",
          details:
            "Pitched timber ceiling, natural jute rug, clerestory daylight, built-in wardrobes, and private ensuite bathroom with full bathtub.",
          photoNumber: 25,
        },
        {
          id: "bedroom-2",
          name: "Bedroom 2 — Pine Day-Bed Room",
          level: "Main Level (Planta Baja)",
          beds: "1 Day-bed (sleeps 2)",
          details:
            "Crisp white extendable day-bed opening to a comfortable double sleeping space, wall-mounted split A/C, high pitched wood ceiling, and peaceful pine outlook.",
          photoNumber: 19,
        },
        {
          id: "bedroom-3",
          name: "Bedroom 3 — Striped Garden Room",
          level: "Main Level (Planta Baja)",
          beds: "1 Day-bed (sleeps 2)",
          details:
            "Extendable day-bed dressed in bright coastal blue-and-white textiles, lofty wood-paneled ceiling, central radiator heating, and abundant natural light.",
          photoNumber: 5,
        },
        {
          id: "bedroom-4",
          name: "Bedroom 4 — Poolside Double Suite",
          level: "Pool Level (Semisótano)",
          beds: "1 Double bed",
          details:
            "Newly renovated sanctuary with warm timber headboard, quiet ceiling fan, and wide sliding glass doors opening straight to the pool patio.",
          photoNumber: 38,
        },
        {
          id: "bedroom-5",
          name: "Bedroom 5 — Custom Kids' Bunk Room",
          level: "Pool Level (Semisótano)",
          beds: "6 Single bunk beds",
          details:
            "Playful, light-filled room with two custom white wooden triple-bunk units (6 single bunks), soft jute rug, built-in storage, and whisper-quiet ceiling fan.",
          photoNumber: 45,
        },
      ],
    },
    booking: {
      eyebrow: "Direct Reservation",
      title: "Reserve Your Stay",
      saveBadge: "Save 10% vs Airbnb",
      bestRateNote: "Direct booking rate — zero platform service fees",
      perNight: "/ night",
      nightSingular: "night",
      nightPlural: "nights",
      guestSingular: "guest",
      guestPlural: "guests",
      checkInLabel: "Check-in",
      checkOutLabel: "Check-out",
      selectDate: "Select date",
      guestsLabel: "Guests",
      maxGuestsHint: "Max 14 guests · Infants welcome (full baby kit included)",
      clearDates: "Clear dates",
      calendarLegend: {
        available: "Available",
        selected: "Your stay",
        unavailable: "Booked",
      },
      calendarSyncNote: "Live two-way availability synced with Airbnb",
      minStayNotice: "Minimum stay: {nights} nights for the selected dates",
      breakdown: {
        accommodation: "Direct accommodation ({nights})",
        weeklyDiscount: "Weekly stay discount",
        extraGuests: "Additional guests ({count})",
        cleaningFee: "Final cleaning & linens",
        stayTotal: "Stay total",
        airbnbComparison: "Estimated Airbnb total",
        savingsCallout: "You save {amount} by booking direct",
        depositLabel: "Refundable security deposit",
        depositExplainer:
          "Charged upfront with your reservation and refunded automatically to your payment method within 48 hours of checkout (subject to standard property check).",
        totalDueNow: "Total due now",
        ivaExemptNote: "Private residential VUT stay — IVA exempt (Art. 20.Uno.23º LIVA)",
        currencyReferenceNote:
          "Shown in {currency} using daily ECB reference rates; final payment is processed in EUR.",
      },
      cancellationPill: "Free cancellation up to 5 days before check-in",
      guestForm: {
        title: "Primary Guest Details",
        fullName: "Full name",
        email: "Email address",
        phone: "Mobile / WhatsApp number",
        notes: "Arrival notes or special requests (optional)",
        notesPlaceholder: "Estimated arrival time, baby cot setup, pets request...",
      },
      houseRulesCheckbox:
        "I have read and accept the House Rules (check-in 15:00, check-out 11:00, no parties, quiet hours 23:00–08:00), the 5-day free cancellation policy, the €100 refundable security deposit, and the exterior main-door security camera disclosure.",
      paymentMethodsNote:
        "Encrypted Stripe Checkout — Cards, Apple Pay, Google Pay & Bizum supported.",
      demoBanner: {
        title: "Interactive Demo Checkout Active",
        body: "Live Stripe keys are not enabled in this preview environment. Clicking Reserve Direct simulates instant payment confirmation so you can experience the full booking and SES.Hospedajes check-in flow without any charge.",
      },
      ctaReserve: "Reserve Direct",
      ctaLoading: "Preparing secure checkout...",
      ctaSelectDates: "Select dates to see price",
      askQuestionCta: "Have a question before booking?",
      errors: {
        selectDates: "Please select check-in and check-out dates.",
        unavailableDates: "Some selected dates are no longer available. Please choose different dates.",
        minNights: "This stay requires a minimum of {nights} nights.",
        missingFields: "Please enter your full name, email address, and phone number.",
        acceptHouseRules: "Please confirm you accept the house rules and booking policies.",
        generic: "We couldn't complete your request right now. Please try again or message us directly.",
      },
    },
    amenities: {
      eyebrow: "Thoughtful Comforts",
      title: "Everything You Need for Effortless Pine-Forest Living",
      subtitle:
        "Over 53 curated amenities designed for multi-family summer getaways, cozy winter firesides, and seamless remote-work weeks.",
      badge: "53+ Curated Amenities",
      groups: [
        {
          id: "pool",
          title: "Saltwater Pool & Sun Deck",
          description: "Elevated among the pine canopy for total privacy and sunlit lounging.",
          items: [
            "Elevated white saltwater swimming pool",
            "Shallow sun shelf ideal for children & lounging",
            "Sun-drenched concrete deck & Acapulco chairs",
            "Refreshing outdoor pool shower",
            "Pool towels & parasols",
          ],
        },
        {
          id: "outdoor",
          title: "Outdoor Pergola, Sunken Lounge & BBQ",
          description: "Layered Mediterranean terraces built for long al-fresco lunches.",
          items: [
            "Shaded wooden pergola with long dining table",
            "Sunken built-in garden lounge pit with parasol",
            "Sheltered indoor-outdoor BBQ room (cuarto barbacoa)",
            "Upper timber deck terrace with treetop dining",
            "Terraced lavender & rosemary gardens",
          ],
        },
        {
          id: "climate",
          title: "Wood Stove, A/C & Year-Round Comfort",
          description: "Crisp cooling in July; crackling wood fires in November.",
          items: [
            "Freestanding black wood-burning stove in living room",
            "Wall-mounted split A/C units on main level",
            "Central radiator heating throughout",
            "Whisper-quiet ceiling fans in pool-level bedrooms",
            "Double-glazed thermal-break glazing",
          ],
        },
        {
          id: "wifi",
          title: "Starlink 100 Mbps Wi-Fi & Workspace",
          description: "Work smoothly from the pine forest without dropping a video call.",
          items: [
            "Starlink high-speed satellite Wi-Fi (100 Mbps)",
            "Dedicated remote-work space",
            "Strong coverage across indoor & terrace areas",
            "Abundant natural daylight for creative retreats",
          ],
        },
        {
          id: "family",
          title: "Complete Baby & Family Kit",
          description: "Pack light — we've set the house up for families with little ones.",
          items: [
            "Standard wooden cot & portable travel cot",
            "High chair & baby bath",
            "Children's tableware, cups & cutlery",
            "Kids' books, board games & toys",
            "Dedicated custom bunk bedroom",
          ],
        },
        {
          id: "fun-kitchen",
          title: "Table Tennis, Kitchen & Laundry",
          description: "Fully outfitted for effortless group cooking and sunny afternoons.",
          items: [
            "Table tennis (ping-pong) table",
            "Full kitchen with dishwasher, oven & open pantry",
            "Stacked LG washer & tumble dryer in laundry room",
            "Coffee makers, glassware & large group cookware",
          ],
        },
        {
          id: "parking",
          title: "Private Parking & Warm Arrival",
          description: "Stress-free arrival in a quiet residential pine enclave.",
          items: [
            "Private red sliding driveway gate",
            "Free on-premises driveway & street parking",
            "Personal local greeting & key handover",
            "Luggage drop-off available on request",
          ],
        },
        {
          id: "safety",
          title: "Safety & Exterior Camera Transparency",
          description: "Licensed, insured, and completely transparent about property security.",
          items: [
            "Official Madrid Tourist License VUT VT-15396",
            "Securitas Direct exterior cameras covering the main entrance door only (multiple angles)",
            "Zero cameras inside the house or pool/garden leisure areas",
            "Smoke & carbon monoxide detectors + first-aid kit",
          ],
        },
      ],
    },
    location: {
      eyebrow: "San Martín de Valdeiglesias · Madrid",
      title: "Between the Pine Forest & Embalse de San Juan",
      subtitle:
        "Tucked inside the quiet Costa de Madrid (Virgen de la Nueva) residential pine enclave — less than an hour west of Madrid yet a world away.",
      openMaps: "Open area in Google Maps",
      highlights: [
        {
          id: "trails",
          distance: "4 min walk",
          title: "Fragrant Pine Forest Trails",
          description:
            "Step straight out of the red gate onto quiet shaded trails winding through Mediterranean stone pines.",
        },
        {
          id: "beaches",
          distance: "7 min walk",
          title: "Pantano de San Juan Beaches",
          description:
            "Madrid's only navigable reservoir — swim in calm coves, rent kayaks or paddleboards, or unwind at lakeside chiringuitos.",
        },
        {
          id: "madrid",
          distance: "55 min drive",
          title: "Effortless Escape from Madrid",
          description:
            "Direct scenic drive along the M-501 ('Carretera de los Pantanos'), making weekend getaways effortless.",
        },
        {
          id: "local",
          distance: "10 min drive",
          title: "Virgen de la Nueva & Sierra Oeste",
          description:
            "Explore Blue Flag reservoir beaches, medieval Castillo de la Coracera, Bosque Encantado, and DO Vinos de Madrid bodegas.",
        },
      ],
      gettingHereTitle: "Getting Here",
      gettingHereBody:
        "Located in Urbanización Costa de Madrid (Virgen de la Nueva), San Martín de Valdeiglesias — the exact street address and arrival directions are shared immediately upon booking confirmation. A car is recommended for groceries and exploring the Sierra Oeste; private on-site parking sits behind our signature red sliding gate.",
      exactLocationNote: "Exact gate instructions & local welcome details are shared upon confirmation.",
    },
    reviews: {
      eyebrow: "Guest Impressions",
      title: "Loved by Families & Groups",
      ratingValue: "4.71",
      reviewCountText: "4.71 ★ across 7 verified Airbnb reviews",
      hostMetrics: "Hosted by Clara & Patrick · 100% response rate · Replies in under 1 hour",
      airbnbLinkText: "View verified Airbnb listing",
      highlights: [
        {
          id: "rev-1",
          guestName: "Giovanna",
          stayLabel: "October 2026 · Verified Airbnb Stay",
          rating: 5,
          quote:
            "We loved staying at Clara's place. It's just like the pictures, in a quiet area, walkable distance to the Pantano de San Juan. The house itself is gorgeous and fits large groups — well-equipped kitchen, gorgeous fireplace, BBQ area downstairs, and a beautiful pool. Clara and Maria were super attentive. We would definitely recommend this place and would for sure come back!",
        },
        {
          id: "rev-2",
          guestName: "Diego",
          stayLabel: "November 2026 · Verified Airbnb Stay",
          rating: 5,
          quote:
            "A very comfortable house decorated with great taste and located in a gorgeous, peaceful spot. Highly recommended for a getaway with friends and family.",
        },
        {
          id: "rev-3",
          guestName: "Victoria",
          stayLabel: "September 2026 · Verified Airbnb Stay",
          rating: 5,
          quote:
            "The house is lovely and comfortable, with every amenity and every detail thoughtfully considered. Clara was wonderfully attentive and always available to help. We would come back without hesitation!",
        },
      ],
    },
    rules: {
      eyebrow: "Good to Know",
      title: "House Rules & Policies",
      subtitle:
        "Clear, fair guidelines designed to preserve the tranquility of our pine-forest neighborhood and keep every stay effortless.",
      items: [
        {
          id: "checkin",
          title: "Check-in from 15:00",
          detail: "Personal welcome & key handover by our local property manager. Flexible luggage drop-off available on request.",
        },
        {
          id: "checkout",
          title: "Check-out by 11:00",
          detail: "Allows our local housekeeping and pool teams to prepare the house impeccably for arriving guests.",
        },
        {
          id: "parties",
          title: "No parties or events",
          detail: "Casa del Pantano is a peaceful family retreat in a residential pine urbanization — loud parties and unregistered visitors are not permitted.",
        },
        {
          id: "quiet",
          title: "Quiet hours: 23:00 – 08:00",
          detail: "Please lower outdoor voices and music after 23:00 out of respect for neighbors and the surrounding forest.",
        },
        {
          id: "smoking",
          title: "No indoor smoking",
          detail: "Smoking is strictly prohibited indoors. If smoking outdoors, please extinguish cigarettes completely due to pine-forest wildfire care.",
        },
        {
          id: "pets",
          title: "Pets on request",
          detail: "Well-behaved dogs may be welcomed with prior approval — please message us before booking.",
        },
        {
          id: "cameras",
          title: "Exterior main-door security cameras",
          detail: "For property security, Securitas Direct cameras monitor the exterior main entrance door from multiple angles. There are zero cameras inside the house or in the pool/garden leisure zones.",
        },
        {
          id: "cancellation",
          title: "5-day free cancellation & €100 refundable deposit",
          detail: "Cancel free of charge up to 5 days before check-in. A €100 security deposit is collected upfront and refunded within 48 hours of checkout.",
        },
      ],
    },
    faq: {
      eyebrow: "Frequently Asked Questions",
      title: "Everything You Need to Know",
      subtitle:
        "Clear answers on direct booking savings, the refundable deposit, pool & amenities, and arriving from Madrid.",
      items: [
        {
          id: "direct-savings",
          question: "Why is booking directly here 10% cheaper than Airbnb?",
          answer:
            "When you book directly with us, neither you nor we pay third-party platform service fees. Our pricing engine automatically pegs direct rates 10% below our Airbnb reference rates — with the exact same instant confirmation, live two-way calendar sync, and free 5-day cancellation.",
        },
        {
          id: "security-deposit",
          question: "How does the €100 refundable security deposit work?",
          answer:
            "A €100 refundable security deposit is included as a transparent line item at Stripe Checkout so Apple Pay, Google Pay, Cards, and Bizum all work seamlessly without temporary card-hold expirations. Provided there is no damage, we trigger a full €100 refund to your original payment method within 48 hours of checkout.",
        },
        {
          id: "exact-address",
          question: "When do we receive the exact street address and check-in details?",
          answer:
            "For neighborhood privacy, we show the general Urbanización Costa de Madrid (Virgen de la Nueva) area publicly. As soon as your booking is confirmed, the exact street address, driving directions, and personal arrival coordination with our local property manager appear on your confirmation page and email.",
        },
        {
          id: "pool-season",
          question: "Is the elevated saltwater pool heated or open year-round?",
          answer:
            "Our elevated white saltwater pool (with a shallow sun shelf) is a natural unheated outdoor pool maintained year-round by our local pool specialist. Swimming is warmest from late May through September, while brave guests also enjoy refreshing dips in spring and autumn!",
        },
        {
          id: "unplug-amenities",
          question: "What is included for families, babies, and remote work — is there a TV?",
          answer:
            "The house is designed for unplugging together in nature, so there is intentionally no TV or microwave. You do have fast Starlink Wi-Fi (~100 Mbps) and a dedicated workspace for remote work, a full kitchen (oven, induction hob, dishwasher, coffee makers), table tennis, a custom 6-bunk kids' room, and a complete baby kit (wooden cot, travel cot, high chair, baby bath, kids' tableware & toys).",
        },
        {
          id: "getting-there",
          question: "How far is Casa del Pantano from Madrid, and do we need a car?",
          answer:
            "We are about 55 minutes west of central Madrid via the M-501. Pine-forest trails start 4 minutes on foot and the Embalse de San Juan beaches are a 7-minute walk, while San Martín de Valdeiglesias (supermarkets and great local restaurants) is ~10–15 minutes by car — so we recommend bringing a car, with free private parking behind our sliding gate.",
        },
        {
          id: "cancellation-policy",
          question: "What is your cancellation policy and can we bring a dog?",
          answer:
            "Direct bookings include free full cancellation up to 5 days before check-in (15:00 Madrid time). Well-behaved pets are considered on request — just send us a quick message before booking via 'Ask a Question' or WhatsApp.",
        },
      ],
    },
    hosts: {
      eyebrow: "Your Hosts",
      title: "Personally Hosted by Clara & Patrick",
      names: "Clara & Patrick",
      role: "Owners & Super-Responsive Direct Hosts",
      bio: "We fell in love with this pine-shaded plot above the Embalse de San Juan and spent 2025–2026 renovating it with architect Malu de Miguel into our family's Nordic-Mediterranean retreat. When we aren't enjoying it ourselves, we love sharing it directly with respectful families and groups of friends.",
      localSupportNote:
        "Our trusted local property manager and dedicated pool team in San Martín de Valdeiglesias personally welcome you at arrival and stay on hand throughout your stay.",
      responseBadge: "100% response rate · Typically replies in < 1 hr",
      contactCta: "Message Clara & Patrick",
    },
    inquiry: {
      triggerButton: "Ask a Question",
      title: "Ask Clara & Patrick",
      subtitle:
        "Questions about dates, family setup, pets, or local recommendations around Embalse de San Juan? We reply personally within an hour.",
      nameLabel: "Your name",
      emailLabel: "Email address",
      phoneLabel: "Phone / WhatsApp (optional)",
      checkInLabel: "Preferred check-in (optional)",
      checkOutLabel: "Preferred check-out (optional)",
      guestsLabel: "Estimated guests",
      messageLabel: "Your message",
      messagePlaceholder: "Tell us about your group and how we can help make your stay special...",
      submitButton: "Send Message",
      submitting: "Sending...",
      successTitle: "Message Received",
      successBody:
        "Thank you! Clara & Patrick have received your note and will reply to your email shortly.",
      closeButton: "Close",
      errorMessage: "Could not send your message. Please check your details and try again.",
    },
    whatsapp: {
      label: "WhatsApp",
      ariaLabel: "Chat with Clara & Patrick on WhatsApp",
      prefilledMessage:
        "Hi Clara & Patrick! I'm interested in booking Casa del Pantano directly and have a quick question.",
    },
    checkoutStatus: {
      success: {
        badge: "Reservation Confirmed",
        demoBadge: "Demo Checkout Reservation (No Real Charge)",
        title: "Welcome to Casa del Pantano",
        subtitle:
          "Your direct stay in the pines is confirmed. We have sent a full confirmation summary to your email address.",
        confirmationCode: "Confirmation Code",
        dates: "Stay Dates",
        guests: "Guests",
        stayTotal: "Stay Total (IVA exempt)",
        depositHeld: "Refundable Security Deposit",
        totalCharged: "Total Paid",
        depositNote:
          "Your €100 refundable security deposit will be returned automatically within 48 hours of checkout.",
        nextStepsTitle: "Your Next Steps",
        nextSteps: [
          "Complete the mandatory Spanish SES.Hospedajes pre-arrival traveler registration (RD 933/2021) using the button below.",
          "48 hours before arrival, we'll share your arrival guide, Wi-Fi details, and coordinate your personal welcome with our local property manager.",
          "Message us anytime via WhatsApp or email if you'd like baby cots set up or local reservoir tips.",
        ],
        sesCta: "Complete Pre-Arrival Check-In (SES.Hospedajes)",
        backHome: "Return to Casa del Pantano",
        loading: "Loading your booking confirmation...",
        notFoundTitle: "Booking Reference Not Found",
        notFoundBody:
          "We couldn't locate that reservation session yet. If you just completed payment, refresh in a few seconds or contact us directly.",
      },
      cancel: {
        badge: "Checkout Cancelled",
        title: "Your Dates Have Not Been Charged",
        subtitle:
          "No payment was processed and the temporary date hold has been released. You can adjust your dates or try again whenever you're ready.",
        holdReleased: "No card charge or deposit was taken.",
        tryAgainCta: "Return to Booking Calendar",
        askQuestionCta: "Ask Us a Question",
        backHome: "Back to Home",
      },
    },
    sesCheckin: {
      eyebrow: "Pre-Arrival Guest Registration · RD 933/2021",
      title: "SES.Hospedajes Online Check-In",
      subtitle:
        "Submit your traveler details securely before arrival so your key handover at Casa del Pantano takes just a moment.",
      legalNotice:
        "Under Spanish Royal Decree 933/2021, all licensed tourist dwellings (VUT VT-15396) must register guest identification data with the Ministry of the Interior's SES.Hospedajes platform before or upon check-in.",
      lookupTitle: "Find Your Reservation",
      confirmationCodeLabel: "Confirmation code (e.g. CDP-2026-XXXX)",
      emailLabel: "Booking email address",
      lookupButton: "Continue to Guest Form",
      lookingUp: "Verifying reservation...",
      bookingFoundTitle: "Reservation Verified",
      guestSectionTitle: "Traveler Details",
      addGuestButton: "+ Add Another Traveler",
      removeGuestButton: "Remove",
      fields: {
        fullName: "First / Given Name",
        firstSurname: "First Surname",
        secondSurname: "Second Surname (optional)",
        documentType: "ID Document Type",
        documentNumber: "Document Number",
        documentSupportNumber: "Support Number (Spanish DNI/NIE only)",
        documentIssueDate: "Document Issue Date",
        dateOfBirth: "Date of Birth",
        nationality: "Nationality (ISO or Country)",
        sex: "Sex",
        address: "Street Address",
        postalCode: "Postal Code",
        city: "City",
        country: "Country of Residence",
        email: "Email Address",
        phone: "Phone Number",
        relationshipToMinors: "Relationship to accompanying minors (if applicable)",
      },
      documentTypes: {
        DNI: "DNI (Spanish National ID)",
        NIE: "NIE (Foreign Resident ID)",
        PASSPORT: "Passport",
      },
      sexOptions: {
        M: "Male",
        F: "Female",
        O: "Other / Prefer not to specify",
      },
      submitButton: "Submit Pre-Arrival Check-In",
      submitting: "Saving traveler registration...",
      alreadyCompletedTitle: "Pre-Arrival Check-In Already Completed",
      alreadyCompletedBody:
        "Thank you! We already have your SES.Hospedajes traveler registration on file for this reservation. Contact us if you need to update a guest.",
      successTitle: "Check-In Registration Saved",
      successBody:
        "Thank you! Your traveler registration for SES.Hospedajes has been received. We look forward to welcoming you to Casa del Pantano.",
      privacyNote:
        "Data is encrypted in transit and stored strictly for mandatory Spanish Ministry of Interior reporting under GDPR & RD 933/2021.",
      backHome: "Back to Casa del Pantano",
    },
    legal: {
      footerTagline:
        "An architect-renovated Nordic-Mediterranean pine forest retreat overlooking the Embalse de San Juan.",
      vutBadge: "Official Tourist Dwelling · Comunidad de Madrid VUT VT-15396",
      links: {
        avisoLegal: "Legal Notice (LSSI-CE)",
        privacy: "Privacy Policy (GDPR)",
        cancellation: "Cancellation & Deposit",
        sesCheckin: "Pre-Arrival Check-In",
        admin: "Host Portal",
      },
      avisoLegal: {
        title: "Legal Notice (Aviso Legal — LSSI-CE)",
        ownerLine:
          "Property Holders: Clara Bauza Casqueiro & Patrick Elliott (Direct Private Tourist Accommodation).",
        addressLine:
          "Property Location: Urb. Costa de Madrid (Virgen de la Nueva), 28680 San Martín de Valdeiglesias, Madrid, Spain (exact street address provided upon booking confirmation).",
        licenseLine:
          "Official Tourist License: Vivienda de Uso Turístico (VUT) No. VT-15396 — Registro de Empresas Turísticas de la Comunidad de Madrid (Decreto 27/2026).",
        lssiBody:
          "In accordance with Spanish Law 34/2002 (LSSI-CE), this website enables direct holiday-rental reservations for Casa del Pantano without intermediary commission markups.",
        ivaBody:
          "Tax Note: Stays at Casa del Pantano consist exclusively of residential holiday accommodation without hotel-industry ancillary services (daily cleaning, catering, or reception) and are therefore exempt from Spanish VAT (IVA) pursuant to Art. 20.Uno.23º of Law 37/1992.",
      },
      privacy: {
        title: "Privacy Policy (RGPD / GDPR & LOPDGDD)",
        controller:
          "Data Controller: Clara Bauza Casqueiro & Patrick Elliott, owners of Casa del Pantano (Urb. Costa de Madrid, 28680 San Martín de Valdeiglesias, Madrid).",
        purposes:
          "Purposes: Processing direct booking requests, Stripe payments and security-deposit refunds, guest communications, and fulfilling mandatory legal obligations.",
        sesCompliance:
          "Legal Obligation (RD 933/2021): Guest identification details submitted via our Pre-Arrival Check-In form are processed solely to comply with Spain's Ministry of Interior SES.Hospedajes traveler registry.",
        retentionAndRights:
          "Retention & Your Rights: Reservation records are retained for statutory fiscal/legal periods (3 years for SES.Hospedajes logs). You may exercise your rights of access, rectification, erasure, objection, restriction, and portability at any time by contacting us directly.",
      },
      cancellation: {
        title: "Cancellation & Security Deposit Policy",
        freeWindow:
          "Free Cancellation (5+ Days): Cancel at least 5 full days before your 15:00 check-in date for a 100% refund of both your stay total and your €100 security deposit.",
        lateCancellation:
          "Within 5 Days of Check-In: Accommodation charges are non-refundable unless the dates are re-booked, while your €100 security deposit is always refunded in full.",
        depositPolicy:
          "€100 Refundable Security Deposit: Collected upfront at checkout alongside your stay total and refunded automatically to your original payment method within 48 hours of checkout, provided the property is left in good order.",
      },
      closeModal: "Close",
    },
    admin: {
      title: "Host Dashboard",
      subtitle: "Manage direct bookings, Airbnb reference pricing, calendar blocks & guest inquiries",
      signInTitle: "Casa del Pantano — Host Portal",
      signInSubtitle: "Sign in with your owner credentials to manage bookings and pricing.",
      emailLabel: "Host email",
      passwordLabel: "Password",
      signInButton: "Sign In",
      signingIn: "Signing in...",
      signOutButton: "Sign Out",
      invalidCredentials: "Invalid email or password.",
      tabs: {
        bookings: "Bookings",
        pricing: "Pricing & Sync",
        calendar: "Calendar & Blocks",
        inquiries: "Inquiries",
      },
      bookings: {
        title: "Direct Reservations",
        empty: "No direct bookings yet.",
        refundDeposit: "Refund €100 Deposit",
        refunding: "Refunding...",
        depositRefunded: "Deposit Refunded",
        sesDone: "SES Check-In Done",
        sesPending: "SES Pending",
        exportSes: "Export SES CSV",
        statusLabels: {
          PENDING_HOLD: "Pending Hold",
          CONFIRMED: "Confirmed",
          CANCELLED: "Cancelled",
          EXPIRED: "Expired",
        },
        depositLabels: {
          PENDING: "Pending",
          HELD_UPFRONT: "Held Upfront (€100)",
          REFUNDED: "Refunded",
          PARTIALLY_CAPTURED: "Partially Captured",
        },
      },
      pricing: {
        title: "Dynamic Direct Pricing Engine",
        subtitle:
          "Direct rates automatically apply your discount against Airbnb reference tiers while enforcing minimum floor rates.",
        directDiscountPct: "Direct Discount vs Airbnb (%)",
        midweekRef: "Airbnb Ref — Midweek (€/night)",
        weekendRef: "Airbnb Ref — Weekend (€/night)",
        highSeasonRef: "Airbnb Ref — High Season (€/night)",
        midweekFloor: "Floor Direct — Midweek (€/night)",
        weekendFloor: "Floor Direct — Weekend (€/night)",
        highSeasonFloor: "Floor Direct — High Season (€/night)",
        cleaningFee: "Cleaning Fee (€)",
        securityDeposit: "Refundable Security Deposit (€)",
        extraGuestFee: "Extra Guest Fee / Night (€)",
        weeklyDiscountPct: "7+ Night Weekly Discount (%)",
        minNightsMidweek: "Min Nights (Midweek)",
        minNightsWeekend: "Min Nights (Weekend)",
        minNightsHighSeason: "Min Nights (High Season)",
        saveButton: "Save Pricing Settings",
        saving: "Saving...",
        savedSuccess: "Pricing configuration saved.",
        syncAirbnbButton: "Run Airbnb Rate Check",
        syncing: "Checking Airbnb...",
        lastSyncLabel: "Last Airbnb check",
      },
      calendar: {
        title: "Two-Way Calendar & Family Blocks",
        icalExportTitle: "Airbnb Import URL (Casa del Pantano iCal Feed)",
        copyUrl: "Copy Feed URL",
        copied: "Copied!",
        airbnbSyncTitle: "Airbnb Inbound iCal Sync",
        configured: "Connected & syncing",
        notConfigured: "Not configured (set AIRBNB_ICAL_URL)",
        addBlockTitle: "Block Dates (Family Use / Maintenance)",
        startDate: "Start date (first blocked night)",
        endDate: "End date (checkout / reopen date)",
        reason: "Reason",
        reasonPlaceholder: "Family holiday, pool servicing, private stay...",
        addBlockButton: "Add Block",
        deleteBlock: "Remove",
        existingBlocksTitle: "Active Owner Blocks",
        noBlocks: "No manual owner blocks currently active.",
      },
      inquiries: {
        title: "Guest Questions & Inquiries",
        empty: "No guest inquiries yet.",
        statusNew: "New",
        statusReplied: "Replied",
      },
    },
  },

  es: {
    locale: "es",
    meta: {
      siteName: "Casa del Pantano",
      title: "Casa del Pantano — Casa de Diseño con Piscina de Agua Salada en Pinar | Pantano de San Juan",
      description:
        "Reserva directo en Casa del Pantano y ahorra un 10% frente a Airbnb. Oasis nórdico-mediterráneo para hasta 14 huéspedes con 5 dormitorios, piscina elevada de agua salada, rutas a 4 min y playas del Pantano de San Juan a 7 min (VUT VT-15396).",
      vutCode: "VT-15396",
      vutFull: "Vivienda de Uso Turístico · Comunidad de Madrid VUT VT-15396",
      addressShort: "San Martín de Valdeiglesias, Madrid",
      addressFull:
        "Urb. Costa de Madrid (Virgen de la Nueva), San Martín de Valdeiglesias, Madrid",
    },
    nav: {
      space: "La Casa",
      gallery: "Galería",
      amenities: "Servicios",
      location: "Ubicación",
      reviews: "Reseñas",
      rules: "Normas",
      bookNow: "Ver Fechas",
      askQuestion: "Consultar",
      menuOpen: "Abrir menú",
      menuClose: "Cerrar menú",
      languageLabel: "Idioma",
      currencyLabel: "Divisa",
    },
    hero: {
      eyebrow: "Oasis Nórdico-Mediterráneo entre Pinares · Madrid",
      title: "Casa del Pantano",
      subtitle:
        "Una casa de diseño recién reformada con techos infinitos de madera, piscina blanca de agua salada sobreelevada entre las copas de los pinos y las playas del Pantano de San Juan a solo 7 minutos caminando.",
      directBadge: "Reserva Directa · Ahorra un 10% frente a Airbnb",
      ctaBook: "Comprobar Disponibilidad",
      ctaGallery: "Explorar las 44 Fotos",
      scrollHint: "Descubre el refugio",
      stats: {
        guests: "Hasta 14 Huéspedes",
        bedrooms: "5 Dormitorios",
        beds: "10 Camas",
        bathrooms: "3 Baños",
        pool: "Piscina Salada Elevada",
        trails: "Rutas a 4 min a pie",
        beaches: "Playas a 7 min a pie",
        madrid: "A 55 min de Madrid",
      },
    },
    gallery: {
      eyebrow: "Recorrido Visual",
      title: "Luz Mediterránea, Pinar y Calma",
      subtitle:
        "Recorre las 44 fotografías profesionales de sus dos plantas, la piscina sobreelevada de agua salada, la pérgola sombreada y el Pantano de San Juan.",
      viewAll: "Ver las 44 fotos",
      showLess: "Ver selección destacada",
      photoCountLabel: "fotos",
      categories: {
        all: "Todas",
        exterior: "Exterior y Vistas",
        living: "Salón y Comedor",
        bedrooms: "Dormitorios",
        bathrooms: "Baños",
        "pool-garden": "Piscina y Jardín",
      },
      lightbox: {
        close: "Cerrar galería",
        previous: "Foto anterior",
        next: "Foto siguiente",
        keyboardHint: "Usa las flechas del teclado para navegar · Esc para cerrar",
      },
    },
    space: {
      eyebrow: "Arquitectura y Espacios",
      title: "Techos Infinitos de Madera y Vida al Aire Libre",
      lead: "Descubre un oasis nórdico-mediterráneo tras 10 minutos entre pinares y destellos del Pantano de San Juan. Despierta con el trino del cuquillo y el aroma a pino tostado.",
      editorialBody:
        "Reformada integralmente en 2025–2026, Casa del Pantano combina diseño contemporáneo y estética cottagecore en 193 m² luminosos sobre una parcela privada de 1.087 m² en terraza. En la planta principal, el amplio salón-comedor con techos altos de madera y estufa de leña negra se abre a una terraza de tarima suspendida sobre el pinar. En la planta semisótano, recién estrenada, dos dormitorios a pie de jardín conectan con el cuarto barbacoa, el comedor bajo pérgola, el salón hundido de obra y la piscina blanca de agua salada.",
      highlights: [
        { label: "Parcela Privada", value: "1.087 m² entre Pinos" },
        { label: "Interior", value: "193 m² · 2 Plantas" },
        { label: "Piscina Privada", value: "Agua Salada + Zona Somera" },
        { label: "Conectividad", value: "Wi-Fi Starlink 100 Mbps" },
      ],
      levelsTitle: "Dos Plantas Llenas de Luz",
      levels: {
        plantaBaja: {
          badge: "Planta Principal · Planta Baja",
          title: "Salón de Techos Altos, Estufa de Leña y Terraza de Madera",
          summary:
            "Recibidor a doble altura, gran salón-comedor diáfano con techos inclinados de madera, estufa de leña negra, cocina abierta equipada, terraza superior entre pinos, Dormitorios 1–3 y 2 baños completos.",
        },
        semisotano: {
          badge: "Planta Piscina y Jardín · Semisótano",
          title: "Suites de Jardín, Cuarto de Literas y Zona de Verano",
          summary:
            "Planta recién reformada con dormitorio doble con salida directa al patio (Dormitorio 4), habitación infantil de literas a medida (Dormitorio 5), baño de diseño con doble lavabo, lavandería con lavadora/secadora LG, cuarto barbacoa, pérgola, salón hundido y piscina elevada de agua salada.",
        },
      },
      sleepingTitle: "Distribución de Dormitorios",
      sleepingSubtitle:
        "5 dormitorios con encanto y 10 camas (2 dobles, 2 camas diván extensibles y 6 literas individuales) pensados para familias numerosas y grupos de hasta 14 huéspedes.",
      bedrooms: [
        {
          id: "bedroom-1",
          name: "Dormitorio 1 — Suite Principal",
          level: "Planta Baja",
          beds: "1 cama doble",
          details:
            "Techo inclinado de madera, alfombra de yute natural, ventanas altas muy luminosas, armarios empotrados y baño privado en suite con bañera.",
          photoNumber: 25,
        },
        {
          id: "bedroom-2",
          name: "Dormitorio 2 — Habitación Diván del Pinar",
          level: "Planta Baja",
          beds: "1 cama diván (2 plazas)",
          details:
            "Cama diván blanca extensible para dos personas, aire acondicionado split, techo alto de madera y vistas serenas al pinar.",
          photoNumber: 19,
        },
        {
          id: "bedroom-3",
          name: "Dormitorio 3 — Habitación Marinera",
          level: "Planta Baja",
          beds: "1 cama diván (2 plazas)",
          details:
            "Cama diván extensible con ropa de cama a rayas azul y blanco, techo alto revestido en madera, radiador de calefacción y luz natural durante todo el día.",
          photoNumber: 5,
        },
        {
          id: "bedroom-4",
          name: "Dormitorio 4 — Suite a Nivel de Piscina",
          level: "Planta Semisótano",
          beds: "1 cama doble",
          details:
            "Dormitorio recién reformado con cabecero de madera natural, ventilador de techo silencioso y grandes correderas directas al patio de la piscina.",
          photoNumber: 38,
        },
        {
          id: "bedroom-5",
          name: "Dormitorio 5 — Habitación Infantil de Literas",
          level: "Planta Semisótano",
          beds: "6 literas individuales",
          details:
            "Luminoso cuarto infantil con dos bloques de literas triples blancas de madera a medida (6 plazas individuales), alfombra de yute, almacenaje integrado y ventilador de techo.",
          photoNumber: 45,
        },
      ],
    },
    booking: {
      eyebrow: "Reserva Directa",
      title: "Reserva tu Estancia",
      saveBadge: "Ahorra un 10% vs Airbnb",
      bestRateNote: "Mejor tarifa directa garantizada — sin comisiones de intermediarios",
      perNight: "/ noche",
      nightSingular: "noche",
      nightPlural: "noches",
      guestSingular: "huésped",
      guestPlural: "huéspedes",
      checkInLabel: "Entrada",
      checkOutLabel: "Salida",
      selectDate: "Elegir fecha",
      guestsLabel: "Huéspedes",
      maxGuestsHint: "Máximo 14 huéspedes · Bebés bienvenidos (kit completo incluido)",
      clearDates: "Limpiar fechas",
      calendarLegend: {
        available: "Disponible",
        selected: "Tu estancia",
        unavailable: "Ocupado",
      },
      calendarSyncNote: "Disponibilidad real sincronizada en dos direcciones con Airbnb",
      minStayNotice: "Estancia mínima: {nights} noches para las fechas seleccionadas",
      breakdown: {
        accommodation: "Alojamiento directo ({nights})",
        weeklyDiscount: "Descuento estancia semanal",
        extraGuests: "Huéspedes adicionales ({count})",
        cleaningFee: "Limpieza final y ropa de cama",
        stayTotal: "Total de la estancia",
        airbnbComparison: "Precio estimado en Airbnb",
        savingsCallout: "Ahorras {amount} reservando directamente",
        depositLabel: "Fianza reembolsable",
        depositExplainer:
          "Se abona junto con la reserva y se devuelve automáticamente al mismo método de pago en un plazo máximo de 48 horas tras la salida (previa revisión habitual).",
        totalDueNow: "Total a abonar ahora",
        ivaExemptNote: "Estancia turística residencial — Exenta de IVA (Art. 20.Uno.23º LIVA)",
        currencyReferenceNote:
          "Importe mostrado en {currency} según cambio de referencia del BCE; el cobro final se realiza en EUR.",
      },
      cancellationPill: "Cancelación gratuita hasta 5 días antes de la llegada",
      guestForm: {
        title: "Datos del Huésped Principal",
        fullName: "Nombre y apellidos",
        email: "Correo electrónico",
        phone: "Teléfono móvil / WhatsApp",
        notes: "Hora estimada de llegada o peticiones (opcional)",
        notesPlaceholder: "Hora aproximada de llegada, preparación de cuna, consulta sobre mascotas...",
      },
      houseRulesCheckbox:
        "He leído y acepto las Normas de la Casa (entrada 15:00, salida 11:00, prohibidas fiestas, silencio 23:00–08:00), la política de cancelación gratuita de 5 días, la fianza reembolsable de 100 € y el aviso de cámaras exteriores en la puerta principal.",
      paymentMethodsNote:
        "Pago seguro mediante Stripe — Tarjetas, Apple Pay, Google Pay y Bizum.",
      demoBanner: {
        title: "Modo Checkout de Demostración Activo",
        body: "Las claves reales de Stripe no están activas en este entorno de pruebas. Al pulsar Reservar Directo se simula la confirmación inmediata sin cargo real para probar todo el flujo de reserva y check-in SES.Hospedajes.",
      },
      ctaReserve: "Reservar Directo",
      ctaLoading: "Preparando pago seguro...",
      ctaSelectDates: "Selecciona fechas para ver el precio",
      askQuestionCta: "¿Tienes alguna duda antes de reservar?",
      errors: {
        selectDates: "Por favor, selecciona fechas de entrada y salida.",
        unavailableDates: "Algunas fechas seleccionadas ya no están disponibles. Elige otras fechas.",
        minNights: "Estas fechas requieren una estancia mínima de {nights} noches.",
        missingFields: "Por favor, indica tu nombre completo, correo electrónico y teléfono.",
        acceptHouseRules: "Por favor, acepta las normas de la casa y las condiciones de reserva.",
        generic: "No hemos podido procesar tu solicitud en este momento. Inténtalo de nuevo o escríbenos.",
      },
    },
    amenities: {
      eyebrow: "Equipamiento Completo",
      title: "Todo Pensado para Desconectar en el Pinar",
      subtitle:
        "Más de 53 detalles y servicios pensados para escapadas en familia, fines de semana junto a la chimenea y semanas de teletrabajo en plena naturaleza.",
      badge: "Más de 53 Servicios",
      groups: [
        {
          id: "pool",
          title: "Piscina de Agua Salada y Solárium",
          description: "Sobreelevada entre las copas de los pinos con privacidad total.",
          items: [
            "Piscina blanca privada de agua salada",
            "Zona somera ideal para niños y tomar el sol",
            "Solárium exterior y sillones Acapulco",
            "Ducha exterior junto a la piscina",
            "Toallas de piscina y sombrillas",
          ],
        },
        {
          id: "outdoor",
          title: "Pérgola, Salón Hundido y Barbacoa",
          description: "Terrazas mediterráneas en bancales para largas sobremesas.",
          items: [
            "Comedor exterior bajo pérgola sombreada",
            "Salón exterior hundido de obra con sombrilla",
            "Cuarto barbacoa acristalado con banco de obra",
            "Terraza superior de tarima con mesa entre pinos",
            "Jardineras aromáticas de lavanda y romero",
          ],
        },
        {
          id: "climate",
          title: "Estufa de Leña, Aire Acondicionado y Confort",
          description: "Fresca en verano; cálida y acogedora en otoño e invierno.",
          items: [
            "Estufa de leña negra independiente en el salón",
            "Aire acondicionado split en la planta principal",
            "Calefacción central por radiadores en toda la casa",
            "Ventiladores de techo silenciosos en planta semisótano",
            "Carpintería exterior con doble acristalamiento Climalit",
          ],
        },
        {
          id: "wifi",
          title: "Wi-Fi Starlink 100 Mbps y Teletrabajo",
          description: "Conexión rápida y estable para trabajar rodeado de naturaleza.",
          items: [
            "Internet vía satélite Starlink (100 Mbps)",
            "Zona dedicada para trabajar con portátil",
            "Buena cobertura en interior y terrazas",
            "Luz natural abundante todo el día",
          ],
        },
        {
          id: "family",
          title: "Kit Completo de Bebés y Familias",
          description: "Viaja ligero: tenemos todo listo para los más pequeños.",
          items: [
            "Cuna de madera y cuna de viaje",
            "Trona y bañera para bebé",
            "Vajilla infantil, vasos y cubiertos",
            "Libros, cuentos y juguetes para niños",
            "Dormitorio infantil de literas a medida",
          ],
        },
        {
          id: "fun-kitchen",
          title: "Ping-Pong, Cocina Equipada y Lavandería",
          description: "Comodidad total para grupos grandes y estancias largas.",
          items: [
            "Mesa de ping-pong (tenis de mesa)",
            "Cocina completa con lavavajillas, horno y despensa",
            "Lavadora y secadora LG en cuarto de lavandería",
            "Cafeteras, menaje amplio y cristalería para 14",
          ],
        },
        {
          id: "parking",
          title: "Aparcamiento Privado y Bienvenida Personal",
          description: "Llegada cómoda en una tranquila urbanización entre pinares.",
          items: [
            "Portón corredero rojo con acceso privado",
            "Aparcamiento gratuito en parcela y en calle",
            "Bienvenida personal y entrega de llaves in situ",
            "Posibilidad de dejar equipaje bajo petición",
          ],
        },
        {
          id: "safety",
          title: "Seguridad y Transparencia Total",
          description: "Vivienda turística oficial con total claridad sobre seguridad.",
          items: [
            "Licencia Turística Comunidad de Madrid VUT VT-15396",
            "Cámaras exteriores Securitas Direct cubriendo únicamente la puerta principal desde varios ángulos",
            "Ninguna cámara en el interior ni en la zona de piscina o jardín",
            "Detectores de humo y monóxido de carbono + botiquín",
          ],
        },
      ],
    },
    location: {
      eyebrow: "San Martín de Valdeiglesias · Madrid",
      title: "Entre Pinares y el Pantano de San Juan",
      subtitle:
        "En la tranquila Urbanización Costa de Madrid (Virgen de la Nueva), a menos de una hora del centro de Madrid pero en plena naturaleza.",
      openMaps: "Ver zona en Google Maps",
      highlights: [
        {
          id: "trails",
          distance: "A 4 min a pie",
          title: "Rutas por el Pinar",
          description:
            "Sal directamente por el portón rojo hacia senderos tranquilos entre pinos piñoneros y jaras.",
        },
        {
          id: "beaches",
          distance: "A 7 min a pie",
          title: "Playas del Pantano de San Juan",
          description:
            "El único embalse navegable de Madrid: baño en calas naturales, kayak, paddle surf, vela y chiringuitos frente al agua.",
        },
        {
          id: "madrid",
          distance: "A 55 min en coche",
          title: "Escapada Fácil desde Madrid",
          description:
            "Acceso cómodo y directo por la M-501 (Carretera de los Pantanos), perfecto para fines de semana y puentes.",
        },
        {
          id: "local",
          distance: "A 10 min en coche",
          title: "Virgen de la Nueva y Sierra Oeste",
          description:
            "Playa con Bandera Azul, Castillo de la Coracera, el Bosque Encantado y bodegas de la D.O. Vinos de Madrid.",
        },
      ],
      gettingHereTitle: "Cómo Llegar",
      gettingHereBody:
        "Situada en la Urbanización Costa de Madrid (Virgen de la Nueva), San Martín de Valdeiglesias — la dirección exacta y las indicaciones de llegada se comparten al confirmar la reserva. Recomendamos vehículo propio para hacer la compra y recorrer la Sierra Oeste; dispone de aparcamiento privado tras el portón rojo.",
      exactLocationNote:
        "Las instrucciones exactas de acceso y bienvenida local se envían al confirmar la reserva.",
    },
    reviews: {
      eyebrow: "Opiniones de Huéspedes",
      title: "Valorada por Familias y Grupos",
      ratingValue: "4,71",
      reviewCountText: "4,71 ★ en 7 reseñas verificadas en Airbnb",
      hostMetrics: "Anfitriones: Clara y Patrick · 100% de respuesta · Responden en menos de 1 hora",
      airbnbLinkText: "Ver anuncio verificado en Airbnb",
      highlights: [
        {
          id: "rev-1",
          guestName: "Giovanna",
          stayLabel: "Octubre 2026 · Estancia verificada en Airbnb",
          rating: 5,
          quote:
            "Nos encantó alojarnos en casa de Clara. Es tal cual las fotos, en una zona tranquila y a distancia a pie del Pantano de San Juan. La casa es preciosa y perfecta para grupos grandes: cocina muy bien equipada, chimenea preciosa, zona de barbacoa abajo y piscina espectacular. Clara y María fueron súper atentas. ¡La recomendamos sin duda y volveríamos!",
        },
        {
          id: "rev-2",
          guestName: "Diego",
          stayLabel: "Noviembre 2026 · Estancia verificada en Airbnb",
          rating: 5,
          quote:
            "Casa muy cómoda con mucho gusto en la decoración y ubicada en un lugar precioso y tranquilo. Muy recomendable para una escapada con amigos y familia.",
        },
        {
          id: "rev-3",
          guestName: "Victoria",
          stayLabel: "Septiembre 2026 · Estancia verificada en Airbnb",
          rating: 5,
          quote:
            "La casa es muy bonita y cómoda, cuenta con todo tipo de facilidades y todo pensado al detalle. Clara ha sido muy atenta y con total disponibilidad, dispuesta a ayudar en todo momento. ¡Repetiríamos sin ninguna duda!",
        },
      ],
    },
    rules: {
      eyebrow: "Información Importante",
      title: "Normas de la Casa y Políticas",
      subtitle:
        "Normas claras y sencillas para preservar la tranquilidad del pinar y garantizar una estancia perfecta.",
      items: [
        {
          id: "checkin",
          title: "Entrada a partir de las 15:00",
          detail:
            "Bienvenida personal y entrega de llaves por nuestra responsable local. Posibilidad de dejar el equipaje bajo consulta.",
        },
        {
          id: "checkout",
          title: "Salida antes de las 11:00",
          detail:
            "Permite a nuestros equipos de limpieza y piscina dejar la casa impecable para los siguientes huéspedes.",
        },
        {
          id: "parties",
          title: "Prohibidas fiestas y eventos",
          detail:
            "Casa del Pantano es un refugio familiar en una urbanización residencial tranquila; no se permiten fiestas ni visitantes no registrados.",
        },
        {
          id: "quiet",
          title: "Horario de silencio: 23:00 – 08:00",
          detail:
            "Rogamos moderar el volumen en exteriores a partir de las 23:00 por respeto a los vecinos y al entorno natural.",
        },
        {
          id: "smoking",
          title: "Prohibido fumar en el interior",
          detail:
            "No está permitido fumar dentro de la vivienda. En exteriores, extremar la precaución con las colillas por tratarse de zona de pinar.",
        },
        {
          id: "pets",
          title: "Mascotas bajo petición",
          detail:
            "Aceptamos perros educados con aprobación previa; consúltanos antes de realizar tu reserva.",
        },
        {
          id: "cameras",
          title: "Cámaras de seguridad en puerta principal exterior",
          detail:
            "Por seguridad, el sistema Securitas Direct cuenta con cámaras exteriores enfocadas a la puerta principal desde varios ángulos. No existen cámaras en el interior ni en la zona de piscina o jardín.",
        },
        {
          id: "cancellation",
          title: "Cancelación gratuita 5 días y fianza de 100 €",
          detail:
            "Cancelación gratuita hasta 5 días antes de la llegada. La fianza reembolsable de 100 € se devuelve en las 48 h posteriores a la salida.",
        },
      ],
    },
    faq: {
      eyebrow: "Preguntas Frecuentes",
      title: "Resolvemos tus Dudas",
      subtitle:
        "Todo lo que necesitas saber sobre la reserva directa, la fianza reembolsable, la piscina, el equipamiento y cómo llegar desde Madrid.",
      items: [
        {
          id: "direct-savings",
          question: "¿Por qué reservar directamente aquí es un 10% más económico que en Airbnb?",
          answer:
            "Al reservar sin intermediarios ahorramos las comisiones de plataforma y trasladamos ese ahorro directamente a tu tarifa (siempre un 10% por debajo de nuestra referencia en Airbnb), con la misma confirmación instantánea, calendario sincronizado y cancelación gratuita hasta 5 días antes.",
        },
        {
          id: "security-deposit",
          question: "¿Cómo funciona la fianza reembolsable de 100 €?",
          answer:
            "Se incluye de forma transparente como concepto aparte en Stripe Checkout para que puedas pagar con Apple Pay, Google Pay, tarjeta o Bizum sin bloqueos temporales que caduquen. Tras comprobar la vivienda a la salida, devolvemos los 100 € íntegros en tu mismo método de pago en un plazo máximo de 48 horas.",
        },
        {
          id: "exact-address",
          question: "¿Cuándo recibiremos la dirección exacta y las instrucciones de llegada?",
          answer:
            "Por privacidad vecinal mostramos únicamente la zona de Urbanización Costa de Madrid (Virgen de la Nueva) en la web pública. Nada más confirmarse la reserva recibirás la dirección exacta, indicaciones de acceso y el contacto de nuestra responsable local para la entrega de llaves.",
        },
        {
          id: "pool-season",
          question: "¿La piscina de agua salada está climatizada o abierta todo el año?",
          answer:
            "Nuestra piscina blanca sobreelevada de agua salada (con zona somera para niños y relax) es exterior sin climatizar y recibe mantenimiento todo el año. La temporada ideal de baño va de finales de mayo a septiembre, aunque los más valientes también la disfrutan en primavera y otoño.",
        },
        {
          id: "unplug-amenities",
          question: "¿Qué incluye para familias, bebés y teletrabajo? ¿Hay televisión?",
          answer:
            "La casa está pensada para desconectar y disfrutar del pinar en compañía, por lo que intencionadamente no dispone de televisión ni microondas. Sí cuenta con Wi-Fi rápido Starlink (~100 Mbps) y zona de trabajo, cocina completa (horno, lavavajillas, cafeteras), ping-pong, cuarto de 6 literas y kit completo para bebés (cuna de madera, cuna de viaje, trona, bañera, vajilla infantil y juguetes).",
        },
        {
          id: "getting-there",
          question: "¿A cuánto está de Madrid y hace falta coche?",
          answer:
            "Estamos a unos 55 minutos al oeste de Madrid por la M-501. Los senderos entre pinos salen a 4 minutos a pie y las playas del Pantano de San Juan a 7 minutos, mientras que San Martín de Valdeiglesias (supermercados y restaurantes) está a unos 10–15 minutos en coche. Recomendamos venir en coche; dispones de aparcamiento privado tras el portón corredero rojo.",
        },
        {
          id: "cancellation-policy",
          question: "¿Cuál es la política de cancelación y se admiten mascotas?",
          answer:
            "Ofrecemos cancelación gratuita con reembolso íntegro hasta 5 días antes de la llegada (15:00 hora de Madrid). Aceptamos perros educados bajo petición previa: escríbenos antes de reservar desde «Consultar» o por WhatsApp.",
        },
      ],
    },
    hosts: {
      eyebrow: "Tus Anfitriones",
      title: "Atendida Directamente por Clara y Patrick",
      names: "Clara y Patrick",
      role: "Propietarios y Anfitriones Directos",
      bio: "Nos enamoramos de esta parcela rodeada de pinos junto al Pantano de San Juan y en 2025–2026 la reformamos junto a la arquitecta Malu de Miguel para crear nuestro refugio familiar nórdico-mediterráneo. Cuando no estamos disfrutándola nosotros, nos encanta compartirla directamente con familias y amigos que buscan calma y diseño.",
      localSupportNote:
        "Nuestra responsable local y nuestro equipo de mantenimiento de piscina en San Martín de Valdeiglesias os darán la bienvenida en persona y estarán disponibles durante toda la estancia.",
      responseBadge: "100% de respuesta · Respondemos en menos de 1 hora",
      contactCta: "Escribir a Clara y Patrick",
    },
    inquiry: {
      triggerButton: "Hacer una Consulta",
      title: "Pregunta a Clara y Patrick",
      subtitle:
        "¿Dudas sobre fechas, distribución para familias, mascotas o planes por el Pantano de San Juan? Te respondemos personalmente en menos de una hora.",
      nameLabel: "Tu nombre",
      emailLabel: "Correo electrónico",
      phoneLabel: "Teléfono / WhatsApp (opcional)",
      checkInLabel: "Entrada deseada (opcional)",
      checkOutLabel: "Salida deseada (opcional)",
      guestsLabel: "Número estimado de huéspedes",
      messageLabel: "Tu mensaje",
      messagePlaceholder: "Cuéntanos cómo es tu grupo y en qué podemos ayudarte...",
      submitButton: "Enviar Consulta",
      submitting: "Enviando...",
      successTitle: "Consulta Recibida",
      successBody:
        "¡Gracias! Clara y Patrick han recibido tu mensaje y te responderán muy pronto por correo electrónico.",
      closeButton: "Cerrar",
      errorMessage: "No pudimos enviar tu mensaje. Revisa los datos e inténtalo de nuevo.",
    },
    whatsapp: {
      label: "WhatsApp",
      ariaLabel: "Escribir a Clara y Patrick por WhatsApp",
      prefilledMessage:
        "¡Hola Clara y Patrick! Me gustaría consultar disponibilidad para reservar Casa del Pantano directamente.",
    },
    checkoutStatus: {
      success: {
        badge: "Reserva Confirmada",
        demoBadge: "Reserva en Modo Demostración (Sin Cargo Real)",
        title: "Bienvenidos a Casa del Pantano",
        subtitle:
          "Tu estancia directa entre pinares está confirmada. Hemos enviado el resumen completo a tu correo electrónico.",
        confirmationCode: "Código de Reserva",
        dates: "Fechas de Estancia",
        guests: "Huéspedes",
        stayTotal: "Total Estancia (exenta de IVA)",
        depositHeld: "Fianza Reembolsable",
        totalCharged: "Total Abonado",
        depositNote:
          "Tu fianza reembolsable de 100 € se devolverá automáticamente en un máximo de 48 horas tras la salida.",
        nextStepsTitle: "Próximos Pasos",
        nextSteps: [
          "Completa el registro obligatorio de viajeros SES.Hospedajes (RD 933/2021) antes de tu llegada con el botón inferior.",
          "48 horas antes del check-in recibirás la guía de llegada, el Wi-Fi y la coordinación con nuestra responsable local.",
          "Escríbenos en cualquier momento por WhatsApp o email si necesitas preparar cunas o recomendaciones de la zona.",
        ],
        sesCta: "Completar Check-In Previo (SES.Hospedajes)",
        backHome: "Volver a Casa del Pantano",
        loading: "Cargando confirmación de reserva...",
        notFoundTitle: "No Encontramos esa Reserva",
        notFoundBody:
          "Aún no localizamos esta sesión de reserva. Si acabas de completar el pago, actualiza en unos segundos o escríbenos.",
      },
      cancel: {
        badge: "Pago Cancelado",
        title: "No se ha Realizado Ningún Cargo",
        subtitle:
          "El pago no se ha completado y el bloqueo temporal de fechas se ha liberado. Puedes elegir otras fechas o intentarlo de nuevo cuando quieras.",
        holdReleased: "No se ha cobrado ningún importe ni fianza.",
        tryAgainCta: "Volver al Calendario",
        askQuestionCta: "Hacer una Consulta",
        backHome: "Volver al Inicio",
      },
    },
    sesCheckin: {
      eyebrow: "Registro de Viajeros · RD 933/2021",
      title: "Check-In Online SES.Hospedajes",
      subtitle:
        "Envía los datos de los viajeros de forma segura antes de tu llegada para agilizar la entrega de llaves en Casa del Pantano.",
      legalNotice:
        "Conforme al Real Decreto 933/2021, todas las viviendas de uso turístico (VUT VT-15396) deben comunicar los datos de registro documental de los viajeros a la plataforma SES.Hospedajes del Ministerio del Interior.",
      lookupTitle: "Localiza tu Reserva",
      confirmationCodeLabel: "Código de reserva (ej. CDP-2026-XXXX)",
      emailLabel: "Correo electrónico de la reserva",
      lookupButton: "Continuar al Formulario",
      lookingUp: "Verificando reserva...",
      bookingFoundTitle: "Reserva Verificada",
      guestSectionTitle: "Datos de los Viajeros",
      addGuestButton: "+ Añadir Otro Viajero",
      removeGuestButton: "Eliminar",
      fields: {
        fullName: "Nombre",
        firstSurname: "Primer apellido",
        secondSurname: "Segundo apellido (opcional)",
        documentType: "Tipo de documento",
        documentNumber: "Número de documento",
        documentSupportNumber: "Número de soporte (solo DNI/NIE español)",
        documentIssueDate: "Fecha de expedición",
        dateOfBirth: "Fecha de nacimiento",
        nationality: "Nacionalidad",
        sex: "Sexo",
        address: "Dirección habitual",
        postalCode: "Código postal",
        city: "Localidad / Municipio",
        country: "País de residencia",
        email: "Correo electrónico",
        phone: "Teléfono",
        relationshipToMinors: "Parentesco con menores acompañantes (si aplica)",
      },
      documentTypes: {
        DNI: "DNI",
        NIE: "NIE",
        PASSPORT: "Pasaporte",
      },
      sexOptions: {
        M: "Masculino",
        F: "Femenino",
        O: "Otro / Prefiero no indicar",
      },
      submitButton: "Enviar Registro de Viajeros",
      submitting: "Guardando registro...",
      alreadyCompletedTitle: "Check-In Previo ya Completado",
      alreadyCompletedBody:
        "¡Gracias! Ya tenemos registrado el parte de viajeros SES.Hospedajes para esta reserva. Escríbenos si necesitas modificar algún dato.",
      successTitle: "Registro Guardado Correctamente",
      successBody:
        "¡Muchas gracias! Hemos recibido los datos de viajeros para SES.Hospedajes. Estamos deseando daros la bienvenida a Casa del Pantano.",
      privacyNote:
        "Datos cifrados en tránsito y tratados exclusivamente para el cumplimiento legal ante el Ministerio del Interior conforme al RGPD y RD 933/2021.",
      backHome: "Volver a Casa del Pantano",
    },
    legal: {
      footerTagline:
        "Refugio nórdico-mediterráneo recién reformado entre pinares junto al Pantano de San Juan.",
      vutBadge: "Vivienda de Uso Turístico Oficial · Comunidad de Madrid VUT VT-15396",
      links: {
        avisoLegal: "Aviso Legal (LSSI-CE)",
        privacy: "Política de Privacidad (RGPD)",
        cancellation: "Cancelación y Fianza",
        sesCheckin: "Check-In SES.Hospedajes",
        admin: "Acceso Propietarios",
      },
      avisoLegal: {
        title: "Aviso Legal (LSSI-CE)",
        ownerLine:
          "Titulares de la Vivienda: Clara Bauza Casqueiro y Patrick Elliott (Alojamiento Turístico Privado Directo).",
        addressLine:
          "Ubicación del Inmueble: Urb. Costa de Madrid (Virgen de la Nueva), 28680 San Martín de Valdeiglesias, Madrid, España (la dirección exacta se facilita al confirmar la reserva).",
        licenseLine:
          "Registro Turístico Oficial: Vivienda de Uso Turístico (VUT) n.º VT-15396 — Registro de Empresas Turísticas de la Comunidad de Madrid (Decreto 27/2026).",
        lssiBody:
          "En cumplimiento de la Ley 34/2002 (LSSI-CE), este sitio web facilita la reserva directa de estancias turísticas en Casa del Pantano sin recargos de plataformas intermediarias.",
        ivaBody:
          "Nota Fiscal: Las estancias en Casa del Pantano comprenden exclusivamente el arrendamiento de vivienda amueblada de uso turístico sin prestación de servicios propios de la industria hotelera (limpieza diaria, restauración o recepción), resultando exentas de IVA conforme al art. 20.Uno.23º de la Ley 37/1992.",
      },
      privacy: {
        title: "Política de Privacidad (RGPD y LOPDGDD)",
        controller:
          "Responsables del Tratamiento: Clara Bauza Casqueiro y Patrick Elliott, propietarios de Casa del Pantano (Urb. Costa de Madrid, 28680 San Martín de Valdeiglesias, Madrid).",
        purposes:
          "Finalidades: Gestión de reservas directas, cobros y devoluciones de fianza a través de Stripe, atención a consultas de huéspedes y cumplimiento de obligaciones legales.",
        sesCompliance:
          "Obligación Legal (RD 933/2021): Los datos identificativos recabados en el formulario de Check-In Previo se tratan únicamente para cumplir con el registro de viajeros SES.Hospedajes del Ministerio del Interior.",
        retentionAndRights:
          "Conservación y Derechos: Los datos se conservan durante los plazos legalmente exigibles (3 años para el registro de viajeros). Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiéndonos directamente.",
      },
      cancellation: {
        title: "Política de Cancelación y Fianza",
        freeWindow:
          "Cancelación Gratuita (5+ días): Cancela hasta 5 días completos antes de las 15:00 de la fecha de entrada para recibir el reembolso del 100% de la estancia y de los 100 € de fianza.",
        lateCancellation:
          "Menos de 5 días antes de la llegada: El importe del alojamiento no es reembolsable salvo nueva reserva de esas fechas; la fianza de 100 € se devuelve íntegramente.",
        depositPolicy:
          "Fianza Reembolsable de 100 €: Se abona junto con la reserva y se reembolsa automáticamente al mismo medio de pago en un plazo máximo de 48 horas tras la salida, una vez comprobado el estado habitual de la casa.",
      },
      closeModal: "Cerrar",
    },
    admin: {
      title: "Panel de Propietarios",
      subtitle: "Gestiona reservas directas, tarifas de referencia Airbnb, bloqueos y consultas",
      signInTitle: "Casa del Pantano — Acceso Propietarios",
      signInSubtitle: "Inicia sesión con tus credenciales para gestionar la casa.",
      emailLabel: "Correo electrónico",
      passwordLabel: "Contraseña",
      signInButton: "Iniciar Sesión",
      signingIn: "Accediendo...",
      signOutButton: "Cerrar Sesión",
      invalidCredentials: "Correo electrónico o contraseña incorrectos.",
      tabs: {
        bookings: "Reservas",
        pricing: "Tarifas y Sync",
        calendar: "Calendario y Bloqueos",
        inquiries: "Consultas",
      },
      bookings: {
        title: "Reservas Directas",
        empty: "Todavía no hay reservas directas.",
        refundDeposit: "Devolver Fianza 100 €",
        refunding: "Devolviendo...",
        depositRefunded: "Fianza Devuelta",
        sesDone: "SES Completado",
        sesPending: "SES Pendiente",
        exportSes: "Exportar CSV SES",
        statusLabels: {
          PENDING_HOLD: "Bloqueo Pendiente",
          CONFIRMED: "Confirmada",
          CANCELLED: "Cancelada",
          EXPIRED: "Expirada",
        },
        depositLabels: {
          PENDING: "Pendiente",
          HELD_UPFRONT: "Cobrada (100 €)",
          REFUNDED: "Devuelta",
          PARTIALLY_CAPTURED: "Retención Parcial",
        },
      },
      pricing: {
        title: "Motor de Precios Directos",
        subtitle:
          "Las tarifas directas aplican automáticamente tu descuento sobre los niveles de Airbnb respetando siempre los mínimos de suelo.",
        directDiscountPct: "Descuento Directo vs Airbnb (%)",
        midweekRef: "Ref. Airbnb — Entre Semana (€/noche)",
        weekendRef: "Ref. Airbnb — Fin de Semana (€/noche)",
        highSeasonRef: "Ref. Airbnb — Temporada Alta (€/noche)",
        midweekFloor: "Suelo Directo — Entre Semana (€/noche)",
        weekendFloor: "Suelo Directo — Fin de Semana (€/noche)",
        highSeasonFloor: "Suelo Directo — Temporada Alta (€/noche)",
        cleaningFee: "Limpieza Final (€)",
        securityDeposit: "Fianza Reembolsable (€)",
        extraGuestFee: "Suplemento Huésped Extra / Noche (€)",
        weeklyDiscountPct: "Descuento Semanal 7+ Noches (%)",
        minNightsMidweek: "Noches Mín. (Entre Semana)",
        minNightsWeekend: "Noches Mín. (Fin de Semana)",
        minNightsHighSeason: "Noches Mín. (Temporada Alta)",
        saveButton: "Guardar Tarifas",
        saving: "Guardando...",
        savedSuccess: "Configuración de precios guardada.",
        syncAirbnbButton: "Comprobar Tarifas Airbnb",
        syncing: "Comprobando Airbnb...",
        lastSyncLabel: "Última comprobación Airbnb",
      },
      calendar: {
        title: "Calendario Bidireccional y Bloqueos Familiares",
        icalExportTitle: "URL de Exportación iCal (para importar en Airbnb)",
        copyUrl: "Copiar URL iCal",
        copied: "¡Copiado!",
        airbnbSyncTitle: "Sincronización Entrante de Airbnb",
        configured: "Conectado y sincronizando",
        notConfigured: "Sin configurar (añadir AIRBNB_ICAL_URL)",
        addBlockTitle: "Bloquear Fechas (Uso Familiar / Mantenimiento)",
        startDate: "Fecha inicio (primera noche bloqueada)",
        endDate: "Fecha fin (día de salida / reapertura)",
        reason: "Motivo",
        reasonPlaceholder: "Vacaciones familiares, mantenimiento piscina, estancia privada...",
        addBlockButton: "Añadir Bloqueo",
        deleteBlock: "Eliminar",
        existingBlocksTitle: "Bloqueos Activos",
        noBlocks: "No hay bloqueos manuales activos.",
      },
      inquiries: {
        title: "Consultas de Huéspedes",
        empty: "Todavía no hay consultas recibidas.",
        statusNew: "Nueva",
        statusReplied: "Respondida",
      },
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
