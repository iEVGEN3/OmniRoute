import Database from "better-sqlite3";

const db = new Database("C:\\Users\\Admin\\AppData\\Roaming\\omniroute\\storage.sqlite");
const rows = db
  .prepare("SELECT id, provider, is_active, length(api_key) as key_len FROM provider_connections")
  .all();
console.log(rows);
