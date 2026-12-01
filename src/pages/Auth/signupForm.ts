import type { RegisterRequest } from "../../store/api/Auth/auth.type";

export type SignupField = "name" | "phone" | "email" | "password" | "confirmPassword";
export type SignupFieldErrors = Partial<Record<SignupField, string>>;

export interface SignupFormValues {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
  sessionId?: string | null;
}

export const MAX_NAME_LENGTH = 120;

/**
 * Build the POST /auth/register body. Matches the backend RegisterDto:
 * name/phone are optional and are omitted when blank (the server derives a
 * display name from the email), email is trimmed + lowercased.
 */
export function buildRegisterPayload(values: SignupFormValues): RegisterRequest {
  const payload: RegisterRequest = {
    email: values.email.trim().toLowerCase(),
    password: values.password,
    confirmPassword: values.confirmPassword,
  };
  const name = values.fullName.replace(/\s+/g, " ").trim();
  const phone = values.phone.trim();
  if (name) payload.name = name;
  if (phone) payload.phone = phone;
  if (values.sessionId) payload.stripeSessionId = values.sessionId;
  return payload;
}

/** Client-side checks that mirror the backend contract. Empty object = valid. */
export function validateSignupForm(values: SignupFormValues): SignupFieldErrors {
  const errors: SignupFieldErrors = {};
  if (values.fullName.trim().length > MAX_NAME_LENGTH) {
    errors.name = `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }
  if (values.phone.trim() && !/^\+?[\d\s().-]{7,20}$/.test(values.phone.trim())) {
    errors.phone = "Please enter a valid phone number.";
  }
  if (!values.email.trim()) errors.email = "Please enter your email address.";
  if (!values.password) errors.password = "Please enter a password.";
  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}

function fieldForMessage(message: string): SignupField | null {
  const text = message.trim();
  const lower = text.toLowerCase();
  if (/^property \w+ should not exist/.test(lower)) return null;
  if (lower.startsWith("confirmpassword") || lower.startsWith("confirm password")) {
    return "confirmPassword";
  }
  if (lower.startsWith("password")) return "password";
  if (lower.startsWith("email") || lower.includes("account already exists")) return "email";
  if (lower.startsWith("phone")) return "phone";
  if (lower.startsWith("name") || lower.startsWith("full name")) return "name";
  return null;
}

function humanize(message: string) {
  const text = message.trim();
  if (!text) return text;
  const sentence = text.charAt(0).toUpperCase() + text.slice(1);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

/**
 * Map a NestJS error body ({ message: string | string[] }) onto form fields so
 * each error is shown next to the input it belongs to. Messages that do not
 * belong to a visible field are returned in `general`.
 */
export function mapServerErrors(message: unknown): { fieldErrors: SignupFieldErrors; general: string[] } {
  const messages = (Array.isArray(message) ? message : [message])
    .filter((item): item is string => typeof item === "string" && item.trim() !== "");
  const fieldErrors: SignupFieldErrors = {};
  const general: string[] = [];
  for (const raw of messages) {
    const field = fieldForMessage(raw);
    if (field) {
      fieldErrors[field] ??= humanize(raw);
    } else {
      general.push(humanize(raw));
    }
  }
  return { fieldErrors, general };
}
