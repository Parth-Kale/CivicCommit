import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  canAccessRoleVerificationDashboard,
  canAccessStatementVerificationDashboard,
  canVerifyStatement,
  isAuthorizedRootVerifier,
  isVerifierRole,
} from "../permissions.ts";

const ROOT_ADDR = "0x1111111111111111111111111111111111111111";
const DEV_ADDR = "0x2222222222222222222222222222222222222222";
const CITIZEN_ADDR = "0x3333333333333333333333333333333333333333";
const ZERO_ADDR = "0x0000000000000000000000000000000000000000";

describe("permissions", () => {
  const savedAuth = process.env.NEXT_PUBLIC_AUTHORIZED_VERIFIERS;
  const savedDev = process.env.NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_AUTHORIZED_VERIFIERS = ROOT_ADDR;
    process.env.NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS = "false";
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_AUTHORIZED_VERIFIERS = savedAuth;
    process.env.NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS = savedDev;
  });

  it("identifies verifier roles case-insensitively", () => {
    assert.equal(isVerifierRole("dev"), true);
    assert.equal(isVerifierRole("ACTIVIST"), true);
    assert.equal(isVerifierRole("Organization"), true);
    assert.equal(isVerifierRole("citizen"), false);
    assert.equal(isVerifierRole("politician"), false);
    assert.equal(isVerifierRole(""), false);
  });

  it("restricts role verification dashboard strictly to root verifiers", () => {
    assert.equal(canAccessRoleVerificationDashboard(ROOT_ADDR), true);
    assert.equal(canAccessRoleVerificationDashboard(ROOT_ADDR.toUpperCase().replace("0X", "0x")), true);
    assert.equal(canAccessRoleVerificationDashboard(DEV_ADDR), false);
    assert.equal(canAccessRoleVerificationDashboard(ZERO_ADDR), false);
  });

  it("allows root and delegated verified roles on statement dashboard", () => {
    assert.equal(canAccessStatementVerificationDashboard(ROOT_ADDR, false, ""), true);
    assert.equal(canAccessStatementVerificationDashboard(DEV_ADDR, true, "dev"), true);
    assert.equal(canAccessStatementVerificationDashboard(DEV_ADDR, false, "dev"), false);
    assert.equal(canAccessStatementVerificationDashboard(CITIZEN_ADDR, true, "citizen"), false);
  });

  it("blocks self-verification", () => {
    assert.equal(canVerifyStatement(DEV_ADDR, DEV_ADDR), false);
    assert.equal(canVerifyStatement(DEV_ADDR, DEV_ADDR.toUpperCase().replace("0X", "0x")), false);
    assert.equal(canVerifyStatement(DEV_ADDR, CITIZEN_ADDR), true);
    assert.equal(canVerifyStatement(undefined, CITIZEN_ADDR), false);
  });

  it("supports unrestricted dev mode flag", () => {
    process.env.NEXT_PUBLIC_ALLOW_UNRESTRICTED_VERIFIERS = "true";
    assert.equal(isAuthorizedRootVerifier(DEV_ADDR), true);
    assert.equal(isAuthorizedRootVerifier(ZERO_ADDR), false);
  });
});
