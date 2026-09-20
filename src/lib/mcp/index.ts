import { auth, defineMcp } from "@lovable.dev/mcp-js";
import pingTool from "./tools/ping";
import getWeddingTool from "./tools/get-wedding";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;

export default defineMcp({
  name: "noces-de-cana-mcp",
  title: "Noces de Cana",
  version: "0.1.0",
  instructions:
    "Tools for the Noces de Cana wedding platform. Use `ping` to verify connectivity. Use `get_wedding` to fetch a public wedding page by its slug. Requires an authenticated session.",
  // Require OAuth: only signed-in users of this app can call the MCP tools.
  auth: auth.oauth.issuer({
    issuer: `${supabaseUrl}/auth/v1`,
    acceptedAudiences: ["authenticated"],
    resourceName: "Noces de Cana MCP",
  }),
  tools: [pingTool, getWeddingTool],
});
