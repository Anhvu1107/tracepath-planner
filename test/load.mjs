import { benchmark } from "../shared/testing/load.mjs";
import { createApi } from "../src/server.ts";
import * as domain from "../src/domain.ts";

const resource = "/api/plan";
const command = (version) => ({
  type: "save",
  task: {
    id: 4,
    title: "UI implementation",
    days: 6 + (version % 2),
    after: [2, 3],
  },
});
await benchmark(import.meta.url, createApi, domain, resource, command);
