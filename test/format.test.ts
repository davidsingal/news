import { expect, it } from "vitest";
import { formatToday } from "../lib/format.ts";

it("uses the date in Madrid, not the one of the server", () => {
  expect(formatToday(Date.UTC(2026, 11, 22, 23, 30))).toBe("Miércoles, 23 de diciembre de 2026");
});
