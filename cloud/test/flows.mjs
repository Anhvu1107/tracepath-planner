export const flows = [
  async (page, click, see) => {
    await page.getByLabel("Duration in days").fill("8");
    await see("Projected finish · Day 19");
    await click("Save task");
    await see("19 days");
    await click("Add task");
    await page.getByLabel("Task name").fill("Retrospective");
    await click("Save task");
    await page.getByRole("button", { name: /Retrospective/ }).waitFor();
  },
];
