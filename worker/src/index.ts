import {
  computeCartBundleAdjustments,
  computeSpecPrice,
  getAssetPricing,
  getGalleryPackAllPrice,
  getServiceOptionPricing,
  parseServiceDraftId,
} from "../../src/data/pricing";
import { WORKSPACE_AND_SCRIPT_PRODUCTS } from "../../src/data/products";
import { TOWNSHIP_SERVICES } from "../../src/data/townshipServices";
import type {
  AssetGroupId,
  AssetItem,
  OrderDraftItem,
  SelectedAssetEntry,
} from "../../src/types/store";

export interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  ORDER_TTL_MINUTES: string;
  DANA_WEBHOOK_SECRET: string;
  ADMIN_SECRET: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

/** Authentic EMVCo static QRIS string decoded from Ernot Store */
const ERNOT_STATIC_QRIS =
  "00020101021126570011ID.DANA.WWW011893600915302451938902090245193890303UMI51440014ID.CO.QRIS.WWW0215ID10265207234240303UMI5204654053033605802ID5911Ernot Store6014Kab. Mojokerto6105613646304FDA6";

const VALID_ASSET_GROUPS = new Set<AssetGroupId>([
  "currency",
  "market",
  "statistic",
  "perks",
  "lab",
  "token",
  "kupon_booster",
  "bahan_bangunan",
  "tambang",
  "puzzle_booster",
  "decoration",
  "profile",
  "barn",
  "skin",
  "buildings",
  "stickers",
  "achievements",
]);

function deriveServerAssetMeta(
  group: AssetGroupId,
  itemPath: string,
  displayName: string,
): AssetItem {
  const filename = itemPath.split("/").pop()?.replace(/\.webp$/i, "") ?? "";
  let s = "Semua";
  let c = filename;
  if (group === "currency") {
    c = itemPath.toLowerCase().includes("cash") ? "Cash" : "Coin";
  } else if (group === "kupon_booster") {
    s =
      filename.startsWith("coupon") || filename.startsWith("free")
        ? "Kupon"
        : "Booster";
  } else if (group === "tambang") {
    s = filename.endsWith("bullion") ? "Batangan" : "Alat Tambang";
  } else if (group === "profile") {
    s = itemPath.includes("/profile/Namestyle/") ? "Namestyle" : "Frame";
  }
  return {
    p: itemPath,
    n: displayName || filename || group,
    c,
    s,
  };
}

const ALLOWED_DANA_PACKAGES = new Set([
  "id.dana",
  "id.dana.biz",
  "id.dana.merchant",
  "dana",
]);

const adminAuthFailures = new Map<string, { count: number; blockedUntil: number }>();

function adminJsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function corsHeaders(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = (env.ALLOWED_ORIGINS || "https://store.pevitaworkspace.my.id")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const matchedOrigin = allowed.includes(origin) ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": matchedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-Webhook-Secret, X-Admin-Secret",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(
  request: Request,
  env: Env,
  data: unknown,
  status = 200,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(request, env),
    },
  });
}

