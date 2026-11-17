import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

const PUBLIC_FIELDS = [
  "slug", "partner1_name", "partner2_name", "wedding_date", "ceremony_location", "ceremony_address", "ceremony_time",
  "reception_location", "reception_address", "reception_time", "dress_code", "welcome_message",
] as const;

export default defineTool({
  name: "get_wedding",
  title: "Get public wedding page",
  description:
    "Fetch the public information of a wedding page by its public slug (couple names, date, venues, welcome message).",
  inputSchema: {
    slug: z
      .string()
      .min(1)
      .describe("The wedding's public slug, e.g. 'julien-et-marie'."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug }) => {
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data: row, error } = await supabase.rpc("get_public_wedding", { _slug: slug });
    const w = row as Record<string, unknown> | null;
    const data = w
      ? Object.fromEntries(PUBLIC_FIELDS.map((k) => [k, w[k] ?? null]))
      : null;

    if (error) {
      return { content: [{ type: "text", text: `Error: ${error.message}` }], isError: true };
    }
    if (!data) {
      return { content: [{ type: "text", text: `No public wedding found for slug '${slug}'.` }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { wedding: data },
    };
  },
});
