// The API rejects passwords bcrypt would truncate. Count bytes, including multi-byte scripts.
export function passwordProblem(password: string, confirmation: string) {
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) return "passwordHint";
  if (password !== confirmation) return "mismatch";
}