async function timingSafeTokenEqual(
  provided: string,
  expected: string,
): Promise<boolean> {
  if (!provided || !expected) return false;
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

function crc16ccitt(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i += 1) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function buildDynamicQris(baseQris: string, amountIdr: number): string {
  const idx63 = baseQris.indexOf("6304");
  const core = idx63 >= 0 ? baseQris.slice(0, idx63) : baseQris;
  const tags: Array<{ tag: string; val: string }> = [];
  let pos = 0;
  while (pos + 4 <= core.length) {
    const tag = core.slice(pos, pos + 2);
    const len = Number.parseInt(core.slice(pos + 2, pos + 4), 10);
    if (!Number.isFinite(len) || len < 0 || pos + 4 + len > core.length) break;
    tags.push({ tag, val: core.slice(pos + 4, pos + 4 + len) });
    pos += 4 + len;
  }

  const amtStr = String(Math.max(1, Math.round(amountIdr)));
  const outTags: Array<{ tag: string; val: string }> = [];
  let inserted54 = false;
  for (const t of tags) {
    if (t.tag === "01") {
      outTags.push({ tag: "01", val: "12" });
    } else if (t.tag === "54") {
      outTags.push({ tag: "54", val: amtStr });
      inserted54 = true;
    } else if (t.tag === "58" && !inserted54) {
      outTags.push({ tag: "54", val: amtStr });
      inserted54 = true;
      outTags.push(t);
    } else {
      outTags.push(t);
    }
  }
  if (!inserted54) {
    outTags.push({ tag: "54", val: amtStr });
  }
  const encoded =
    outTags
      .map((t) => `${t.tag}${String(t.val.length).padStart(2, "0")}${t.val}`)
      .join("") + "6304";
  return encoded + crc16ccitt(encoded);
}

function generateSecureOrderId(): string {
  const now = new Date();
  const yymmdd =
    String(now.getUTCFullYear()).slice(-2) +
    String(now.getUTCMonth() + 1).padStart(2, "0") +
    String(now.getUTCDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const b of bytes) {
    suffix += chars[b % chars.length];
  }
  return `PVT-${yymmdd}-${suffix}`;
}

function parseDanaNotificationAmount(text: string): number | null {
  if (!text || text.trim().length === 0) return null;
  const lower = text.toLowerCase();

  // Reject outgoing transactions or non-settled status messages
  const outgoingKeywords = [
    "berhasil kirim",
    "kirim uang",
    "kirim ke",
    "transfer ke",
    "keluar",
    "pembayaran berhasil ke",
    "tagihan gagal",
    "top up gagal",
    "dibatalkan",
    "kadaluarsa",
    "menunggu pembayaran",
  ];
  if (outgoingKeywords.some((kw) => lower.includes(kw))) {
    return null;
  }

  // Strict merchant whitelist matching Ernot Store DANA QRIS notifications
  if (!lower.includes("pembayaran masuk") || !lower.includes("ernot store")) {
    return null;
  }

  // Match Rp50.142, Rp 50.142, IDR 50,142, Rp50.142,00, etc.
  const regex = /(?:rp\.?\s*|idr\s*)([0-9]{1,3}(?:[.,][0-9]{3})+|[0-9]+)(?:[.,]([0-9]{2}))?(?![0-9])/gi;
  const matches = Array.from(text.matchAll(regex));
  if (matches.length === 0) {
    return null;
  }

  const rawNum = matches[0][1].replace(/[.,]/g, "");
  const parsed = Number.parseInt(rawNum, 10);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 500_000_000) {
    return null;
  }
  return parsed;
}

