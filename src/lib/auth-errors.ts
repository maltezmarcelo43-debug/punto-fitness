/** Turns a Supabase Auth error into a clear Spanish message for customers. */
export function authErrorMessage(error: { code?: string | undefined; status?: number | undefined; message?: string | undefined }, fallback: string): string {
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || msg.includes("rate limit"))
    return "Se pidieron demasiados correos en poco tiempo. Espera unos minutos y vuelve a intentarlo.";
  if (code === "user_already_exists" || code === "email_exists")
    return "Ya existe una cuenta con ese correo. Inicia sesión o usa «Olvidé mi contraseña».";
  if (code === "weak_password")
    return "La contraseña es muy débil. Usa al menos 8 caracteres combinando letras y números.";
  if (code === "email_address_invalid" || code === "validation_failed")
    return "Ese correo no es válido. Revísalo e inténtalo de nuevo.";
  if (code === "signup_disabled" || code === "email_provider_disabled")
    return "El registro de cuentas está desactivado por ahora. Escríbenos y te ayudamos.";
  if (msg.includes("sending") || msg.includes("smtp") || (error.status ?? 0) >= 500)
    return "No pudimos enviar el correo de confirmación. Inténtalo más tarde o escríbenos.";
  const ref = code || (error.status ? String(error.status) : "");
  return ref ? `${fallback} (código: ${ref})` : fallback;
}
