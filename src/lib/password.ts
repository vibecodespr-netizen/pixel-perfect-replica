export const PASSWORD_MIN_LENGTH = 8;

/** Client-side password rules. Supabase Auth enforces its own policy server-side;
 * these checks give immediate, owner-readable feedback. */
export function passwordProblems(password: string, confirm?: string): string[] {
  const problems: string[] = [];
  if (password.length < PASSWORD_MIN_LENGTH) problems.push(`Use at least ${PASSWORD_MIN_LENGTH} characters.`);
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) problems.push("Include at least one letter and one number.");
  if (/\s/.test(password)) problems.push("Passwords cannot contain spaces.");
  if (confirm !== undefined && password !== confirm) problems.push("The two passwords do not match.");
  return problems;
}

export function passwordValid(password: string, confirm?: string): boolean {
  return passwordProblems(password, confirm).length === 0;
}
