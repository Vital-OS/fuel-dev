# Fuel — Roadmap

Epic #76. Phasen sind Prioritäten, keine Release-Zusagen.

| Phase | Ergebnis | Issue |
| --- | --- | --- |
| P0 | ✅ Produktstruktur + Pages-Produktseite/Demo gemerged (`8b8624a`) | #77 |
| P0 | Privater synthetischer Klicktest, Hypothese prüfen | #80 |
| P0 | Free/Premium und Entitlements entscheiden | #81 |
| P1 | ✅ Meal Reuse im bestehenden UI (master `7b55e9f`) | #78 |
| P1 | ✅ Portionsskalierung + Tests (217/217 grün) | #79 |
| P1 | Standalone und integrierte Shell separat abnehmen | #80 |
| P2 | Küche und Töpfe als vorhandene Loops weiterentwickeln | #74, #75 |
| Separat | Reminder | #55 |
| Abhängig | Journal-Wrapper nach stabilem Smart-Logging-Kontrakt | #62 |

## Gates
1. Produktpage darf geplante Funktionen nicht als verfügbar ausgeben.
2. Klicktest: 2/3 unter bzw. gleich 30 Sekunden, korrekt gespeicherte Mengen für beide Tage.
3. Produktionsimplementation erst nach Prüfung der vorhandenen Komponenten und Datenmodelle; keine neue App und keine neuen Backend-Endpunkte ohne Bedarf.
4. Release über dokumentierten CI-Weg; Shell-Pin separat. Pages-Publish erst nach Review.
