import { api, defaultGame } from "@/lib/api";
import { apiOpen } from "@/lib/settings";
import { openApiDocument } from "@/lib/openapi";

// OpenAPI description of /api/v1, read by the documentation on /api. Its
// examples and "try it" requests use the first ranking of this site.
// Readable without a token, like /api.
export async function GET() {
  return api(async () => openApiDocument(await defaultGame(), !(await apiOpen())), true);
}
