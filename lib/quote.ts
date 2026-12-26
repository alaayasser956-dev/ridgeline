export type QuoteRequest = {
  need: string;
  postcode: string;
  name: string;
  phone: string;
  email: string;
};

const POSTCODE =
  /^(GIR0AA|(?:[A-PR-UWYZ](?:\d{1,2}|\d[A-HJKPSTUW]|[A-HK-Y]\d{1,2}|[A-HK-Y]\d[ABEHMNPRVWXY]))\d[ABD-HJLNP-UW-Z]{2})$/;

/** Returns the postcode in its standard form ("SW1A 1AA"), or null if it is not valid. */
export function parsePostcode(input: string): string | null {
  const s = input.toUpperCase().replace(/\s+/g, "");
  return POSTCODE.test(s) ? `${s.slice(0, -3)} ${s.slice(-3)}` : null;
}

export function isUkPhone(input: string): boolean {
  const s = input.replace(/[\s().-]/g, "").replace(/^(\+44|0044)0?/, "0");
  return /^0[1-37-9]\d{8,9}$/.test(s);
}

export function isEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(input.trim());
}

/**
 * The one place a quote request leaves the site.
 *
 * It currently simulates success and sends nothing. To connect Supabase:
 *
 *   1. npm i @supabase/supabase-js
 *   2. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   3. Create a `quote_requests` table with an insert-only RLS policy
 *   4. Replace the simulated delay below with:
 *
 *      const supabase = createClient(url, anonKey);
 *      const { error } = await supabase.from("quote_requests").insert(request);
 *      if (error) throw error;
 *
 * Then update `quote.done` in content/site.ts, which tells visitors this is a demo.
 */
export async function submitQuote(request: QuoteRequest): Promise<void> {
  void request;
  await new Promise((resolve) => setTimeout(resolve, 600));
}
