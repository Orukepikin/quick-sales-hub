import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase";

const bucket = "business-verification-private";
const table = "business_verifications";
const reply = (body: object, status = 200) => NextResponse.json(body, {
  status,
  headers: { "Cache-Control": "no-store" },
});

async function actor(req: NextRequest) {
  const token = getUserFromRequest(req);
  if (!token) return null;
  const user = await prisma.user.findUnique({
    where: { id: token.userId },
    select: { id: true, role: true, isBanned: true },
  });
  return user && !user.isBanned ? user : null;
}

export async function GET(req: NextRequest) {
  const user = await actor(req);
  if (!user) return reply({ error: "Unauthorized" }, 401);
  const mode = req.nextUrl.searchParams.get("mode");
  if (!mode) {
    const { data, error } = await supabaseAdmin.from(table)
      .select("status,submitted_at,reviewed_at").eq("user_id", user.id).maybeSingle();
    return error ? reply({ error: "Could not load verification" }, 500) : reply({ verification: data });
  }
  if (user.role !== "ADMIN") return reply({ error: "Forbidden" }, 403);
  const target = req.nextUrl.searchParams.get("userId");
  if (mode === "documents" && target) {
    const { data, error } = await supabaseAdmin.from(table)
      .select("cac_object_path,address_object_path").eq("user_id", target).maybeSingle();
    if (error) return reply({ error: "Could not load documents" }, 500);
    if (!data) return reply({ error: "Submission not found" }, 404);
    const signed = await supabaseAdmin.storage.from(bucket)
      .createSignedUrls([data.cac_object_path, data.address_object_path], 60);
    if (signed.error || signed.data?.some(file => !file.signedUrl)) {
      return reply({ error: "Could not open documents" }, 500);
    }
    return reply({ documents: signed.data?.map(file => file.signedUrl) });
  }
  if (mode !== "queue") return reply({ error: "Invalid request" }, 400);
  const offset = Number(req.nextUrl.searchParams.get("offset") || 0);
  if (!Number.isSafeInteger(offset) || offset < 0) return reply({ error: "Invalid offset" }, 400);
  const { data, error } = await supabaseAdmin.from(table)
    .select("user_id,status,submitted_at,reviewed_at")
    .order("submitted_at", { ascending: false }).order("user_id").range(offset, offset + 49);
  return error ? reply({ error: "Could not load queue" }, 500) : reply({ submissions: data });
}

async function document(file: FormDataEntryValue | null) {
  if (!file || typeof file === "string" || file.size < 5 || file.size > 1_500_000) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = bytes.subarray(0, 5).toString() === "%PDF-" ? "application/pdf"
    : bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "image/png"
    : bytes.subarray(0, 3).toString("hex") === "ffd8ff" ? "image/jpeg" : null;
  return mime && file.type === mime ? { bytes, mime } : null;
}

export async function POST(req: NextRequest) {
  const user = await actor(req);
  if (!user) return reply({ error: "Unauthorized" }, 401);
  const form = await req.formData().catch(() => null);
  const cac = await document(form?.get("cac") ?? null);
  const address = await document(form?.get("address") ?? null);
  if (!cac || !address || cac.bytes.equals(address.bytes)) {
    return reply({ error: "Provide two distinct PDF, PNG, or JPEG documents, up to 1.5 MB each." }, 400);
  }

  const { data: prior, error: readError } = await supabaseAdmin.from(table)
    .select("status,cac_object_path,address_object_path").eq("user_id", user.id).maybeSingle();
  if (readError) return reply({ error: "Could not load verification" }, 500);
  if (prior && !["REJECTED", "REVOKED"].includes(prior.status)) {
    return reply({ error: "You already have a pending or approved submission." }, 409);
  }

  const paths = [`${user.id}/${randomUUID()}`, `${user.id}/${randomUUID()}`];
  const storage = supabaseAdmin.storage.from(bucket);
  const files = [cac, address];
  for (let i = 0; i < files.length; i++) {
    const { error } = await storage.upload(paths[i], files[i].bytes, { contentType: files[i].mime });
    if (error) {
      await storage.remove(paths);
      return reply({ error: "Could not upload verification documents." }, 500);
    }
  }

  const values = {
    cac_object_path: paths[0], address_object_path: paths[1],
    status: "PENDING", reviewed_by: null, reviewed_at: null, submitted_at: new Date().toISOString(),
  };
  const result = prior
    ? await supabaseAdmin.from(table).update(values).eq("user_id", user.id)
        .eq("status", prior.status).eq("cac_object_path", prior.cac_object_path).select("status").maybeSingle()
    : await supabaseAdmin.from(table).insert({ user_id: user.id, ...values }).select("status").single();
  if (result.error || !result.data) {
    await storage.remove(paths);
    return reply({ error: "Could not save submission. Refresh your verification status before retrying." }, result.error && result.error.code !== "23505" ? 500 : 409);
  }
  if (prior) await storage.remove([prior.cac_object_path, prior.address_object_path]);
  return reply({ verification: result.data }, 201);
}

export async function PATCH(req: NextRequest) {
  const user = await actor(req);
  if (!user) return reply({ error: "Unauthorized" }, 401);
  if (user.role !== "ADMIN") return reply({ error: "Forbidden" }, 403);
  const body = await req.json().catch(() => null);
  if (typeof body?.userId !== "string" || body.userId === user.id ||
      typeof body.submittedAt !== "string" ||
      !["APPROVED", "REJECTED", "REVOKED"].includes(body.status)) {
    return reply({ error: "Invalid review decision" }, 400);
  }
  const { data, error } = await supabaseAdmin.from(table).update({
    status: body.status, reviewed_by: user.id, reviewed_at: new Date().toISOString(),
  }).eq("user_id", body.userId).eq("submitted_at", body.submittedAt)
    .eq("status", body.status === "REVOKED" ? "APPROVED" : "PENDING")
    .select("status").maybeSingle();
  if (error) return reply({ error: "Could not save the decision" }, 500);
  return data ? reply({ verification: data }) : reply({ error: "Submission changed. Refresh and review again." }, 409);
}
