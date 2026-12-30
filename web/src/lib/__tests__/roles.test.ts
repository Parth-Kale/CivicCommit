import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_EXPIRY_DAYS,
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
  isRoleValid,
  isValidCategory,
  isValidOutcome,
  validateStatementInput,
} from "../roles.ts";

describe("roles & taxonomy", () => {
  it("validates all 7 roles including dev and journalist", () => {
    for (const r of ["politician", "activist", "organization", "journalist", "dev", "citizen", "anonymous"]) {
      assert.equal(isRoleValid(r), true);
      assert.ok(getRoleLabel(r).length > 0);
      assert.ok(getRoleColor(r).length > 0);
    }
    assert.equal(isRoleValid("admin"), false);
  });

  it("enforces role min/max expiry bounds", () => {
    assert.doesNotThrow(() => validateStatementInput("politician", 30));
    assert.doesNotThrow(() => validateStatementInput("dev", 1));
    assert.throws(() => validateStatementInput("politician", 10));
    assert.throws(() => validateStatementInput("organization", 89));
    assert.throws(() => validateStatementInput("dev", MAX_EXPIRY_DAYS + 1));
    assert.throws(() => validateStatementInput("unknown", 30));
  });

  it("validates categories and outcomes", () => {
    assert.equal(isValidCategory("climate"), true);
    assert.equal(isValidCategory("unknown"), false);
    assert.equal(getCategoryLabel("economy"), "Economy & Taxes");

    assert.equal(isValidOutcome("fulfilled"), true);
    assert.equal(isValidOutcome("pending"), false);
    assert.equal(getOutcomeConfig("broken")?.label, "Broken");
  });
});
