import "server-only";
import { JWT } from "google-auth-library";
import { config } from "./config";

let client: JWT | null = null;

function getClient() {
  if (!client) {
    client = new JWT({
      email: config.saEmail,
      key: config.saKey,
      scopes: [
        "https://www.googleapis.com/auth/spreadsheets.readonly",
      ],
    });
  }
  return client;
}

async function gget<T>(url: string, revalidate: number): Promise<T> {
  const { token } = await getClient().getAccessToken();
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`Google ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

export type CalEvent = {
  id: string;
  summary?: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
  status?: string;
};

export async function readSheet(sheetId: string, range: string, revalidate = 300): Promise<string[][]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}?valueRenderOption=FORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`;
  const data = await gget<{ values?: string[][] }>(url, revalidate);
  return data.values || [];
}
