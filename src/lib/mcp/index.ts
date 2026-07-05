import { defineMcp } from "@lovable.dev/mcp-js";
import pingTool from "./tools/ping";
import getWeddingTool from "./tools/get-wedding";

export default defineMcp({
  name: "noces-de-cana-mcp",
  title: "Noces de Cana",
  version: "0.1.0",
  instructions:
    "Tools for the Noces de Cana wedding platform. Use `ping` to verify connectivity. Use `get_wedding` to fetch a public wedding page by its slug.",
  tools: [pingTool, getWeddingTool],
});
