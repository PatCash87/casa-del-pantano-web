import { NextResponse } from "next/server";
import { getFxRates } from "@/lib/fx";
import { expandRangeToNights, fetchAirbnbCalendar } from "@/lib/ical";
import { getStore } from "@/lib/store";
import type { AvailabilityResponse } from "@/types/booking";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getStore();
    await store.expireStaleHolds();

    const [airbnb, bookings, ownerBlocks, pricing, fx] = await Promise.all([
      fetchAirbnbCalendar(),
      store.getBookings(),
      store.getOwnerBlocks(),
      store.getPricingConfig(),
      getFxRates(),
    ]);

    const nowMs = Date.now();
    const ranges: AvailabilityResponse["ranges"] = [];

    for (const ev of airbnb.events) {
      ranges.push({
        startDate: ev.startDate,
        endDate: ev.endDate,
        source: "airbnb",
        label: "Reserved",
      });
    }

    for (const b of bookings) {
      if (b.status === "CONFIRMED") {
        ranges.push({
          startDate: b.checkIn,
          endDate: b.checkOut,
          source: "direct",
          label: "Reserved",
        });
      } else if (
        b.status === "PENDING_HOLD" &&
        (!b.holdExpiresAt || Date.parse(b.holdExpiresAt) > nowMs)
      ) {
        ranges.push({
          startDate: b.checkIn,
          endDate: b.checkOut,
          source: "hold",
          label: "Checkout Hold",
        });
      }
    }

    for (const block of ownerBlocks) {
      ranges.push({
        startDate: block.startDate,
        endDate: block.endDate,
        source: "owner",
        label: "Unavailable",
      });
    }

    const nightSet = new Set<string>();
    for (const r of ranges) {
      for (const night of expandRangeToNights(r.startDate, r.endDate)) {
        nightSet.add(night);
      }
    }

    const unavailableNights = Array.from(nightSet).sort();

    const payload: AvailabilityResponse = {
      unavailableNights,
      ranges,
      airbnbSync: {
        configured: airbnb.configured,
        lastSyncedAt: airbnb.lastSyncedAt,
        eventCount: airbnb.events.length,
        ...(airbnb.error ? { error: airbnb.error } : {}),
      },
      pricing,
      fx,
    };

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("[GET /api/availability] Error:", err);
    return NextResponse.json(
      { error: "Unable to load availability." },
      { status: 500 }
    );
  }
}
