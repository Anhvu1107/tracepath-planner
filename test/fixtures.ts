import type { apply } from "../src/domain";
type Action = Parameters<typeof apply>[1];
export const example: Action = {
  type: "save",
  task: { id: 4, title: "UI implementation", days: 8, after: [2, 3] },
};
export const rejected: Action = {
  type: "save",
  task: { id: 1, title: "Discovery", days: 3, after: [8] },
};
