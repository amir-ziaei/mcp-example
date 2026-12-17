import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";

const handler = createMcpHandler(() => {
  const server = new McpServer({ name: "hello-mcp", version: "1.0.0" });
  server.registerTool("hello", { description: "Says hello" }, () => ({
    content: [{ type: "text", text: "Hello, world!" }],
  }));
  return server;
});

export default { fetch: (request: Request) => handler.fetch(request) };
