import { signed as connect } from "../shared/testing/client.ts";
import { createApi } from "../src/server.ts";
export const signed = (file?: string) => connect(createApi, file);
