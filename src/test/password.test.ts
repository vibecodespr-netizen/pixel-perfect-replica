import { describe, expect, it } from "vitest";
import { passwordProblems, passwordValid, PASSWORD_MIN_LENGTH } from "@/lib/password";

describe("password rules", () => {
  it("accepts a long password with letters and numbers", () => {
    expect(passwordProblems("optical2027")).toEqual([]);
    expect(passwordValid("Clarity4All")).toBe(true);
  });

  it("rejects short passwords", () => {
    const problems = passwordProblems("ab1");
    expect(problems.some((p) => p.includes(String(PASSWORD_MIN_LENGTH)))).toBe(true);
    expect(passwordValid("ab1")).toBe(false);
  });

  it("requires both letters and numbers", () => {
    expect(passwordProblems("allletters").some((p) => /letter/i.test(p) && /number/i.test(p))).toBe(true);
    expect(passwordProblems("12345678").some((p) => /letter/i.test(p) && /number/i.test(p))).toBe(true);
  });

  it("rejects spaces", () => {
    expect(passwordProblems("optical 2027").some((p) => p.includes("spaces"))).toBe(true);
  });

  it("checks confirmation matches", () => {
    expect(passwordProblems("optical2027", "optical2028")).toContain("The two passwords do not match.");
    expect(passwordProblems("optical2027", "optical2027")).toEqual([]);
  });
});
