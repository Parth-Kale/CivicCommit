import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatTimestampToDate,
  parseDateString,
  validateDateRange,
  validateDateString,
} from "../dateValidation.ts";

describe("dateValidation", () => {
  it("validates real dd-mm-yyyy dates and rejects impossible ones", () => {
    assert.equal(validateDateString("25-12-2026").isValid, true);
    assert.equal(validateDateString("29-02-2024").isValid, true);
    assert.equal(validateDateString("29-02-2025").isValid, false);
    assert.equal(validateDateString("31-04-2026").isValid, false);
    assert.equal(validateDateString("2026-12-25").isValid, false);
  });

  it("validates date ranges", () => {
    assert.equal(validateDateRange("01-01-2026", "31-12-2026").isValid, true);
    assert.equal(validateDateRange("31-12-2026", "01-01-2026").isValid, false);
  });

  it("round-trips formatted timestamps", () => {
    const ts = parseDateString("15-06-2026");
    assert.equal(formatTimestampToDate(ts), "15-06-2026");
  });
});
