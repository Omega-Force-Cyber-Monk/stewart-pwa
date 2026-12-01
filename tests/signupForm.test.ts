import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRegisterPayload,
  mapServerErrors,
  validateSignupForm,
} from "../src/pages/Auth/signupForm.ts";

const base = {
  fullName: "",
  phone: "",
  email: " Mark@RideNaples.com ",
  password: "Naples@2026!",
  confirmPassword: "Naples@2026!",
  sessionId: "cs_live_abc123",
};

test("paid customer can submit with only email + password (name/phone omitted, not blank strings)", () => {
  assert.deepEqual(validateSignupForm(base), {});
  const payload = buildRegisterPayload(base);
  assert.deepEqual(payload, {
    email: "mark@ridenaples.com",
    password: "Naples@2026!",
    confirmPassword: "Naples@2026!",
    stripeSessionId: "cs_live_abc123",
  });
  assert.equal("name" in payload, false);
  assert.equal("phone" in payload, false);
});

test("optional name and phone are trimmed and sent when provided", () => {
  const payload = buildRegisterPayload({ ...base, fullName: "  Mark   Stewart ", phone: " +1 239 555 0100 ", sessionId: null });
  assert.equal(payload.name, "Mark Stewart");
  assert.equal(payload.phone, "+1 239 555 0100");
  assert.equal(payload.stripeSessionId, undefined);
});

test("client validation flags the right field", () => {
  assert.deepEqual(Object.keys(validateSignupForm({ ...base, confirmPassword: "nope" })), ["confirmPassword"]);
  assert.deepEqual(Object.keys(validateSignupForm({ ...base, phone: "12" })), ["phone"]);
  assert.deepEqual(Object.keys(validateSignupForm({ ...base, fullName: "x".repeat(121) })), ["name"]);
  assert.deepEqual(Object.keys(validateSignupForm({ ...base, email: "  " })), ["email"]);
});

test("server validation errors are attached to their fields, not shown as one misleading banner", () => {
  const { fieldErrors, general } = mapServerErrors([
    "name must be 120 characters or fewer",
    "phone must be a valid phone number",
    "password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
    "email must be a valid email address",
  ]);
  assert.equal(fieldErrors.name, "Name must be 120 characters or fewer.");
  assert.equal(fieldErrors.phone, "Phone must be a valid phone number.");
  assert.match(fieldErrors.password ?? "", /^Password must contain/);
  assert.equal(fieldErrors.email, "Email must be a valid email address.");
  assert.deepEqual(general, []);
});

test("conflicts and non-field errors are routed sensibly", () => {
  assert.deepEqual(mapServerErrors("Confirm password does not match password.").fieldErrors, {
    confirmPassword: "Confirm password does not match password.",
  });
  assert.equal(
    mapServerErrors("An account already exists for this email. Please log in instead.").fieldErrors.email,
    "An account already exists for this email. Please log in instead.",
  );
  assert.deepEqual(mapServerErrors("property foo should not exist"), {
    fieldErrors: {},
    general: ["Property foo should not exist."],
  });
  assert.deepEqual(mapServerErrors(undefined), { fieldErrors: {}, general: [] });
});
