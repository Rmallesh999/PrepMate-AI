import { aiConfigStatus } from "@/lib/ai";
import { ok } from "@/lib/route";

export const dynamic = "force-dynamic";

export async function GET() {
  return ok(aiConfigStatus());
}
