import { db } from "@/db";
import { exchangeRates } from "@/db/schema";
import { eq, and } from "drizzle-orm";

const ECB_API_URL =
  "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=1&format=csvdata";

export async function getUsdToEurRate(date?: string): Promise<number> {
  const targetDate = date || new Date().toISOString().split("T")[0];

  const cached = await db
    .select()
    .from(exchangeRates)
    .where(
      and(
        eq(exchangeRates.fromCurrency, "USD"),
        eq(exchangeRates.toCurrency, "EUR"),
        eq(exchangeRates.date, targetDate)
      )
    )
    .limit(1);

  if (cached.length > 0) {
    return cached[0].rate;
  }

  const rate = await fetchEcbRate();

  await db.insert(exchangeRates).values({
    id: `usd-eur-${targetDate}`,
    fromCurrency: "USD",
    toCurrency: "EUR",
    rate,
    date: targetDate,
  });

  return rate;
}

async function fetchEcbRate(): Promise<number> {
  try {
    const response = await fetch(ECB_API_URL);
    if (!response.ok) {
      throw new Error(`ECB API returned ${response.status}`);
    }
    const csv = await response.text();
    const lines = csv.trim().split("\n");
    const lastLine = lines[lines.length - 1];
    const columns = lastLine.split(",");
    // The OBS_VALUE column is typically index 7 in ECB CSV format
    // This is the EUR per 1 USD rate — we need to invert it since ECB quotes USD/EUR
    const eurPerUsd = parseFloat(columns[7]);
    if (isNaN(eurPerUsd)) {
      throw new Error("Failed to parse ECB rate");
    }
    // ECB quotes how many USD per 1 EUR, so we invert for USD->EUR
    return 1 / eurPerUsd;
  } catch {
    // Fallback: return a recent approximate rate
    console.error("Failed to fetch ECB rate, using fallback");
    return 0.92;
  }
}

export function convertToEur(
  amount: number,
  currencyCode: string,
  rate: number
): number {
  if (currencyCode === "EUR") return amount;
  if (currencyCode === "USD") return amount * rate;
  return amount;
}
