# Fuel Analytics (PostHog)

## Konfiguration

- `VITE_POSTHOG_KEY`: Project API Token des bestätigten EU-PostHog-Projekts.
  Ohne Key wird nichts initialisiert und kein Request gesendet.
- `VITE_POSTHOG_HOST`: optional; Default ist `https://eu.i.posthog.com`.
- In `Vital-OS/fuel-dev` und `Vital-OS/vitalos` wird der Key als Actions-
  Variable oder Secret `VITE_POSTHOG_KEY` bereitgestellt. Die Build-Workflows
  reichen ihn an `build:cloud` beziehungsweise `build:firebase` weiter.
- Standalone Fuel nutzt `cookieless_mode: 'always'`. Das Projekt muss
  **Cookieless tracking** aktiviert haben (Stateless). Session Recording,
  Surveys, Web Experiments und Autocapture sind deaktiviert.
- Mini-Apps initialisieren keine Analytics. Die VitalOS-Shell nutzt ihre
  bereits vorhandene PostHog-Instanz; Fuel registriert diese für AI-Events
  über den browser-only Global-Key `__vitalos_posthog_instance__`.

## Events

| Event | Properties |
| --- | --- |
| `app_opened` | keine |
| `ai_request_started` | `attempt` |
| `ai_request_succeeded` | `attempt` |
| `ai_request_failed` | `attempt`, `code`, `retryable`, `final` |
| `ai_retry_scheduled` | `attempt`, `delay_ms` |

Die AI-Event-Properties enthalten **keine** Prompts, Mahlzeiten-/Nutzertexte,
Error-Messages, UIDs oder Klientendaten. Die bestehende Login-Identifikation
der VitalOS-Shell bleibt davon unberührt. Analytics-Fehler werden verschluckt,
damit sie weder Logging noch Retry-Verhalten beeinträchtigen.

## Prüfung

```sh
pnpm test:unit
VITE_POSTHOG_KEY=dummy-posthog-key pnpm run build:cloud
```

Der Build-Test verwendet bewusst nur einen Dummy-Key. Der reale Event-Nachweis
erfolgte erst nach Deployment im Browser und in PostHog Activity → Events.
