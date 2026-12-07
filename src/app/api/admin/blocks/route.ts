import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-auth";
import { parseIsoDateUtc } from "@/lib/pricing";
import { getStore } from "@/lib/store";
import type { OwnerBlock } from "@/types/booking";

export const dynamic = "force-dynamic";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const createBlockSchema = z.object({
  startDate: z.string().regex(ISO_DATE_RE, "startDate must be YYYY-MM-DD"),
  endDate: z.string().regex(ISO_DATE_RE, "endDate must be YYYY-MM-DD"),
  reason: z.string().trim().min(1, "Reason is required").max(200),
});

const deleteBlockSchema = z.object({
  id: z.string().trim().min(1, "Block ID is required").max(80),
});

export async function POST(request: Request) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = createBlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid owner block payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { startDate, endDate, reason } = parsed.data;
    try {
      const start = parseIsoDateUtc(startDate);
      const end = parseIsoDateUtc(endDate);
      if (end.getTime() <= start.getTime()) {
        return NextResponse.json(
          { error: "endDate must be after startDate." },
          { status: 400 }
        );
      }
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Invalid block dates." },
        { status: 400 }
      );
    }

    const block: OwnerBlock = {
      id: `blk_${crypto.randomBytes(6).toString("hex")}`,
      startDate,
      endDate,
      reason,
      createdBy: admin.email,
      createdAt: new Date().toISOString(),
    };

    const store = getStore();
    await store.addOwnerBlock(block);

    return NextResponse.json({ block }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/blocks] Error:", err);
    return NextResponse.json(
      { error: "Unable to create owner block." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const queryId = url.searchParams.get("id");
    let blockId = queryId;

    if (!blockId) {
      const body = await request.json().catch(() => null);
      const parsed = deleteBlockSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Block id is required." },
          { status: 400 }
        );
      }
      blockId = parsed.data.id;
    }

    const store = getStore();
    const deleted = await store.deleteOwnerBlock(blockId);
    if (!deleted) {
      return NextResponse.json(
        { error: "Owner block not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id: blockId }, { status: 200 });
  } catch (err) {
    console.error("[DELETE /api/admin/blocks] Error:", err);
    return NextResponse.json(
      { error: "Unable to delete owner block." },
      { status: 500 }
    );
  }
}
