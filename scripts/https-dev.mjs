import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:https";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createViteServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const certDir = path.join(root, "certs");
const keyPath = path.join(certDir, "dev-key.pem");
const certPath = path.join(certDir, "dev-cert.pem");
const host = process.env.HTTPS_HOST || "0.0.0.0";
const port = Number(process.env.HTTPS_PORT || 5173);
const hostname = os.hostname();

await mkdir(certDir, { recursive: true });
try {
  await Promise.all([readFile(keyPath), readFile(certPath)]);
} catch {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((item) => item && item.family === "IPv4" && !item.internal)
    .map((item) => `IP:${item.address}`);
  const altNames = [
    "DNS:localhost",
    `DNS:${hostname}`,
    "IP:127.0.0.1",
    ...ips,
  ].join(",");
  await new Promise((resolve, reject) => {
    const child = spawn(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-sha256",
        "-nodes",
        "-days",
        "365",
        "-keyout",
        keyPath,
        "-out",
        certPath,
        "-subj",
        `/CN=${hostname}`,
        "-addext",
        `subjectAltName=${altNames}`,
      ],
      { stdio: "inherit" },
    );
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`openssl exited with ${code}`)),
    );
  });
  await writeFile(keyPath, await readFile(keyPath), { mode: 0o600 });
}

const api = spawn(process.execPath, ["server/start.js"], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});
let vite;
try {
  vite = await createViteServer({
    configFile: path.join(root, "vite.config.js"),
    server: {
      host: "127.0.0.1",
      port: 0,
      strictPort: false,
      proxy: { "/api": `http://localhost:${process.env.PORT || 3001}` },
    },
  });
  await vite.listen();
  const address = vite.httpServer.address();
  const httpsServer = createServer(
    { key: await readFile(keyPath), cert: await readFile(certPath) },
    vite.middlewares,
  );
  httpsServer.listen(port, host, () => {
    console.log(`HTTPS: https://localhost:${port}`);
    for (const ip of Object.values(os.networkInterfaces())
      .flat()
      .filter((item) => item && item.family === "IPv4" && !item.internal))
      console.log(`LAN:   https://${ip.address}:${port}`);
    console.log(`Certificate: ${certPath}`);
    console.log(
      "Browsers and phones must trust this local certificate before allowing camera access.",
    );
  });
  const shutdown = async () => {
    httpsServer.close();
    await vite.close();
    api.kill("SIGTERM");
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch (error) {
  api.kill("SIGTERM");
  await vite?.close();
  throw error;
}
