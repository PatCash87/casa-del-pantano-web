import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createDevAdminToken,
  DEV_ADMIN_COOKIE_MAX_AGE,
  DEV_ADMIN_COOKIE_NAME,
  getAllowedAdminEmails,
  isAdminEmailAllowed,
  isDevAuthBypassEnabled,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const devLoginSchema = z
  .object({
    email: z.string().trim().email().optional(),
  })
  .optional();

export async function POST(request: Request) {
  // Hard-block dev auth bypass in production or on Vercel
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.K_SERVICE?.trim()) ||
    !isDevAuthBypassEnabled()
  ) {
    return NextResponse.json(
      { error: "Dev admin login is disabled in this environment." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => undefined);
  const parsed = devLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid dev login payload." },
      { status: 400 }
    );
  }

  const email = (
    parsed.data?.email || getAllowedAdminEmails()[0]
  ).toLowerCase();

  if (!isAdminEmailAllowed(email)) {
    return NextResponse.json(
      { error: "Email is not on the admin allowlist." },
      { status: 403 }
    );
  }

  const token = createDevAdminToken(email, "Local Host Admin");
  const response = NextResponse.json(
    {
      ok: true,
      user: {
        email,
        name: "Local Host Admin",
        mode: "dev",
      },
    },
    { status: 200 }
  );

  response.cookies.set(DEV_ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: false,
    maxAge: DEV_ADMIN_COOKIE_MAX_AGE,
  });

  return response;
}
