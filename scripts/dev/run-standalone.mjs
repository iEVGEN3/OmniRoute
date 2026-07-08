#!/usr/bin/env node

import { existsSync } from "node:fs";
import {
  resolveRuntimePorts,
  withRuntimePortEnv,
  resolveMaxOldSpaceMb,
  spawnWithForwardedSignals,
} from "../build/runtime-env.mjs";
import { bootstrapEnv } from "../build/bootstrap-env.mjs";

const env = bootstrapEnv();
const runtimePorts = resolveRuntimePorts(env);
const childEnv = withRuntimePortEnv(env, runtimePorts);

// #2939: honor OMNIROUTE_MEMORY_MB (default 512), the same knob
// `omniroute serve` uses, so Docker users can control the server heap under
// load / large SQLite DBs. A trailing --max-old-space-size wins, so this
// overrides the image fallback without clobbering any other NODE_OPTIONS flags.
const maxOldSpaceMb = resolveMaxOldSpaceMb(childEnv.OMNIROUTE_MEMORY_MB);
childEnv.NODE_OPTIONS =
  `${childEnv.NODE_OPTIONS || ""} --max-old-space-size=${maxOldSpaceMb}`.trim();

// Prefer the WS-aware wrapper (server-ws.mjs) over the bare Next standalone
// server.js: it installs the trusted peer-IP stamp (scripts/dev/peer-stamp.mjs)
// that the authz middleware needs to allow loopback/LAN access to LOCAL_ONLY
// routes. Falling back to server.js fails CLOSED (every LOCAL_ONLY request 403s)
// rather than trusting the spoofable Host header.
const entry = existsSync("server-ws.mjs") ? "server-ws.mjs" : "server.js";

spawnWithForwardedSignals("node", [entry], {
  stdio: "inherit",
  env: childEnv,
});

// Keep-alive ping loop for Hugging Face Spaces
const pingSpace = () => {
  const hfUrl = process.env.HF_SPACE_URL || (process.env.SPACE_HOST ? `https://${process.env.SPACE_HOST}/` : null);
  if (!hfUrl) {
    console.log("[Keep-Alive] No space URL detected (SPACE_HOST or HF_SPACE_URL). Skipping ping loop.");
    return;
  }

  console.log(`[Keep-Alive] Starting keep-alive ping loop for target: ${hfUrl}`);
  
  // Ping every 9 minutes (540000 ms)
  setInterval(async () => {
    try {
      console.log(`[Keep-Alive] Sending ping to ${hfUrl}...`);
      const res = await fetch(hfUrl, { headers: { "User-Agent": "OmniRoute-KeepAlive/1.0" } });
      console.log(`[Keep-Alive] Ping result: status ${res.status}`);
    } catch (err) {
      console.error(`[Keep-Alive] Ping error:`, err.message);
    }
  }, 540000);
};

// Run after 15 seconds to let the server start
setTimeout(pingSpace, 15000);
