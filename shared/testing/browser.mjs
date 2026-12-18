import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
export async function checkLogin(page, app, local, demo) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  const label = (name) => page.getByLabel(name, { exact: true });
  const noOverflow = async () =>
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          Array.from(document.querySelectorAll("dialog[open]")).every(
            (d) => d.scrollWidth <= d.clientWidth + 1,
          ),
      ),
      "Account layout overflow",
    );
  if (demo) {
    await label("Preview role").selectOption("viewer");
    await page.getByText(/Read only ·/).waitFor();
    await page.locator("h1").waitFor();
    assert.ok(await button("Reset demo").isDisabled());
    assert.equal(await page.locator("input[type=password]").count(), 0);
    await noOverflow();
    await label("Preview role").selectOption("editor");
  } else {
    const password = randomBytes(18).toString("hex");
    const setPassword = async (value) => {
      await label("New password").fill(value);
      await label("Confirm password").fill(value);
    };
    const activate = async (code) => {
      await label("Activation code").fill(code);
      await setPassword(password);
      await noOverflow();
      await button("Activate account").click();
      await page.locator("h1").waitFor();
    };
    // Only use credentials on the ephemeral server controlled by this test.
    assert.equal(new URL(page.url()).origin, local);
    await button("Create account").click();
    await label("Email address").fill("owner@example.test");
    await setPassword(password);
    await noOverflow();
    await button("Create account").click();
    await page.locator("h1").waitFor();
    await button("Team").click();
    await label("New username").fill("reader");
    await button("Invite").click();
    const invitation = await page.locator(".ac-code code").innerText();
    await label("Role for reader").waitFor();
    await noOverflow();
    await button("Activity").click();
    await page.getByText(/invited viewer/).waitFor();
    await button("Close panel").click();
    await button("Sign out").click();
    await button("I have an invitation").click();
    await label("Username").fill("reader");
    await activate(invitation);
    await page.getByText(/Read only ·/).waitFor();
    assert.equal(await button("Team").count(), 0);
    await noOverflow();
    await button("Password").click();
    await label("Current password").fill(password);
    await setPassword(password + "2");
    await button("Save and sign out").click();
    await page.getByText(/Password changed/).waitFor();
    await label("Email address").fill("owner@example.test");
    await label("Password").fill(password);
    await button("Sign in").click();
    await button("Team").click();
    page.once("dialog", (dialog) => dialog.accept());
    await label("Role for reader").selectOption("editor");
    await page.waitForFunction(
      () =>
        document.querySelector('[aria-label="Role for reader"]')?.value ===
          "editor" &&
        !document.querySelector('[aria-label="Role for reader"]').disabled,
    );
    await button("Close panel").click();
  }
}
