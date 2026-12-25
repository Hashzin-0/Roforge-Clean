import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { readStoredTheme, THEME_BOOTSTRAP, THEME_STORAGE_KEY } from "./theme-preference";

describe("Roforge theme preference", () => {
  it("keeps the current dark theme by default and rejects unknown storage values", () => {
    for (const value of [null, undefined, "dark", "system", "LIGHT", "<script>"]) {
      expect(readStoredTheme(value)).toBe("dark");
    }
    expect(readStoredTheme("light")).toBe("light");
  });

  it("applies a persisted light choice before hydration and fails closed", () => {
    const document = { documentElement: { dataset: { theme: "dark" } } };
    for (const value of ["light", "dark", "<script>", null]) {
      runInNewContext(THEME_BOOTSTRAP, {
        document,
        localStorage: { getItem: (key: string) => {
          expect(key).toBe(THEME_STORAGE_KEY);
          return value;
        } },
      });
      expect(document.documentElement.dataset.theme).toBe(value === "light" ? "light" : "dark");
    }
    expect(() => runInNewContext(THEME_BOOTSTRAP, {
      document,
      localStorage: { getItem: () => { throw new Error("storage disabled"); } },
    })).not.toThrow();
  });
});
