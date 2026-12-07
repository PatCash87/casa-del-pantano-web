import { NextResponse } from "next/server";
import { generateOutboundIcal } from "@/lib/ical";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getStore();
    const [bookings, ownerBlocks] = await Promise.all([
      store.getBookings(),
      store.getOwnerBlocks(),
    ]);

    const icsContent = generateOutboundIcal(bookings, ownerBlocks);

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="casa-del-pantano.ics"',
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("[GET /api/ical/export.ics] Error:", err);
    return NextResponse.json(
      { error: "Unable to generate iCal feed." },
      { status: 500 }
    );
  }
}
