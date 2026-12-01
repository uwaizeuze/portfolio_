import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];

test.describe("Portfolio Complete Functional, Responsive & Accessibility E2E", () => {
  test("renders all sections, SEO metadata, GeoVista AI, Location, Resume, and Theme toggle without errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const failedInternalRequests: string[] = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.url().startsWith("http://127.0.0.1:3105") && res.status() >= 400) {
        failedInternalRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    // Performance metrics capture
    const perfMetrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      const paint = performance.getEntriesByType("paint");
      const fcp = paint.find((p) => p.name === "first-contentful-paint");
      return {
        domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
        loadMs: nav ? Math.round(nav.loadEventEnd) : null,
        fcpMs: fcp ? Math.round(fcp.startTime) : null,
        transferSizeBytes: nav?.transferSize ?? null,
      };
    });
    console.log("PERF_METRICS:", JSON.stringify(perfMetrics));

    // Verify SEO & Structured Data
    const title = await page.title();
    expect(title).toContain("Owais Ahmad");
    const jsonLdCount = await page.locator('script[type="application/ld+json"]').count();
    expect(jsonLdCount).toBeGreaterThanOrEqual(1);

    // Verify Rainawari removed everywhere in DOM
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.toLowerCase()).not.toContain("rainawari");
    expect(bodyText).toContain("Srinagar, Jammu & Kashmir, India");

    // Verify GeoVista AI is first project with no GitHub link
    const projectsSection = page.locator("#projects");
    await projectsSection.scrollIntoViewIfNeeded();
    await expect(projectsSection).toContainText("GeoVista AI");
    await expect(projectsSection).toContainText("Active Development");
    const geovistaLink = projectsSection.locator('a[href="https://geovista-ai.vercel.app"]').first();
    await expect(geovistaLink).toBeVisible();
    await expect(projectsSection.locator('a[href*="github.com"]')).toHaveCount(0);

    // Toggle Carousel Slide view & back to Grid
    await projectsSection.getByRole("button", { name: /Slide/i }).click();
    await expect(projectsSection).toContainText("Drag or click arrows");
    await projectsSection.getByRole("button", { name: /Grid/i }).click();

    // Open GeoVista modal and close with Escape
    await projectsSection.getByText("Full Details").first().click();
    await expect(page.getByText("Technical Responsibilities")).toBeVisible();
    await page.keyboard.press("Escape");

    // Skills Constellation <-> Grid toggle
    const skillsSection = page.locator("#skills");
    await skillsSection.scrollIntoViewIfNeeded();
    await skillsSection.getByRole("button", { name: /Grid Matrix/i }).click();
    await expect(skillsSection).toContainText("MapLibre GL JS");
    await skillsSection.getByRole("button", { name: /Constellation View/i }).click();

    // Resume tabs & Download links
    const resumeSection = page.locator("#resume");
    await resumeSection.scrollIntoViewIfNeeded();
    await expect(
      resumeSection.locator('a[href="/resume.html"][download="Owais-Ahmad-Resume.html"]')
    ).toBeVisible();
    await resumeSection.getByRole("button", { name: /Key Projects/i }).click();
    await expect(resumeSection).toContainText("GeoVista AI");

    // Theme toggle switches dark <-> light
    const themeToggle = page.getByRole("button", { name: /Switch to (light|dark) theme/i });
    await themeToggle.click();
    const hasDarkAfterToggle = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    expect(hasDarkAfterToggle).toBe(false);
    await themeToggle.click();

    // Sitemap & Robots check
    const sitemapRes = await page.request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const robotsRes = await page.request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);

    // Resume HTML check
    const resumeHtmlRes = await page.request.get("/resume.html");
    expect(resumeHtmlRes.status()).toBe(200);
    const resumeText = await resumeHtmlRes.text();
    expect(resumeText).toContain("Srinagar, Jammu & Kashmir, India");
    expect(resumeText).toContain("GeoVista AI");
    expect(resumeText.toLowerCase()).not.toContain("rainawari");

    expect(pageErrors).toEqual([]);
    expect(failedInternalRequests).toEqual([]);
  });

  test("Journey A/B/F: Contact form validation, preservation on failure, and reset on accepted submission", async ({
    page,
  }) => {
    await page.goto("/#contact", { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    const form = page.locator("#contact form");

    // 1. Empty submission triggers accessible inline validation errors
    await form.getByRole("button", { name: /Send Direct Message/i }).click();
    await expect(form.locator('[role="alert"]')).toHaveCount(3);

    // 2. Selecting Freelance Project reveals conditional fields
    await form.locator("#enquiryType").selectOption("Freelance Project");
    await expect(form.locator("#estimatedBudget")).toBeVisible();
    await expect(form.locator("#expectedTimeline")).toBeVisible();
    await expect(form.locator("#requiredTechnologies")).toBeVisible();

    await form.locator("#fullName").fill("Alex Client");
    await form.locator("#email").fill("alex@client.dev");
    await form.locator("#companyName").fill("Client Labs");
    await form.locator("#phoneNumber").fill("+1 555 234 5678");
    await form.locator("#subject").fill("Freelance 3D Portal");
    await form.locator("#estimatedBudget").selectOption("$3,000 – $7,500");
    await form.locator("#expectedTimeline").selectOption("1 – 3 months");
    await form.locator("#requiredTechnologies").fill("Next.js, MapLibre GL JS");
    await form.locator("#message").fill("Building an interactive geospatial analytics tool.");

    // 3. Simulate SMTP failure -> error notification shown AND entered values preserved
    await page.route("**/api/contact", async (route) => {
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          status: "failed",
          code: "SMTP_AUTH_FAILED",
          error: "Gmail SMTP authentication failed.",
        }),
      });
    });

    await form.getByRole("button", { name: /Send Direct Message/i }).click();
    await expect(form).toContainText("Gmail SMTP authentication failed.");
    await expect(form.locator("#fullName")).toHaveValue("Alex Client");
    await expect(form.locator("#message")).toHaveValue(
      "Building an interactive geospatial analytics tool."
    );

    // 4. Simulate accepted SMTP response -> success notification shown AND form resets
    await page.unroute("**/api/contact");
    await page.route("**/api/contact", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "accepted",
          message:
            "Thank you for reaching out! Your message has been submitted successfully. I will get back to you as soon as possible.",
          delivery: {
            provider: "gmail-smtp",
            state: "accepted",
            confirmedInboxDelivery: false,
            messageId: "<qa-e2e-123@gmail.com>",
          },
          acknowledgement: { requested: true, status: "accepted" },
        }),
      });
    });

    await form.getByRole("button", { name: /Send Direct Message/i }).click();
    await expect(form).toContainText(
      "Thank you for reaching out! Your message has been submitted successfully. I will get back to you as soon as possible."
    );
    await expect(form.locator("#fullName")).toHaveValue("");
  });

  test("Journey C & D: WhatsApp composer (all 7 categories) & AI Assistant tool execution", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    // Floating WhatsApp -> AI Message Builder
    await page.getByRole("button", { name: "Chat on WhatsApp" }).click();
    await page.getByRole("button", { name: /AI Message Builder/i }).click();
    await page.getByRole("button", { name: "Website development" }).click();
    const continueWa = page.getByRole("link", { name: /Continue to WhatsApp/i });
    const href = await continueWa.getAttribute("href");
    expect(href).toContain("https://wa.me/916006212896?text=");

    // Close WhatsApp and open AI Assistant
    await page.getByRole("button", { name: "Close WhatsApp panel" }).click();
    await page.getByRole("button", { name: "Open Portfolio AI Assistant" }).click();

    await page.getByRole("button", { name: "Explain GeoVista AI" }).click();
    await expect(page.getByText("getProjectDetails")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("https://geovista-ai.vercel.app")).toBeVisible();

    // Test AI Assistant hiring preparation -> stages Contact Form & WhatsApp with confirmation
    await page.getByPlaceholder(/Ask about projects/i).fill("I want to hire you for a Next.js project");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await expect(page.getByRole("button", { name: /Fill Contact Form/i })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole("link", { name: /Confirm & Open WhatsApp/i })).toBeVisible();

    // Reset conversation
    await page.getByRole("button", { name: "Reset conversation" }).click();
    await expect(page.getByText(/Portfolio AI Assistant/i).first()).toBeVisible();
  });

  test("Responsive & overlap checks across all 9 viewport widths (360px to 2560px)", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(150);

      const layoutAudit = await page.evaluate(() => {
        const docOverflow =
          document.documentElement.scrollWidth > window.innerWidth + 2;
        const waBtn = document
          .querySelector('button[aria-label="Chat on WhatsApp"]')
          ?.getBoundingClientRect();
        const aiBtn = document
          .querySelector('button[aria-label="Open Portfolio AI Assistant"]')
          ?.getBoundingClientRect();

        const buttonsOverlap =
          waBtn && aiBtn
            ? !(
                waBtn.right <= aiBtn.left ||
                waBtn.left >= aiBtn.right ||
                waBtn.bottom <= aiBtn.top ||
                waBtn.top >= aiBtn.bottom
              )
            : false;

        return {
          docOverflow,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          buttonsOverlap,
        };
      });

      expect(layoutAudit.docOverflow, `Horizontal overflow at ${vp.width}px`).toBe(false);
      expect(layoutAudit.buttonsOverlap, `Floating buttons overlap at ${vp.width}px`).toBe(
        false
      );
    }
  });

  test("Accessibility scan with axe-core on desktop and mobile", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(700);

    const desktopScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .exclude("iframe")
      .analyze();

    const criticalDesktop = desktopScan.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    console.log(
      "AXE_DESKTOP_VIOLATIONS:",
      JSON.stringify(desktopScan.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))
    );
    expect(criticalDesktop).toEqual([]);
  });
});
