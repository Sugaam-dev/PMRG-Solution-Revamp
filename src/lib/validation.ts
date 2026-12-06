import {
  getCountryCallingCode,
  getExampleNumber,
  isValidPhoneNumber,
  validatePhoneNumberLength,
  type CountryCode,
} from "libphonenumber-js";
import mobileExamples from "libphonenumber-js/examples.mobile.json";

const EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function validateFullName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Full name is required.";
  }
  if (/[^ \p{L}]/u.test(trimmed)) {
    return "Full name must contain only letters and spaces (no digits or special characters).";
  }
  const letters = trimmed.replace(/\s+/g, "");
  if (letters.length < 2) {
    return "Full name must contain at least 2 letters.";
  }
  if (trimmed.length > 150) {
    return "Full name must not exceed 150 characters.";
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const norm = value.trim().toLowerCase();
  if (!norm) {
    return "Email address is required.";
  }
  if (norm.length > 254 || !EMAIL_PATTERN.test(norm)) {
    return "Enter a valid email address (e.g. name@college.edu.in).";
  }
  const [local, domain] = norm.split("@");
  if (
    !local ||
    !domain ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    domain.includes("..")
  ) {
    return "Enter a valid email address (e.g. name@college.edu.in).";
  }
  const tld = domain.split(".").pop() || "";
  if (tld.length < 2) {
    return "Enter a valid email domain.";
  }
  return null;
}

export function getPhoneHint(country: CountryCode = "IN"): {
  callingCode: string;
  exampleFormatted: string;
  expectedDigits: number | null;
} {
  let callingCode = "91";
  try {
    callingCode = getCountryCallingCode(country);
  } catch {
    callingCode = "91";
  }
  const example = getExampleNumber(country, mobileExamples);
  if (!example) {
    return { callingCode, exampleFormatted: `+${callingCode}`, expectedDigits: null };
  }
  const nationalDigits = String(example.nationalNumber || "").length;
  return {
    callingCode,
    exampleFormatted: example.formatInternational(),
    expectedDigits: nationalDigits > 0 ? nationalDigits : null,
  };
}

export function validatePhone(value: string | undefined, country: CountryCode = "IN"): string | null {
  const hint = getPhoneHint(country);
  if (!value || !value.trim()) {
    return `Phone number is required (+${hint.callingCode}${hint.expectedDigits ? `, ${hint.expectedDigits} digits` : ""}).`;
  }
  const lengthStatus = validatePhoneNumberLength(value, country);
  if (lengthStatus === "TOO_SHORT") {
    return `Phone number is too short for +${hint.callingCode}${hint.expectedDigits ? ` (${hint.expectedDigits} digits required)` : ""}.`;
  }
  if (lengthStatus === "TOO_LONG") {
    return `Phone number exceeds allowed digits for +${hint.callingCode}${hint.expectedDigits ? ` (${hint.expectedDigits} digits allowed)` : ""}.`;
  }
  if (lengthStatus === "INVALID_LENGTH" || lengthStatus === "NOT_A_NUMBER" || !isValidPhoneNumber(value, country)) {
    return `Enter a valid +${hint.callingCode} phone number (e.g. ${hint.exampleFormatted}).`;
  }
  return null;
}

export type PasswordEvaluation = {
  minLength: boolean;
  maxLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasDigit: boolean;
  hasSpecial: boolean;
  noSpaces: boolean;
  score: number;
  isValid: boolean;
  error: string | null;
};

export function evaluatePassword(password: string): PasswordEvaluation {
  const minLength = password.length >= 8;
  const maxLength = password.length <= 72;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);
  const noSpaces = !/\s/.test(password);

  const checks = [minLength, hasUpper, hasLower, hasDigit, hasSpecial];
  const score = checks.filter(Boolean).length;
  const isValid = minLength && maxLength && hasUpper && hasLower && hasDigit && hasSpecial && noSpaces;

  let error: string | null = null;
  if (!password) {
    error = "Password is required.";
  } else if (!noSpaces) {
    error = "Password must not contain spaces.";
  } else if (!maxLength) {
    error = "Password must not exceed 72 characters.";
  } else if (!isValid) {
    error = "Password must meet all standardized requirements below.";
  }

  return {
    minLength,
    maxLength,
    hasUpper,
    hasLower,
    hasDigit,
    hasSpecial,
    noSpaces,
    score,
    isValid,
    error,
  };
}

export function validateAdultDOB(dobStr: string): string | null {
  if (!dobStr) {
    return "Date of birth is required.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) {
    return "Enter a valid date of birth (YYYY-MM-DD).";
  }
  const [y, m, d] = dobStr.split("-").map(Number);
  const now = new Date();
  const dobUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (dobUtc > todayUtc) {
    return "Date of birth cannot be in the future.";
  }
  let age = now.getUTCFullYear() - y;
  const monthDiff = now.getUTCMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < d)) {
    age--;
  }
  if (age < 18) {
    return "Candidates must be at least 18 years old to register.";
  }
  return null;
}
