import { getProviderConnections } from "../../src/lib/localDb.js";

const conns = getProviderConnections();
const orConns = conns.filter((c) => c.providerId === "openrouter");
console.log("OpenRouter Connections count:", orConns.length);
orConns.forEach((c, idx) => {
  console.log(
    `Connection ${idx + 1}: enabled=${c.enabled}, apiKey length=${c.apiKey ? c.apiKey.length : 0}`
  );
});
