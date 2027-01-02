// Standalone Fuel: anonyme, cookieless Produkt-Analytics.
// Ohne VITE_POSTHOG_KEY wird nichts initialisiert und kein Request gesendet.
// In der Shell wird stattdessen die vorhandene Shell-Instanz verwendet;
// standalone Fuel initialisiert hier seine eigene Instanz.
import posthog from 'posthog-js'

const env = import.meta.env || {}
const DEFAULT_HOST = 'https://eu.i.posthog.com'

export const POSTHOG_GLOBAL_KEY = '__vitalos_posthog_instance__'

export const analyticsConfig = {
  key: String(env.VITE_POSTHOG_KEY || '').trim(),
  host: String(env.VITE_POSTHOG_HOST || DEFAULT_HOST).trim(),
  enabled: false,
}
analyticsConfig.enabled = analyticsConfig.key !== ''

let initialized = false

function sharedInstance() {
  if (typeof window === 'undefined') return null
  return globalThis[POSTHOG_GLOBAL_KEY] || null
}

/** Einmalig initialisieren; Analytics darf den App-Start nie blockieren. */
export function initAnalytics() {
  if (!analyticsConfig.enabled || initialized || typeof window === 'undefined') return
  if (sharedInstance()) {
    initialized = true
    return
  }
  try {
    posthog.init(analyticsConfig.key, {
      api_host: analyticsConfig.host,
      cookieless_mode: 'always',
      autocapture: false,
      // Notification deep links may include a meal draft.
      property_denylist: ['$current_url', '$referrer', '$initial_referrer', '$initial_current_url', '$pathname', '$hash', '$search'],
      save_referrer: false,
      save_campaign_params: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_web_experiments: true,
      mask_personal_data_properties: true,
      respect_dnt: true,
    })
    globalThis[POSTHOG_GLOBAL_KEY] = posthog
    initialized = true
  } catch {
    // Analytics ist optional und darf die App niemals zum Absturz bringen.
  }
}

/** Grobes Event an die registrierte Instanz senden; kein Content-Tracking. */
export function track(event, properties) {
  const instance = sharedInstance()
  if (!instance) return
  try {
    instance.capture(event, properties || {})
  } catch {
    // Analytics darf die KI-Analyse oder Retry-Logik niemals unterbrechen.
  }
}
