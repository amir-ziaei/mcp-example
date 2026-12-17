import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { z } from "zod";

interface Env {
  MEMORY: KVNamespace;
}

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });

const createServer = (env: Env) => {
  const server = new McpServer({ name: "hello-mcp", version: "1.1.0" });

  // 1. A tool with input: Claude fills in `name` itself.
  server.registerTool(
    "greet",
    { description: "Greets someone by name", inputSchema: z.object({ name: z.string() }) },
    ({ name }) => text(`Hello, ${name}!`),
  );

  // 2. A tool that wraps an outside API (Open-Meteo, no key needed).
  server.registerTool(
    "weather",
    { description: "Current weather for a city", inputSchema: z.object({ city: z.string() }) },
    async ({ city }) => {
      const geo: any = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`,
      ).then((r) => r.json());
      const place = geo.results?.[0];
      if (!place) return text(`Couldn't find a city called "${city}".`);

      const { current: c }: any = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
          `&current=temperature_2m,apparent_temperature,wind_speed_10m`,
      ).then((r) => r.json());
      return text(
        `${place.name}, ${place.country}: ${c.temperature_2m}°C (feels like ${c.apparent_temperature}°C), wind ${c.wind_speed_10m} km/h`,
      );
    },
  );

  // 3. Memory that survives between chats, stored in Cloudflare KV.
  server.registerTool(
    "remember",
    {
      description: "Save a note under a key so it can be recalled later, even in another chat",
      inputSchema: z.object({ key: z.string().max(100), value: z.string().max(2000) }),
    },
    async ({ key, value }) => {
      await env.MEMORY.put(key, value);
      return text(`Saved "${key}".`);
    },
  );

  server.registerTool(
    "recall",
    {
      description: "Read a saved note by key. Leave key empty to list all saved keys.",
      inputSchema: z.object({ key: z.string().optional() }),
    },
    async ({ key }) => {
      if (!key) {
        const { keys } = await env.MEMORY.list();
        return text(keys.length ? keys.map((k) => k.name).join("\n") : "Nothing saved yet.");
      }
      return text((await env.MEMORY.get(key)) ?? `Nothing saved under "${key}".`);
    },
  );

  return server;
};

export default {
  fetch: (request: Request, env: Env) => createMcpHandler(() => createServer(env)).fetch(request),
};
