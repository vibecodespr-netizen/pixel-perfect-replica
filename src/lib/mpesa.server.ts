// Safaricom Daraja (M-Pesa Express / STK push). Active only once the owner's keys are saved as secrets.
interface MpesaConfig { key: string; secret: string; shortcode: string; passkey: string; till: string | null; base: string; callbackToken: string }

export function mpesaConfig(): MpesaConfig | null {
  const key = process.env["MPESA_CONSUMER_KEY"];
  const secret = process.env["MPESA_CONSUMER_SECRET"];
  const shortcode = process.env["MPESA_SHORTCODE"];
  const passkey = process.env["MPESA_PASSKEY"];
  const callbackToken = process.env["MPESA_CALLBACK_TOKEN"];
  if (!key || !secret || !shortcode || !passkey || !callbackToken) return null;
  const live = process.env["MPESA_ENV"] === "production";
  return {
    key, secret, shortcode, passkey, callbackToken, till: process.env["MPESA_TILL_NUMBER"] ?? null,
    base: live ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke",
  };
}

function timestamp(): string {
  // Daraja expects YYYYMMDDHHmmss in East Africa Time.
  return new Date(Date.now() + 3 * 3600_000).toISOString().replace(/\D/g, "").slice(0, 14);
}

export type StkResult = { ok: true; checkoutRequestId: string } | { ok: false; message: string };

export async function stkPush(opts: { amount: number; phone: string; reference: string; origin: string }): Promise<StkResult> {
  const cfg = mpesaConfig();
  if (!cfg) return { ok: false, message: "M-Pesa is not set up yet." };
  try {
    const auth = await fetch(`${cfg.base}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${btoa(`${cfg.key}:${cfg.secret}`)}` },
    });
    if (!auth.ok) {
      console.error(`M-Pesa auth failed [${auth.status}]: ${await auth.text()}`);
      return { ok: false, message: "M-Pesa is unavailable right now." };
    }
    const { access_token } = (await auth.json()) as { access_token: string };
    const ts = timestamp();
    const response = await fetch(`${cfg.base}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        BusinessShortCode: cfg.shortcode,
        Password: btoa(`${cfg.shortcode}${cfg.passkey}${ts}`),
        Timestamp: ts,
        TransactionType: cfg.till ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
        Amount: Math.round(opts.amount),
        PartyA: opts.phone,
        PartyB: cfg.till ?? cfg.shortcode,
        PhoneNumber: opts.phone,
        CallBackURL: `${opts.origin}/api/public/mpesa/callback/${cfg.callbackToken}`,
        AccountReference: opts.reference,
        TransactionDesc: `DEW OPTICALS ${opts.reference}`,
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { ResponseCode?: string; CheckoutRequestID?: string; errorMessage?: string };
    if (!response.ok || body.ResponseCode !== "0" || !body.CheckoutRequestID) {
      console.error(`M-Pesa STK push failed [${response.status}]: ${JSON.stringify(body)}`);
      return { ok: false, message: "We could not send the M-Pesa prompt. Check the number and try again." };
    }
    return { ok: true, checkoutRequestId: body.CheckoutRequestID };
  } catch (error) {
    console.error("M-Pesa request failed", error);
    return { ok: false, message: "M-Pesa is unavailable right now." };
  }
}
