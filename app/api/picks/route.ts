import { guestDb, rateLimited } from "../../../lib/server.ts";

export const dynamic = "force-dynamic";

/** The owner's recommendations, as shown on the guest receipt. Public text only. */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (rateLimited(request.headers, "picks", 120)) return Response.json({}, { status: 429, headers });
  try {
    const { data } = await guestDb()
      .from("website_picks")
      .select("vegItem:veg_item, nonVegItem:non_veg_item, message")
      .single()
      .throwOnError();
    return Response.json(data, { headers });
  } catch (error) {
    console.error("Picks not loaded:", (error as { code?: string }).code || (error as Error).name);
    return Response.json({}, { status: 503, headers });
  }
}
