# hello-mcp

A minimal MCP server (one `hello` tool) in TypeScript, running on Cloudflare Workers.

```sh
npm install
npm run dev      # http://localhost:8787/mcp
npm run deploy   # https://hello-mcp.<your-subdomain>.workers.dev/mcp
```

Try it with the MCP Inspector: `npx @modelcontextprotocol/inspector`, then connect to the `/mcp` URL (Streamable HTTP).