function extractPayerHint(text: string): string {
  const match = text.match(/\bdari\s+([A-Za-z0-9 ._'-]{2,40})/i);
  return match ? match[1].trim() : "DANA QRIS";
}

interface VerifiedCheckoutLine {
  productName: string;
  variantLabel: string;
  quantity: number;
  subtotal: number;
  targetPrimary: string;
}

function resolveVerifiedCheckout(payload: {
  draftItems: unknown[];
  selectedAssets: unknown[];
  townshipTarget: string;
}): {
  lines: VerifiedCheckoutLine[];
  baseAmount: number;
  bundleSummary: string;
  hasQuoteItems: boolean;
} {
  const verifiedDrafts: OrderDraftItem[] = [];
  const verifiedAssets: SelectedAssetEntry[] = [];
  const lines: VerifiedCheckoutLine[] = [];
  let rawTotal = 0;
  let hasQuoteItems = false;

  for (const rawItem of payload.draftItems) {
    if (!rawItem || typeof rawItem !== "object") continue;
    const item = rawItem as Record<string, unknown>;
    const id = typeof item.id === "string" ? item.id : "";
    const qty = Math.max(1, Math.min(10_000_000, Math.round(Number(item.quantity) || 1)));
    const targetInfo =
      typeof item.targetInfo === "string" ? item.targetInfo.trim() : "";

    if (id.startsWith("dp-")) {
      const rest = id.slice(3);
      for (const prod of WORKSPACE_AND_SCRIPT_PRODUCTS) {
        if (!rest.startsWith(`${prod.id}-`)) continue;
        const afterProd = rest.slice(prod.id.length + 1);
        const variant = prod.variants.find((v) =>
          afterProd.startsWith(`${v.id}-`) || afterProd === v.id,
        );
        if (variant) {
          const subtotal = variant.price * qty;
          rawTotal += subtotal;
          verifiedDrafts.push({
            id,
            title: prod.name,
            subtitle: variant.label,
            price: variant.price,
            quantity: qty,
            targetInfo,
          });
          lines.push({
            productName: prod.name,
            variantLabel: variant.label,
            quantity: qty,
            subtotal,
            targetPrimary: targetInfo || payload.townshipTarget || "-",
          });
        }
        break;
      }
      continue;
    }

    const parsedTs = parseServiceDraftId(id);
    if (parsedTs) {
      const svc = TOWNSHIP_SERVICES.find((s) => s.id === parsedTs.serviceId);
      if (!svc || !svc.items.includes(parsedTs.optionLabel)) continue;
      const spec = getServiceOptionPricing(svc.id, parsedTs.optionLabel);
      const effectiveQty = spec.mode === "unit" ? 1 : qty;
      const subtotal = computeSpecPrice(spec, effectiveQty);
      const isFreeBonus = spec.mode === "unit" && spec.basePrice === 0;
      if (subtotal <= 0 && !isFreeBonus) {
        hasQuoteItems = true;
      }
      rawTotal += subtotal;
      verifiedDrafts.push({
        id,
        title: svc.title,
        subtitle: parsedTs.optionLabel,
        quantity: effectiveQty,
        targetInfo,
      });
      lines.push({
        productName: svc.title,
        variantLabel: parsedTs.optionLabel,
        quantity: effectiveQty,
        subtotal,
        targetPrimary: targetInfo || payload.townshipTarget || "-",
      });
    }
  }

  for (const rawAsset of payload.selectedAssets) {
    if (!rawAsset || typeof rawAsset !== "object") continue;
    const entry = rawAsset as Record<string, unknown>;
    const group = entry.group as AssetGroupId;
    if (!VALID_ASSET_GROUPS.has(group)) continue;
    const packId = typeof entry.packId === "string" ? entry.packId : undefined;
    const qty = Math.max(
      1,
      Math.min(100_000_000, Math.round(Number(entry.quantity) || 1)),
    );
    const rawItemObj =
      entry.item && typeof entry.item === "object"
        ? (entry.item as Record<string, unknown>)
        : null;
    const itemPath = typeof rawItemObj?.p === "string" ? rawItemObj.p : "";
    const rawName = typeof rawItemObj?.n === "string" ? rawItemObj.n.trim() : "";

    if (packId && packId.startsWith(`all:${group}:`)) {
      const sub = packId.split(":")[2] ?? "Semua";
      const packPrice = getGalleryPackAllPrice(group, sub);
      if (packPrice <= 0) hasQuoteItems = true;
      rawTotal += packPrice;
      const packItem: AssetItem = {
        p: itemPath,
        n: sub !== "Semua" ? `Semua ${group} (${sub})` : `Semua ${group}`,
        c: "ALL",
        s: sub,
      };
      verifiedAssets.push({
        group,
        packId,
        item: packItem,
        quantity: qty,
        modeLabel: `All ${qty.toLocaleString("id-ID")} Item`,
      });
      lines.push({
        productName: packItem.n,
        variantLabel: `${group} · All Pack`,
        quantity: 1,
        subtotal: packPrice,
        targetPrimary: payload.townshipTarget || "-",
      });
      continue;
    }

    if (!itemPath.startsWith("/township/")) continue;
    const realItem = deriveServerAssetMeta(group, itemPath, rawName);
    const spec = getAssetPricing(group, realItem);
    const effectiveQty = spec.mode === "unit" ? 1 : qty;
    const subtotal = computeSpecPrice(spec, effectiveQty);
    if (subtotal <= 0) hasQuoteItems = true;
    rawTotal += subtotal;
    verifiedAssets.push({
      group,
      item: realItem,
      quantity: effectiveQty,
    });
    lines.push({
      productName: realItem.n,
      variantLabel: group,
      quantity: effectiveQty,
      subtotal,
      targetPrimary: payload.townshipTarget || "-",
    });
  }

  const adjustments = computeCartBundleAdjustments(verifiedDrafts, verifiedAssets);
  const totalDiscount = adjustments.reduce((s, a) => s + a.discount, 0);
  const baseAmount = Math.max(0, rawTotal - totalDiscount);
  const bundleSummary = adjustments
    .map((a) => `${a.labelId} (-Rp ${a.discount.toLocaleString("id-ID")})`)
    .join(", ");

  return { lines, baseAmount, bundleSummary, hasQuoteItems };
}

async function allocateUniquePayAmount(
  db: D1Database,
  baseAmount: number,
): Promise<{ uniqueCode: number; payAmount: number }> {
  const nowIso = new Date().toISOString();
  const activeRows = await db
    .prepare(
      "SELECT pay_amount FROM orders WHERE status = 'PENDING' AND expires_at > ?",
    )
    .bind(nowIso)
    .all<{ pay_amount: number }>();

  const activeAmounts = new Set(
    (activeRows.results ?? []).map((r) => Number(r.pay_amount)),
  );

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const buf = new Uint16Array(1);
    crypto.getRandomValues(buf);
    const uniqueCode = 100 + (buf[0] % 101); // 100..200
    const payAmount = baseAmount + uniqueCode;
    if (!activeAmounts.has(payAmount)) {
      return { uniqueCode, payAmount };
    }
  }

  for (let code = 100; code <= 200; code += 1) {
    if (!activeAmounts.has(baseAmount + code)) {
      return { uniqueCode: code, payAmount: baseAmount + code };
    }
  }
  for (let code = 201; code <= 999; code += 1) {
    if (!activeAmounts.has(baseAmount + code)) {
      return { uniqueCode: code, payAmount: baseAmount + code };
    }
  }
  throw new Error("Unable to allocate unique payment code");
}

async function notifyTelegram(env: Env, text: string): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  try {
    await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          parse_mode: "HTML",
        }),
      },
    );
  } catch (err) {
    console.error(
      JSON.stringify({
        event: "telegram_notify_failed",
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (request.method === "GET" && path === "/api/health") {
        ctx.waitUntil(
          (async () => {
            const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
            await env.DB.prepare(
              "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
            )
              .bind(cutoff24h)
              .run();
          })(),
        );

        return jsonResponse(request, env, {
          ok: true,
          service: "pevita-store-pay",
          now: new Date().toISOString(),
        });
      }

      if (request.method === "POST" && path === "/api/checkout") {
        const body = (await request.json().catch(() => null)) as Record<
          string,
          unknown
        > | null;
        if (!body) {
          ctx.waitUntil(
          (async () => {
            const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
            await env.DB.prepare(
              "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
            )
              .bind(cutoff24h)
              .run();
          })(),
        );

        return jsonResponse(request, env, { error: "Invalid JSON body" }, 400);
        }

        const draftItems = Array.isArray(body.draftItems) ? body.draftItems : [];
        const selectedAssets = Array.isArray(body.selectedAssets)
          ? body.selectedAssets
          : [];
        const buyerContact =
          typeof body.buyerContact === "string" ? body.buyerContact.trim() : "";
        const townshipTarget =
          typeof body.townshipTarget === "string"
            ? body.townshipTarget.trim()
            : "";
        const paymentMethod =
          typeof body.paymentMethod === "string" ? body.paymentMethod : "qris";
        const paymentMethodName =
          typeof body.paymentMethodName === "string"
            ? body.paymentMethodName.trim()
            : "QRIS (DANA Ernot Store)";
        const note = typeof body.note === "string" ? body.note.trim() : "";
        const lang = body.lang === "en" ? "en" : "id";

        if (!buyerContact) {
          return jsonResponse(
            request,
            env,
            { error: "WhatsApp contact is required" },
            400,
          );
        }

        const verified = resolveVerifiedCheckout({
          draftItems,
          selectedAssets,
          townshipTarget,
        });

        if (verified.lines.length === 0) {
          return jsonResponse(
            request,
            env,
            { error: "Cart items could not be verified" },
            400,
          );
        }

        const now = new Date();
        const ttlMinutes = Math.max(
          10,
          Number.parseInt(env.ORDER_TTL_MINUTES || "45", 10) || 45,
        );
        const expiresAt = new Date(
          now.getTime() + ttlMinutes * 60_000,
        ).toISOString();
        const createdAt = now.toISOString();
        const orderId = generateSecureOrderId();

        let status: "PENDING" | "QUOTE" = "PENDING";
        let uniqueCode = 0;
        let payAmount = verified.baseAmount;
        let qrisPayload: string | null = null;

        if (verified.baseAmount <= 0 || verified.hasQuoteItems) {
          status = "QUOTE";
          uniqueCode = 0;
          payAmount = verified.baseAmount;
        } else if (paymentMethod === "qris") {
          const allocated = await allocateUniquePayAmount(
            env.DB,
            verified.baseAmount,
          );
          uniqueCode = allocated.uniqueCode;
          payAmount = allocated.payAmount;
          qrisPayload = buildDynamicQris(ERNOT_STATIC_QRIS, payAmount);
        }

        const mergedNote = [note, verified.bundleSummary].filter(Boolean).join(" | ");

        await env.DB.prepare(
          `INSERT INTO orders (
            order_id, status, base_amount, unique_code, pay_amount,
            qris_payload, payment_method, payment_method_name,
            buyer_contact, township_target, note, items_json,
            lang, created_at, expires_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(
            orderId,
            status,
            verified.baseAmount,
            uniqueCode,
            payAmount,
            qrisPayload,
            paymentMethod,
            paymentMethodName,
            buyerContact,
            townshipTarget || "-",
            mergedNote || null,
            JSON.stringify(verified.lines),
            lang,
            createdAt,
            expiresAt,
          )
          .run();

        console.log(
          JSON.stringify({
            event: "order_created",
            orderId,
            status,
            baseAmount: verified.baseAmount,
            uniqueCode,
            payAmount,
            paymentMethod,
          }),
        );

        ctx.waitUntil(
          (async () => {
            const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
            await env.DB.prepare(
              "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
            )
              .bind(cutoff24h)
              .run();
          })(),
        );

        return jsonResponse(request, env, {
          ok: true,
          order: {
            orderId,
            status,
            baseAmount: verified.baseAmount,
            uniqueCode,
            payAmount,
            qrisPayload,
            paymentMethod,
            paymentMethodName,
            buyerContact,
            townshipTarget: townshipTarget || "-",
            note: mergedNote || undefined,
            bundleSummary: verified.bundleSummary || undefined,
            items: verified.lines,
            createdAt,
            expiresAt,
          },
        });
      }

      const orderMatch = path.match(/^\/api\/orders\/([A-Za-z0-9-]+)$/);
      if (request.method === "GET" && orderMatch) {
        const orderId = orderMatch[1];
        const row = await env.DB.prepare(
          `SELECT order_id, status, base_amount, unique_code, pay_amount, qris_payload,
                  payment_method, payment_method_name, buyer_contact, township_target,
                  note, payer_sender, paid_at, created_at, expires_at
           FROM orders WHERE order_id = ?`,
        )
          .bind(orderId)
          .first<Record<string, unknown>>();

        if (!row) {
          ctx.waitUntil(
          (async () => {
            const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
            await env.DB.prepare(
              "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
            )
              .bind(cutoff24h)
              .run();
          })(),
        );

        return jsonResponse(request, env, { error: "Order not found" }, 404);
        }

        let currentStatus = String(row.status);
        const nowIso = new Date().toISOString();
        if (
          currentStatus === "PENDING" &&
          typeof row.expires_at === "string" &&
          row.expires_at <= nowIso
        ) {
          await env.DB.prepare(
            "UPDATE orders SET status = 'EXPIRED' WHERE order_id = ? AND status = 'PENDING'",
          )
            .bind(orderId)
            .run();
          currentStatus = "EXPIRED";
        }

        ctx.waitUntil(
          (async () => {
            const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
            await env.DB.prepare(
              "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
            )
              .bind(cutoff24h)
              .run();
          })(),
        );

        return jsonResponse(request, env, {
          ok: true,
          order: {
            orderId: row.order_id,
            status: currentStatus,
            baseAmount: row.base_amount,
            uniqueCode: row.unique_code,
            payAmount: row.pay_amount,
            qrisPayload: row.qris_payload,
            paymentMethod: row.payment_method,
            paymentMethodName: row.payment_method_name,
            buyerContact: row.buyer_contact,
            townshipTarget: row.township_target,
            note: row.note,
            payerSender: row.payer_sender,
            paidAt: row.paid_at,
            createdAt: row.created_at,
            expiresAt: row.expires_at,
          },
        });
      }

      if (request.method === "POST" && path === "/webhook/dana") {
        const bearer = (request.headers.get("Authorization") ?? "").replace(
          /^Bearer\s+/i,
          "",
        );
        const providedSecret =
          request.headers.get("X-Webhook-Secret")?.trim() || bearer.trim();

        const validSecret = await timingSafeTokenEqual(
          providedSecret,
          env.DANA_WEBHOOK_SECRET,
        );
        if (!validSecret) {
          console.error(JSON.stringify({ event: "webhook_unauthorized" }));
          ctx.waitUntil(
          (async () => {
            const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
            await env.DB.prepare(
              "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
            )
              .bind(cutoff24h)
              .run();
          })(),
        );

        return jsonResponse(request, env, { error: "Unauthorized" }, 401);
        }

        const rawBodyText = await request.text();
        let notifText = rawBodyText;
        let packageName = "";
        let explicitAmount = 0;

        try {
          const parsedJson = JSON.parse(rawBodyText) as Record<string, unknown>;
          packageName = String(
            parsedJson.package_name ?? parsedJson.package ?? parsedJson.app ?? "",
          )
            .trim()
            .toLowerCase();
          const titlePart =
            typeof parsedJson.title === "string" ? parsedJson.title : "";
          const bodyPart =
            typeof parsedJson.text === "string"
              ? parsedJson.text
              : typeof parsedJson.bigText === "string"
                ? parsedJson.bigText
                : typeof parsedJson.message === "string"
                  ? parsedJson.message
                  : typeof parsedJson.msg === "string"
                    ? parsedJson.msg
                    : "";
          notifText = [titlePart, bodyPart].filter(Boolean).join(" ").trim() || rawBodyText;
          if (typeof parsedJson.amount === "number" && parsedJson.amount > 0) {
            explicitAmount = Math.round(parsedJson.amount);
          }
        } catch {
          // Plain text webhook body supported directly
        }

        if (
          packageName &&
          !ALLOWED_DANA_PACKAGES.has(packageName) &&
          !packageName.includes("dana")
        ) {
          await env.DB.prepare(
            "INSERT INTO webhook_logs (source, amount, matched_order_id, raw_text, created_at) VALUES (?, ?, ?, ?, ?)",
          )
            .bind(
              `rejected:${packageName}`,
              null,
              "REJECTED_APP",
              notifText.slice(0, 500),
              new Date().toISOString(),
            )
            .run();
          return jsonResponse(
            request,
            env,
            { ok: false, matched: false, reason: "Non-DANA notification package rejected" },
            403,
          );
        }

        const amount =
          explicitAmount > 0 ? explicitAmount : parseDanaNotificationAmount(notifText);
        const nowIso = new Date().toISOString();

        if (!amount) {
          await env.DB.prepare(
            "INSERT INTO webhook_logs (source, amount, matched_order_id, raw_text, created_at) VALUES (?, ?, ?, ?, ?)",
          )
            .bind(
              packageName || "dana",
              null,
              "NO_AMOUNT",
              notifText.slice(0, 500),
              nowIso,
            )
            .run();
          ctx.waitUntil(
          (async () => {
            const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
            await env.DB.prepare(
              "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
            )
              .bind(cutoff24h)
              .run();
          })(),
        );

        return jsonResponse(request, env, {
            ok: true,
            matched: false,
            reason: "No valid incoming amount found",
          });
        }

        let candidate = await env.DB.prepare(
          `SELECT order_id, base_amount, pay_amount, buyer_contact, township_target, items_json, status
           FROM orders
           WHERE status = 'PENDING' AND pay_amount = ? AND expires_at > ?
           ORDER BY created_at DESC LIMIT 1`,
        )
          .bind(amount, nowIso)
          .first<Record<string, unknown>>();

        let matchedViaGrace = false;
        if (!candidate) {
          // 30-minute post-expiry grace window so delayed DANA / NotifyHook signals still settle automatically
          const graceCutoffIso = new Date(Date.now() - 30 * 60_000).toISOString();
          candidate = await env.DB.prepare(
            `SELECT order_id, base_amount, pay_amount, buyer_contact, township_target, items_json, status
             FROM orders
             WHERE status IN ('PENDING', 'EXPIRED') AND pay_amount = ? AND expires_at > ?
             ORDER BY created_at DESC LIMIT 1`,
          )
            .bind(amount, graceCutoffIso)
            .first<Record<string, unknown>>();
          if (candidate) matchedViaGrace = true;
        }

        if (!candidate) {
          await env.DB.prepare(
            "INSERT INTO webhook_logs (source, amount, matched_order_id, raw_text, created_at) VALUES (?, ?, ?, ?, ?)",
          )
            .bind(
              packageName || "dana",
              amount,
              "UNMATCHED",
              notifText.slice(0, 500),
              nowIso,
            )
            .run();
          return adminJsonResponse({
            ok: true,
            matched: false,
            amount,
            reason: "No active pending invoice with this amount",
          });
        }

        const orderId = String(candidate.order_id);
        const payerSender = extractPayerHint(notifText);

        await env.DB.prepare(
          `UPDATE orders
           SET status = 'PAID', paid_at = ?, payer_sender = ?, webhook_raw = ?
           WHERE order_id = ? AND status IN ('PENDING', 'EXPIRED')`,
        )
          .bind(nowIso, payerSender, notifText.slice(0, 500), orderId)
          .run();

        await env.DB.prepare(
          "INSERT INTO webhook_logs (source, amount, matched_order_id, raw_text, created_at) VALUES (?, ?, ?, ?, ?)",
        )
          .bind(
            matchedViaGrace ? `${packageName || "dana"}:grace` : packageName || "dana",
            amount,
            orderId,
            notifText.slice(0, 500),
            nowIso,
          )
          .run();

        console.log(
          JSON.stringify({
            event: "order_paid",
            orderId,
            amount,
            payerSender,
            grace: matchedViaGrace,
          }),
        );

        const tgMessage = [
          `<b>PEMBAYARAN DANA MASUK (LUNAS)</b>`,
          `Order: <code>${orderId}</code>`,
          `Nominal: <b>Rp ${amount.toLocaleString("id-ID")}</b>`,
          `WA Pembeli: ${String(candidate.buyer_contact ?? "-")}`,
          `Kota/Target: ${String(candidate.township_target ?? "-")}`,
          `Pengirim: ${payerSender}`,
        ].join("\n");
        ctx.waitUntil(notifyTelegram(env, tgMessage));

        return adminJsonResponse({
          ok: true,
          matched: true,
          grace: matchedViaGrace,
          orderId,
          payAmount: amount,
          paidAt: nowIso,
        });
      }

      if (path.startsWith("/api/admin/")) {
        const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
        const nowMs = Date.now();
        const failState = adminAuthFailures.get(clientIp);
        if (failState && failState.blockedUntil > nowMs) {
          return adminJsonResponse(
            { error: "Too many failed attempts. Try again later." },
            429,
          );
        }

        const providedAdmin =
          request.headers.get("X-Admin-Secret")?.trim() ||
          (request.headers.get("Authorization") ?? "")
            .replace(/^Bearer\s+/i, "")
            .trim();
        const validAdmin = await timingSafeTokenEqual(
          providedAdmin,
          env.ADMIN_SECRET,
        );
        if (!validAdmin) {
          const nextCount = (failState?.count ?? 0) + 1;
          adminAuthFailures.set(clientIp, {
            count: nextCount,
            blockedUntil: nextCount >= 5 ? nowMs + 5 * 60_000 : 0,
          });
          return adminJsonResponse({ error: "Unauthorized" }, 401);
        }
        adminAuthFailures.delete(clientIp);

        if (request.method === "GET" && path === "/api/admin/orders") {
          const cutoff24h = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
          const cutoffLogs7d = new Date(Date.now() - 7 * 24 * 60 * 60_000).toISOString();
          await env.DB.prepare(
            "DELETE FROM orders WHERE COALESCE(paid_at, created_at) < ?",
          )
            .bind(cutoff24h)
            .run();
          await env.DB.prepare("DELETE FROM webhook_logs WHERE created_at < ?")
            .bind(cutoffLogs7d)
            .run();

          const rows = await env.DB.prepare(
            `SELECT order_id, status, base_amount, unique_code, pay_amount,
                    payment_method, payment_method_name, buyer_contact, township_target,
                    note, items_json, payer_sender, paid_at, created_at, expires_at
             FROM orders ORDER BY created_at DESC LIMIT 50`,
          ).all();
          const logs = await env.DB.prepare(
            "SELECT id, source, amount, matched_order_id, raw_text, created_at FROM webhook_logs ORDER BY id DESC LIMIT 30",
          ).all();
          return adminJsonResponse({
            ok: true,
            serverNow: new Date().toISOString(),
            orders: rows.results ?? [],
            webhookLogs: logs.results ?? [],
          });
        }

        if (request.method === "POST" && path === "/api/admin/mark-paid") {
          const body = (await request.json().catch(() => null)) as {
            orderId?: string;
            status?: "PAID" | "PROCESSED" | "EXPIRED" | "PENDING";
          } | null;
          const orderId = body?.orderId?.trim();
          if (!orderId) {
            return adminJsonResponse({ error: "orderId required" }, 400);
          }
          const allowed = new Set(["PAID", "PROCESSED", "EXPIRED", "PENDING"]);
          const nextStatus =
            body?.status && allowed.has(body.status) ? body.status : "PAID";
          const nowIso = new Date().toISOString();
          await env.DB.prepare(
            nextStatus === "PAID" || nextStatus === "PROCESSED"
              ? "UPDATE orders SET status = ?, paid_at = COALESCE(paid_at, ?), payer_sender = COALESCE(payer_sender, 'Admin Manual') WHERE order_id = ?"
              : "UPDATE orders SET status = ? WHERE order_id = ?",
          )
            .bind(
              ...(nextStatus === "PAID" || nextStatus === "PROCESSED"
                ? [nextStatus, nowIso, orderId]
                : [nextStatus, orderId]),
            )
            .run();
          return adminJsonResponse({
            ok: true,
            orderId,
            status: nextStatus,
            paidAt: nowIso,
          });
        }

        if (request.method === "POST" && path === "/api/admin/delete") {
          const body = (await request.json().catch(() => null)) as {
            orderId?: string;
            mode?: "EXPIRED" | "PROCESSED";
          } | null;
          const orderId = body?.orderId?.trim();
          if (orderId) {
            const res = await env.DB.prepare(
              "DELETE FROM orders WHERE order_id = ?",
            )
              .bind(orderId)
              .run();
            return adminJsonResponse({
              ok: true,
              deleted: res.meta?.changes ?? 0,
              orderId,
            });
          }
          if (body?.mode === "EXPIRED") {
            const nowIso = new Date().toISOString();
            const res = await env.DB.prepare(
              "DELETE FROM orders WHERE status = 'EXPIRED' OR (status = 'PENDING' AND expires_at <= ?)",
            )
              .bind(nowIso)
              .run();
            return adminJsonResponse({
              ok: true,
              deleted: res.meta?.changes ?? 0,
              mode: "EXPIRED",
            });
          }
          if (body?.mode === "PROCESSED") {
            const res = await env.DB.prepare(
              "DELETE FROM orders WHERE status = 'PROCESSED'",
            ).run();
            return adminJsonResponse({
              ok: true,
              deleted: res.meta?.changes ?? 0,
              mode: "PROCESSED",
            });
          }
          return adminJsonResponse({ error: "orderId or mode required" }, 400);
        }
      }

      return jsonResponse(request, env, { error: "Not found" }, 404);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      console.error(
        JSON.stringify({
          event: "worker_unhandled_error",
          path,
          error: msg,
        }),
      );
      return jsonResponse(request, env, { error: "Internal server error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
