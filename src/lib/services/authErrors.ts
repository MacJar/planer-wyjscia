const MESSAGES: Partial<Record<string, string>> = {
  invalid_credentials: "Nieprawidłowy e-mail lub hasło.",
  email_not_confirmed: "Najpierw potwierdź adres e-mail linkiem z wiadomości.",
  user_already_exists: "Konto z tym adresem już istnieje. Zaloguj się.",
  weak_password: "Hasło jest za słabe. Użyj co najmniej 6 znaków.",
  email_address_invalid: "Ten adres e-mail jest nieprawidłowy.",
  over_email_send_rate_limit: "Wysłano za dużo wiadomości. Spróbuj ponownie za godzinę.",
  over_request_rate_limit: "Za dużo prób. Spróbuj ponownie za kilka minut.",
  otp_expired: "Link potwierdzający wygasł albo był już użyty. Spróbuj się zalogować.",
};

/** Supabase Auth reports errors in English; the sailor sees them in Polish. */
export function authErrorMessage(error: { code?: string | null }): string {
  return MESSAGES[error.code ?? ""] ?? "Coś poszło nie tak. Spróbuj ponownie.";
}
