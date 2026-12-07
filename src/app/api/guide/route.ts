import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  buildPublicGuidePayload,
  GUIDE_SESSION_COOKIE_NAME,
  isBookingEligibleForGuide,
  verifyGuideSessionToken,
} from "@/lib/guide-auth";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const NO_INDEX_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export async function GET() {
  try {
    const store = getStore();
    const config = await store.getGuestGuideConfig();

    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(GUIDE_SESSION_COOKIE_NAME)?.value;
    const session = verifyGuideSessionToken(rawCookie, config.pinVersion);

    if (!session) {
      const res = NextResponse.json(
        buildPublicGuidePayload(config, { unlocked: false }),
        { status: 200, headers: NO_INDEX_HEADERS }
      );
      if (rawCookie) {
        res.cookies.delete(GUIDE_SESSION_COOKIE_NAME);
      }
      return res;
    }

    if (session.mode === "booking" && session.bookingId) {
      const booking = await store.getBookingById(session.bookingId);
      if (!booking || !isBookingEligibleForGuide(booking)) {
        const res = NextResponse.json(
          buildPublicGuidePayload(config, { unlocked: false }),
          { status: 200, headers: NO_INDEX_HEADERS }
        );
        res.cookies.delete(GUIDE_SESSION_COOKIE_NAME);
        return res;
      }

      return NextResponse.json(
        buildPublicGuidePayload(config, {
          unlocked: true,
          unlockMethod: "booking",
          booking,
        }),
        { status: 200, headers: NO_INDEX_HEADERS }
      );
    }

    return NextResponse.json(
      buildPublicGuidePayload(config, {
        unlocked: true,
        unlockMethod: "pin",
      }),
      { status: 200, headers: NO_INDEX_HEADERS }
    );
  } catch (err) {
    console.error("[GET /api/guide] Error:", err);
    return NextResponse.json(
      { error: "Unable to load guest guide." },
      { status: 500, headers: NO_INDEX_HEADERS }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json(
    { unlocked: false },
    { status: 200, headers: NO_INDEX_HEADERS }
  );
  res.cookies.set({
    name: GUIDE_SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
