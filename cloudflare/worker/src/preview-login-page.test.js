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
    expect(html).toContain('<form id="login" method="post" action="/login" novalidate>');
    expect(html).toContain('<button id="submit" type="submit">');
    expect(html).toContain("form.addEventListener('submit'");
    expect(html).toContain("event.preventDefault()");
  });

  it("accepts native form POST only in preview and returns a safe failure page for invalid credentials", async () => {
    const form = new URLSearchParams({ email: "not-an-email", password: "not-a-valid-login" });
    const response = await handle(new Request("https://api.example.test/login", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form,
    }), { PREVIEW_SIGNUP_ENABLED: "true" });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(await response.text()).toContain("ورود ناموفق");
  });

  it("keeps native form POST unavailable when preview signup is disabled", async () => {
    const response = await handle(new Request("https://api.example.test/login", { method: "POST" }), {});
    expect(response.status).toBe(404);
  });
});
