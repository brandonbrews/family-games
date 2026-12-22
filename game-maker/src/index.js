export { Studio } from "./studio.js";

// The pages in public/ are served as plain files. Everything under /api goes
// to one Durable Object, which holds the family's games and does the building.
export default {
  async fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith("/api/")) {
      return new Response("Not found", { status: 404 });
    }
    return env.STUDIO.get(env.STUDIO.idFromName("family")).fetch(request);
  },
};
