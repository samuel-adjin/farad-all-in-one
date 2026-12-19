/**
 * Settings for password-protecting a PDF, and the pure rules that check them.
 *
 * The PDF standard security handler used here (RC4 128-bit, revision 3) only
 * reads the first 32 bytes of a password and needs PDFDocEncoding. Printable
 * ASCII up to 32 characters keeps every byte meaningful and opens in any viewer.
 */

export type Permission = "printing" | "copying" | "modifying";

export type ProtectOptions = {
  password: string;
  confirm: string;
  ownerPassword: string;
  /** Allowed actions. Only applied when an owner password is set. */
  allow: Record<Permission, boolean>;
};

export type OptionErrors = Partial<Record<"password" | "confirm" | "ownerPassword", string>>;

export const LIMITS = { minPassword: 4, maxPassword: 32 } as const;

const PRINTABLE_ASCII = /^[\x20-\x7E]*$/;

export function defaultOptions(): ProtectOptions {
  return {
    password: "",
    confirm: "",
    ownerPassword: "",
    allow: { printing: true, copying: true, modifying: true },
  };
}

function passwordError(value: string, label: string): string | undefined {
  if (value.length < LIMITS.minPassword) return `${label} must be at least ${LIMITS.minPassword} characters.`;
  if (value.length > LIMITS.maxPassword) return `${label} can be at most ${LIMITS.maxPassword} characters.`;
  if (!PRINTABLE_ASCII.test(value)) return "Use English letters, numbers, spaces and common symbols only.";
  return undefined;
}

/**
 * Returns an error per field. Fields the user hasn't typed in yet are still
 * reported so the save button stays disabled; the form decides when to show them.
 */
export function validateOptions(options: ProtectOptions): OptionErrors {
  const errors: OptionErrors = {};
  if (options.password === "") errors.password = "Enter a password.";
  else {
    const error = passwordError(options.password, "Password");
    if (error) errors.password = error;
  }
  if (options.confirm !== options.password) errors.confirm = "Passwords don’t match.";
  if (options.ownerPassword !== "") {
    const error = passwordError(options.ownerPassword, "Owner password");
    if (error) errors.ownerPassword = error;
    else if (options.ownerPassword === options.password) {
      errors.ownerPassword = "Use a different password from the one that opens the file.";
    }
  }
  return errors;
}

export const hasErrors = (errors: OptionErrors) => Object.keys(errors).length > 0;

export type Strength = "weak" | "fair" | "strong";

/** A rough hint only; length matters most for RC4 passwords. */
export function passwordStrength(password: string): Strength {
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z\d]/].filter((re) => re.test(password)).length;
  if (password.length >= 12 && classes >= 3) return "strong";
  if (password.length >= 8 && classes >= 2) return "fair";
  return "weak";
}

/** True when any action is blocked, which only has effect with an owner password. */
export const restrictsPermissions = (options: ProtectOptions) =>
  options.ownerPassword !== "" && Object.values(options.allow).some((allowed) => !allowed);
