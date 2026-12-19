export function validEmail(value: string) {
  return (
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) &&
    value.trim().length <= 254
  );
}
export function validNewPassword(password: string, confirmation: string) {
  return (
    password.length >= 12 && password.length <= 128 && password === confirmation
  );
}
export function callbackDestination(next: string | string[] | undefined) {
  return next === "reset" ? "/reset-password" : "/";
}
