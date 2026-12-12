/* global describe, expect, it */
import { handle } from "./index.js";

describe("preview-only login page", () => {
  it("is unavailable unless the preview flag is enabled", async () => {
    const disabled = await handle(new Request("https://api.example.test/login"), {});
    expect(disabled.status).toBe(404);

    const enabled = await handle(new Request("https://api.example.test/login"), { PREVIEW_SIGNUP_ENABLED: "true" });
    const html = await enabled.text();
    expect(enabled.status).toBe(200);
    expect(enabled.headers.get("cache-control")).toBe("no-store");
    expect(enabled.headers.get("x-robots-tag")).toContain("noindex");
    expect(html).toContain("ورود به حساب کاربری");
    expect(html).toContain("fetch('/api/auth/login'");
    expect(html).toContain("credentials: 'same-origin'");
    expect(html).toContain('<button id="submit" type="button">');
    expect(html).toContain("button.addEventListener('click', login)");
    expect(html).toContain("event.preventDefault()");
    expect(html).not.toContain('type="submit"');
  });

  it("does not expose the login form on non-GET requests", async () => {
    const response = await handle(new Request("https://api.example.test/login", { method: "POST" }), {
      PREVIEW_SIGNUP_ENABLED: "true",
    });
    expect(response.status).toBe(404);
  });
});
