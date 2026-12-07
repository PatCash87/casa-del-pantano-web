import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { deepMergeGuideConfig } from "@/lib/guide-auth";
import { getStore } from "@/lib/store";
import type { GuestGuideConfig } from "@/types/booking";

export const dynamic = "force-dynamic";

const bilingualSchema = z.object({
  en: z.string().trim().max(2000),
  es: z.string().trim().max(2000),
});

const manualSectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  icon: z.enum([
    "wifi",
    "pool",
    "flame",
    "thermometer",
    "droplets",
    "utensils",
    "bed",
    "wrench",
  ]),
  title: bilingualSchema,
  summary: bilingualSchema,
  steps: z.array(bilingualSchema).max(15),
  tip: bilingualSchema.optional(),
  warning: bilingualSchema.optional(),
  enabled: z.boolean(),
});

const localSpotSchema = z.object({
  id: z.string().trim().min(1).max(80),
  category: z.enum([
    "beaches",
    "trails",
    "dining",
    "groceries",
    "activities",
    "daytrips",
  ]),
  name: z.string().trim().min(1).max(160),
  distanceLabel: bilingualSchema,
  description: bilingualSchema,
  mapsUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        val.startsWith("http://"),
      "Maps URL must start with https:// or http://"
    ),
  highlight: z.boolean().optional(),
  enabled: z.boolean(),
});

const checklistItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: bilingualSchema,
  enabled: z.boolean(),
});

const emergencyContactSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: bilingualSchema,
  number: z.string().trim().min(1).max(40),
  note: bilingualSchema,
});

const updateGuideSchema = z.object({
  accessPin: z
    .string()
    .trim()
    .regex(/^[0-9]{4,8}$/, "House PIN must be 4 to 8 digits")
    .optional(),
  checkInTime: z.string().trim().min(3).max(20).optional(),
  checkOutTime: z.string().trim().min(3).max(20).optional(),
  seasonalBanner: z
    .object({
      enabled: z.boolean(),
      tone: z.enum(["pine", "warm"]),
      title: bilingualSchema,
      body: bilingualSchema,
    })
    .optional(),
  secrets: z
    .object({
      wifi: z
        .object({
          ssid: z.string().trim().min(1).max(100),
          password: z.string().trim().max(120),
          routerLocation: bilingualSchema,
          speedNote: bilingualSchema,
        })
        .optional(),
      arrival: z
        .object({
          exactAddress: z.string().trim().min(5).max(300),
          lat: z.coerce.number().min(-90).max(90),
          lng: z.coerce.number().min(-180).max(180),
          lastMileTip: bilingualSchema,
          gateInstructions: bilingualSchema,
          keyHandoverNotes: bilingualSchema,
          parkingNotes: bilingualSchema,
          alarmNotes: bilingualSchema,
        })
        .optional(),
      contacts: z
        .object({
          localManagerName: z.string().trim().max(120),
          localManagerPhone: z.string().trim().max(40),
          localManagerWhatsapp: z.string().trim().max(40),
          localManagerEmail: z.string().trim().max(160),
          hostWhatsapp: z.string().trim().max(40),
          hostEmail: z.string().trim().max(160),
        })
        .optional(),
      rubbishLocation: bilingualSchema.optional(),
      storageLocations: bilingualSchema.optional(),
    })
    .optional(),
  manualSections: z.array(manualSectionSchema).max(25).optional(),
  localSpots: z.array(localSpotSchema).max(50).optional(),
  checkoutChecklist: z.array(checklistItemSchema).max(20).optional(),
  emergencyContacts: z.array(emergencyContactSchema).max(15).optional(),
});

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const store = getStore();
    const guide = await store.getGuestGuideConfig();
    return NextResponse.json(
      { guide },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[GET /api/admin/guide] Error:", err);
    return NextResponse.json(
      { error: "Unable to load guest guide settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateGuideSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid guest guide configuration.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const store = getStore();
    const current = await store.getGuestGuideConfig();
    const input = parsed.data;

    const pinChanged =
      input.accessPin !== undefined && input.accessPin !== current.accessPin;

    const merged: GuestGuideConfig = deepMergeGuideConfig({
      ...current,
      ...(input.accessPin !== undefined ? { accessPin: input.accessPin } : {}),
      pinVersion: pinChanged ? current.pinVersion + 1 : current.pinVersion,
      ...(input.checkInTime !== undefined
        ? { checkInTime: input.checkInTime }
        : {}),
      ...(input.checkOutTime !== undefined
        ? { checkOutTime: input.checkOutTime }
        : {}),
      ...(input.seasonalBanner ? { seasonalBanner: input.seasonalBanner } : {}),
      secrets: {
        ...current.secrets,
        ...(input.secrets?.wifi ? { wifi: input.secrets.wifi } : {}),
        ...(input.secrets?.arrival ? { arrival: input.secrets.arrival } : {}),
        ...(input.secrets?.contacts
          ? { contacts: input.secrets.contacts }
          : {}),
        ...(input.secrets?.rubbishLocation
          ? { rubbishLocation: input.secrets.rubbishLocation }
          : {}),
        ...(input.secrets?.storageLocations
          ? { storageLocations: input.secrets.storageLocations }
          : {}),
      },
      ...(input.manualSections ? { manualSections: input.manualSections } : {}),
      ...(input.localSpots ? { localSpots: input.localSpots } : {}),
      ...(input.checkoutChecklist
        ? { checkoutChecklist: input.checkoutChecklist }
        : {}),
      ...(input.emergencyContacts
        ? { emergencyContacts: input.emergencyContacts }
        : {}),
      updatedAt: new Date().toISOString(),
      updatedBy: admin.email,
    });

    await store.saveGuestGuideConfig(merged);

    return NextResponse.json(
      { guide: merged, pinRotated: pinChanged },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[PUT /api/admin/guide] Error:", err);
    return NextResponse.json(
      { error: "Unable to save guest guide settings." },
      { status: 500 }
    );
  }
}
