import { afterEach, describe, expect, it } from "vitest";
import express from "express";
import fs from "fs";
import type { AddressInfo } from "net";
import http from "http";
import os from "os";
import path from "path";
import { attachProductionFrontend, redirectWwwToApex, resolveListenPort } from "../lib/productionServer";

describe("resolveListenPort", () => {
  it("defaults to 3000 when Cloud Run does not set PORT", () => {
    expect(resolveListenPort(undefined)).toBe(3000);
    expect(resolveListenPort("")).toBe(3000);
    expect(resolveListenPort("   ")).toBe(3000);
  });

  it("uses the injected PORT", () => {
    expect(resolveListenPort("8080")).toBe(8080);
  });

  it("rejects a non-port value", () => {
    expect(() => resolveListenPort("0")).toThrow(/Invalid PORT/);
    expect(() => resolveListenPort("abc")).toThrow(/Invalid PORT/);
    expect(() => resolveListenPort("8080.5")).toThrow(/Invalid PORT/);
  });
});

describe("attachProductionFrontend", () => {
  const dirs: string[] = [];

  afterEach(() => {
    for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
    dirs.length = 0;
  });

  it("serves the SPA shell for client routes without swallowing /api", async () => {
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), "wvs-dist-"));
    dirs.push(dist);
    fs.writeFileSync(path.join(dist, "index.html"), "<!doctype html><title>wvs</title>");
    fs.mkdirSync(path.join(dist, "assets"));
    fs.writeFileSync(path.join(dist, "assets", "app.js"), "console.log(1)");
    fs.mkdirSync(path.join(dist, "brand"), { recursive: true });
    fs.writeFileSync(path.join(dist, "brand", "worldvision-summons-logo.png"), "logo-bytes");
    fs.writeFileSync(path.join(dist, "favicon.ico"), "ico-bytes");
    fs.writeFileSync(path.join(dist, "site.webmanifest"), '{"name":"WorldVision Summons"}');

    const app = express();
    app.get("/api/health", (_req, res) => {
      res.json({ status: "ok" });
    });
    attachProductionFrontend(app, dist);

    const server = app.listen(0);
    const port = (server.address() as AddressInfo).port;
    try {
      const root = await fetch(`http://127.0.0.1:${port}/`);
      expect(root.status).toBe(200);
      expect(await root.text()).toContain("<title>wvs</title>");

      const deep = await fetch(`http://127.0.0.1:${port}/codex`);
      expect(deep.status).toBe(200);
      expect(await deep.text()).toContain("<title>wvs</title>");

      const asset = await fetch(`http://127.0.0.1:${port}/assets/app.js`);
      expect(asset.status).toBe(200);
      expect(await asset.text()).toBe("console.log(1)");

      const brand = await fetch(`http://127.0.0.1:${port}/brand/worldvision-summons-logo.png`);
      expect(brand.status).toBe(200);
      expect(await brand.text()).toBe("logo-bytes");
      expect(brand.headers.get("content-type")).not.toMatch(/text\/html/);

      const favicon = await fetch(`http://127.0.0.1:${port}/favicon.ico`);
      expect(favicon.status).toBe(200);
      expect(await favicon.text()).toBe("ico-bytes");

      const manifest = await fetch(`http://127.0.0.1:${port}/site.webmanifest`);
      expect(manifest.status).toBe(200);
      expect(await manifest.text()).toContain("WorldVision Summons");

      const health = await fetch(`http://127.0.0.1:${port}/api/health`);
      expect(await health.json()).toEqual({ status: "ok" });
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});

describe("redirectWwwToApex", () => {
  function get(port: number, host: string, pathName: string): Promise<{ status: number; location?: string }> {
    return new Promise((resolve, reject) => {
      const req = http.request({ host: "127.0.0.1", port, path: pathName, headers: { host } }, (res) => {
        res.resume();
        resolve({ status: res.statusCode ?? 0, location: res.headers.location });
      });
      req.on("error", reject);
      req.end();
    });
  }

  it("301s www to apex preserving path and query, passes other hosts through", async () => {
    const app = express();
    app.use(redirectWwwToApex);
    app.get("*", (_req, res) => { res.status(200).send("ok"); });
    const server = app.listen(0);
    const port = (server.address() as AddressInfo).port;
    try {
      const www = await get(port, "www.worldvisionsummons.pro", "/codex?x=1");
      expect(www.status).toBe(301);
      expect(www.location).toBe("https://worldvisionsummons.pro/codex?x=1");

      for (const host of ["worldvisionsummons.pro", "localhost", "worldvision-summons-mxdkpqfona-uc.a.run.app"]) {
        expect((await get(port, host, "/")).status).toBe(200);
      }
    } finally {
      await new Promise<void>((resolve, reject) => { server.close((err) => (err ? reject(err) : resolve())); });
    }
  });
});
