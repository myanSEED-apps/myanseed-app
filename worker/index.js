import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { createApp } from "../server.js";
import { createS3Storage } from "../server/s3-storage.js";

let handler;

export default {
  fetch(request, env, ctx) {
    const pathname = new URL(request.url).pathname;
    if (!pathname.startsWith("/api/") && env.ASSETS)
      return env.ASSETS.fetch(request);
    if (!handler) {
      const app = createApp({
        databaseUrl: env.NEON.connectionString,
        storage: createS3Storage(env),
      });
      handler = httpServerHandler(createServer(app));
    }
    return handler.fetch(request, env, ctx);
  },
};
