import { checkAccess } from "../shared/testing/access-suite.ts";
import { createApi } from "../src/server.ts";
import { example } from "./fixtures.ts";
checkAccess(createApi, "plan", example);
