const PAYSTACK_BASE_URL = "https://api.paystack.co";

export class PaystackError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
    this.name = "PaystackError";
  }
}

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new PaystackError("Paystack is not configured", 503);
  return key;
}

async function paystackRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.status) {
    throw new PaystackError(payload?.message || "Paystack request failed", response.status);
  }
  return payload as T;
}

interface PaystackInitResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    currency: string;
    channel: string;
    paid_at: string;
  };
}

export async function initializePayment(params: {
  email: string;
  amount: number;
  reference: string;
  callbackUrl: string;
  subaccount: string;
  metadata?: Record<string, unknown>;
}): Promise<PaystackInitResponse> {
  return paystackRequest<PaystackInitResponse>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amount * 100),
      reference: params.reference,
      callback_url: params.callbackUrl,
      subaccount: params.subaccount,
      bearer: "subaccount",
      metadata: params.metadata,
    }),
  });
}

export async function verifyPayment(reference: string): Promise<PaystackVerifyResponse> {
  return paystackRequest<PaystackVerifyResponse>(
    `/transaction/verify/${encodeURIComponent(reference)}`
  );
}

export async function listNigerianBanks() {
  return paystackRequest<{
    status: boolean;
    data: Array<{ name: string; code: string; slug: string }>;
  }>("/bank?country=nigeria&currency=NGN&type=nuban&perPage=100");
}

export async function resolveBankAccount(accountNumber: string, bankCode: string) {
  return paystackRequest<{
    status: boolean;
    data: { account_number: string; account_name: string; bank_id: number };
  }>(
    `/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`
  );
}

export async function createSubaccount(params: {
  businessName: string;
  bankCode: string;
  accountNumber: string;
  contactEmail: string;
  contactName: string;
  contactPhone?: string | null;
}) {
  return paystackRequest<{
    status: boolean;
    data: {
      subaccount_code: string;
      account_name: string;
      settlement_bank: string;
      is_verified: boolean;
    };
  }>("/subaccount", {
    method: "POST",
    body: JSON.stringify({
      business_name: params.businessName,
      settlement_bank: params.bankCode,
      account_number: params.accountNumber,
      percentage_charge: 1.5,
      description: "Quick Sales Hub marketplace seller",
      primary_contact_email: params.contactEmail,
      primary_contact_name: params.contactName,
      primary_contact_phone: params.contactPhone || undefined,
      metadata: JSON.stringify({ source: "quick-sales-hub" }),
    }),
  });
}

export function generatePaymentReference(): string {
  return `QSH-PAY-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
