"use strict";
/* eslint-disable @typescript-eslint/no-require-imports -- a node --require preload is CommonJS and must load modules with require(). */
/**
 * Test preload: refuses every outbound network path in the process it is loaded into.
 *
 * Loaded with `node --require <this file>` before the Focus MCP server starts. Each patched entry
 * point appends one fixed line to the file named by FOCUS_DENY_NETWORK_MARKER and throws. A test
 * that finds the marker file empty after a full session has evidence that no network call was
 * attempted through these paths. The marker line holds only the name of the entry point, never an
 * address, a host or any argument.
 *
 * Patched: net.connect, net.createConnection, net.Socket.prototype.connect, tls.connect,
 * http.request, http.get, https.request, https.get, dns lookup and resolve functions (callback and
 * promise forms), dgram.createSocket, and globalThis.fetch.
 *
 * stdio pipes do not call connect, so the MCP transport is unaffected.
 */

const fs = require("node:fs");

const markerPath = process.env.FOCUS_DENY_NETWORK_MARKER;

function deny(name) {
  return function denied() {
    if (markerPath) {
      try {
        fs.appendFileSync(markerPath, `${name}\n`);
      } catch {
        // The marker is best effort. The call is refused either way.
      }
    }
    throw new Error(`Network access is denied in this test process (${name}).`);
  };
}

function patch(target, name, label) {
  if (target && typeof target[name] === "function") target[name] = deny(label);
}

const net = require("node:net");
patch(net, "connect", "net.connect");
patch(net, "createConnection", "net.createConnection");
patch(net.Socket.prototype, "connect", "net.Socket.connect");

const tls = require("node:tls");
patch(tls, "connect", "tls.connect");

for (const moduleName of ["node:http", "node:https"]) {
  const transport = require(moduleName);
  patch(transport, "request", `${moduleName.slice(5)}.request`);
  patch(transport, "get", `${moduleName.slice(5)}.get`);
}

const dns = require("node:dns");
for (const name of Object.keys(dns)) {
  if (name === "lookup" || name.startsWith("resolve") || name === "reverse") patch(dns, name, `dns.${name}`);
}
for (const name of Object.keys(dns.promises)) {
  if (name === "lookup" || name.startsWith("resolve") || name === "reverse") patch(dns.promises, name, `dns.promises.${name}`);
}

const dgram = require("node:dgram");
patch(dgram, "createSocket", "dgram.createSocket");

if (typeof globalThis.fetch === "function") globalThis.fetch = deny("fetch");
