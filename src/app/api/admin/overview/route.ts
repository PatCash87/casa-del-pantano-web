import { NextResponse } from "next/server";
import {
  isDevAuthBypassEnabled,
  isGoogleAuthConfigured,
  requireAdminSession,
} from "@/lib/admin-auth";
import { fetchAirbnbCalendar } from "@/lib/ical";
import { isPricingStale } from "@/lib/pricing";
import { getStore } from "@/lib/store";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

function resolveSiteUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function GET(request: Request) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const bypassCache = url.searchParams.get("refreshAirbnb") === "1";

    const store = getStore();
    await store.expireStaleHolds();

    const [bookings, ownerBlocks, inquiries, pricing, guide, airbnb] =
      await Promise.all([
        store.getBookings(),
        store.getOwnerBlocks(),
        store.getInquiries(),
        store.getPricingConfig(),
        store.getGuestGuideConfig(),
        fetchAirbnbCalendar({ bypassCache }),
      ]);

    const siteUrl = resolveSiteUrl(request);

    return NextResponse.json(
      {
        user: admin,
        bookings,
        ownerBlocks,
        inquiries,
        pricing,
        pricingStale: isPricingStale(pricing),
        guide,
        airbnbSync: {
          configured: airbnb.configured,
          lastSyncedAt: airbnb.lastSyncedAt,
          eventCount: airbnb.events.length,
          events: airbnb.events,
          ...(airbnb.error ? { error: airbnb.error } : {}),
        },
        stripeConfigured: isStripeConfigured(),
        googleAuthConfigured: isGoogleAuthConfigured(),
        devAuthBypass: isDevAuthBypassEnabled(),
        icalExportUrl: `${siteUrl}/api/ical/export.ics`,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    console.error("[GET /api/admin/overview] Error:", err);
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}
