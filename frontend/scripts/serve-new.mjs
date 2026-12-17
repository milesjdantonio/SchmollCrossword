// Serves the built dist (frontend/dist) on a fixed port, with the game server (8090) behind /api, /r and /audio.
//   node scripts/serve-new.mjs [port]
import { serveNew } from "./serve-dist.mjs";
const port = +process.argv[2] || 5300;
const site = await serveNew({ port });
console.log(`New frontend on ${site.url}`);
