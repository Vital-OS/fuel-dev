// Grober Event-Katalog für Fuel-Testing und Debugging.
// Nur feste UI-Aktionen, Ansichten, Attempt/Retry-Metadaten und Fehlercodes.
// Niemals Prompt, Text, Error-Message, UID oder Klientendaten mitschicken.
export const EVENTS = {
  fuel_start_view: 'fuel_start_view',
  fuel_shortcut: 'fuel_shortcut',
  fuel_log_layout: 'fuel_log_layout',
  fuel_catalog_pick: 'fuel_catalog_pick',
  app_opened: 'app_opened',
  ai_request_started: 'ai_request_started',
  ai_request_succeeded: 'ai_request_succeeded',
  ai_request_failed: 'ai_request_failed',
  ai_retry_scheduled: 'ai_retry_scheduled',
}
