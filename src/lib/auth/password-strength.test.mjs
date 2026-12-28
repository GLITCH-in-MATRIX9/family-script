import assert from "node:assert/strict";
import test from "node:test";
import { passwordStrength } from "./password-strength.ts";

test("only Strong passwords pass", () => {
  for (const [password, level] of [
    ["", ""], ["Abc123!", "Weak"], ["aaaaaaaa!", "Weak"],
    ["Family12", "Mild"], ["Family 12", "Mild"], ["Family1!", "Strong"],
    ["Longer phrase #1", "Strong"], ["abcdefgh!".repeat(9), "Mild"],
  ]) {
    const result = passwordStrength(password);
    assert.equal(result.level, level);
    assert.equal(result.valid, level === "Strong");
  }
});

test("does not accept personal identifiers or the current password", () => {
  const identity = { name: "Tara-Rose", email: "some.one@example.com", currentPassword: "Sample#42" };
  for (const password of ["tara-rose", "Some.One", identity.email, identity.currentPassword]) {
    assert.equal(passwordStrength(password, identity).valid, false);
  }
});
