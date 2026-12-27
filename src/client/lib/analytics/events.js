// Grober Event-Katalog für Fuel-Testing und Debugging.
// Erlaubt sind nur Attempt/Retry-Metadaten und feste Error-Codes.
// Niemals Prompt, Text, Error-Message, UID oder Klientendaten mitschicken.
export const EVENTS = {
  app_opened: 'app_opened',
  ai_request_started: 'ai_request_started',
  ai_request_succeeded: 'ai_request_succeeded',
  ai_request_failed: 'ai_request_failed',
  ai_retry_scheduled: 'ai_retry_scheduled',
}
