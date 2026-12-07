import crypto from "crypto";
import { cookies } from "next/headers";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const DEV_ADMIN_COOKIE_NAME = "cdp_dev_admin";
const DEV_COOKIE_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const DEFAULT_ALLOWED_EMAILS = [
  "patricke@gmail.com",
  "clara.elliott.bauza@gmail.com",
];

export interface AdminSession {
  email: string;
  name: string;
  mode: "google" | "dev";
}

export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_ALLOWED_EMAILS;
  if (!raw || !raw.trim()) {
    return DEFAULT_ALLOWED_EMAILS;
  }
  const parsed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : DEFAULT_ALLOWED_EMAILS;
}

export function isAdminEmailAllowed(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getAllowedAdminEmails().includes(normalized);
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

/**
 * Dev auth bypass is strictly disabled in production or on Vercel.
 * Only enabled locally when Google OAuth is not yet configured.
 */
export function isDevAuthBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.VERCEL !== "1" &&
    !process.env.K_SERVICE?.trim() &&
    !process.env.GOOGLE_CLIENT_ID?.trim()
  );
}

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    "dev-secret-change-in-production-casa-del-pantano"
  );
}

interface DevCookiePayload {
  email: string;
  name: string;
  iat: number;
  exp: number;
}

export function createDevAdminToken(email: string, name = "Local Host Admin"): string {
  const now = Date.now();
  const payload: DevCookiePayload = {
    email: email.trim().toLowerCase(),
    name,
    iat: now,
    exp: now + DEV_COOKIE_TTL_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyDevAdminToken(token: string): AdminSession | null {
  if (!isDevAuthBypassEnabled()) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<DevCookiePayload>;

    if (
      typeof payload.email !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now()
    ) {
      return null;
    }

    if (!isAdminEmailAllowed(payload.email)) {
      return null;
    }

    return {
      email: payload.email.toLowerCase(),
      name:
        typeof payload.name === "string" && payload.name.trim()
          ? payload.name.trim()
          : "Local Host Admin",
      mode: "dev",
    };
  } catch {
    return null;
  }
}

export const DEV_ADMIN_COOKIE_MAX_AGE = DEV_COOKIE_TTL_SECONDS;

const providers = isGoogleAuthConfigured()
  ? [
      Google({
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      }),
    ]
  : [];

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: getSigningSecret(),
  trustHost: true,
  providers,
  pages: {
    signIn: "/admin",
    error: "/admin",
  },
  callbacks: {
    async signIn({ user, profile }) {
      const emailVerified = (profile as { email_verified?: boolean } | undefined)
        ?.email_verified;
      if (emailVerified === false) {
        return false;
      }
      const email = user?.email ?? profile?.email ?? null;
      return isAdminEmailAllowed(email);
    },
    async session({ session }) {
      return session;
    },
  },
});

export async function requireAdminSession(): Promise<AdminSession | null> {
  // 1. Check Auth.js Google OAuth session
  try {
    const session = await auth();
    const email = session?.user?.email;
    if (email && isAdminEmailAllowed(email)) {
      return {
        email: email.toLowerCase(),
        name: session.user?.name || "Host Admin",
        mode: "google",
      };
    }
  } catch {
    // Fall through to dev cookie check only if locally enabled
  }

  // 2. Check dev-only HMAC cookie (strictly disabled in production/Vercel)
  if (isDevAuthBypassEnabled()) {
    try {
      const cookieStore = await cookies();
      const rawToken = cookieStore.get(DEV_ADMIN_COOKIE_NAME)?.value;
      if (rawToken) {
        const verified = verifyDevAdminToken(rawToken);
        if (verified) {
          return verified;
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Optional bearer-token auth for automated/scheduled pricing sync jobs
 * calling GET/POST /api/admin/pricing without a browser OAuth cookie.
 * Disabled whenever PRICING_SYNC_TOKEN is unset or shorter than 16 chars.
 */
export function isValidPricingSyncToken(request: Request): boolean {
  const configured = process.env.PRICING_SYNC_TOKEN?.trim();
  if (!configured || configured.length < 16) {
    return false;
  }

  const header = request.headers.get("authorization")?.trim();
  if (!header || !header.toLowerCase().startsWith("bearer ")) {
    return false;
  }

  const provided = header.slice(7).trim();
  if (!provided) return false;

  const expectedBuf = Buffer.from(configured, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
