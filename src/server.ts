import { createService } from "../shared/service.ts";
import * as domain from "./domain.ts";

export function createApi(file = ":memory:") {
  return createService(file, "plan", domain);
}
