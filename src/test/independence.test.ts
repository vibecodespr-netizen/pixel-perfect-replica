import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Guarantees the application never grows back a runtime dependency on the
 * retired app-builder platform: no packages, no proxy endpoints, no env vars,
 * no hardcoded URLs in shipped source/config.
 */
const root = process.cwd();

function walk(dir: string, out: string[] = []): string[] {
  if (!statSync(dir).isDirectory()) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === ".git" || entry === ".output" || entry === ".vercel" || entry === ".tanstack") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js|mjs|cjs|json|toml|css|html|sql)$/.test(entry)) out.push(full);
  }
  return out;
}

const sourceFiles = [
  ...walk(join(root, "src")).filter((f) => !f.replace(/\\/g, "/").includes("/src/test/")),
  join(root, "vite.config.ts"),
  join(root, "drizzle.config.ts"),
  join(root, "package.json"),
  join(root, "bunfig.toml"),
  join(root, ".env.example"),
  ...walk(join(root, "drizzle")),
];

const forbidden: RegExp[] = [
  /@lovable\.dev/i,
  /lovableapis\.com/i,
  /lovableproject/i,
  /gptengineer/i,
  /LOVABLE_[A-Z_]*/,
  /__l5e\/assets-v1/,
  /cloud-proxy/i,
];

describe("Independence from the retired app-builder platform", () => {
  it("scans a non-empty set of source and config files", () => {
    expect(sourceFiles.length).toBeGreaterThan(50);
  });

  for (const pattern of forbidden) {
    it(`contains no reference matching ${pattern}`, () => {
      const offenders: string[] = [];
      for (const file of sourceFiles) {
        let text: string;
        try {
          text = readFileSync(file, "utf8");
        } catch {
          continue;
        }
        if (pattern.test(text)) offenders.push(relative(root, file));
      }
      expect(offenders, `Forbidden reference ${pattern} found in: ${offenders.join(", ")}`).toEqual([]);
    });
  }

  it("does not list any @lovable.dev package in package.json dependencies", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const all = [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})];
    expect(all.filter((name) => name.toLowerCase().includes("lovable"))).toEqual([]);
  });

  it("ships an .env.example with the owner Supabase project and no secret values", () => {
    const envExample = readFileSync(join(root, ".env.example"), "utf8");
    expect(envExample).toContain("VITE_SUPABASE_URL=");
    expect(envExample).toContain("SUPABASE_SERVICE_ROLE_KEY=");
    expect(envExample).toContain("uahrjoafmwnrrjhrbfkt");
    // Placeholders only — never a real JWT or sb_secret value.
    expect(envExample).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\./);
    expect(envExample).not.toMatch(/sb_secret_[A-Za-z0-9]{20,}/);
  });

  it("builds with the independent Vite/TanStack/Nitro configuration", () => {
    const viteConfig = readFileSync(join(root, "vite.config.ts"), "utf8");
    expect(viteConfig).toContain("@tanstack/react-start/plugin/vite");
    expect(viteConfig).toContain("nitro/vite");
    expect(viteConfig).toContain("tailwindcss");
    expect(viteConfig).not.toContain("@lovable.dev");
  });

  it("uses Supabase Auth directly in the browser client", () => {
    const client = readFileSync(join(root, "src/integrations/supabase/client.ts"), "utf8");
    expect(client).toContain("createClient");
    expect(client).not.toContain("brokeredPreviewStorage");
    const buttons = readFileSync(join(root, "src/components/site/AuthButtons.tsx"), "utf8");
    expect(buttons).toContain("signInWithOtp");
    expect(buttons).toContain("signInWithOAuth");
    expect(buttons).toContain("verifyOtp");
    expect(buttons).not.toContain("lovable");
  });

  it("implements password recovery and password updates", () => {
    const resetPage = readFileSync(join(root, "src/routes/_site/reset-password.tsx"), "utf8");
    expect(resetPage).toContain("ResetRequestForm");
    expect(resetPage).toContain("SetPasswordForm");
    const forms = readFileSync(join(root, "src/components/site/PasswordForms.tsx"), "utf8");
    expect(forms).toContain("resetPasswordForEmail");
    expect(forms).toContain("updateUser({ password })");
  });

  it("claims staff invitations through a verified server function, not browser RLS reads", () => {
    const authClient = readFileSync(join(root, "src/integrations/auth/auth-client.ts"), "utf8");
    expect(authClient).toContain("claimInvite");
    expect(authClient).not.toContain('.from("invitations")');
  });
});
