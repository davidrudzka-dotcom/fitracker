# FitTracker

iOS-App (Expo / React Native) zum Tracken von Krafttraining und Ernährung. Alle Daten liegen lokal auf dem iPhone (SQLite).

## Auf dem iPhone starten

1. Im App Store **Expo Go** installieren.
2. iPhone und PC ins selbe WLAN.
3. Im Ordner `fit-tracker`:

   ```powershell
   npx expo start
   ```

4. Den QR-Code im Terminal mit der iPhone-Kamera scannen, die App öffnet sich in Expo Go.
   Klappt das WLAN nicht (z. B. Firewall), stattdessen `npx expo start --tunnel` nutzen.

Änderungen am Code werden sofort auf dem iPhone neu geladen.

Vorschau im Browser (ohne iPhone): `npx expo start --web`. Dafür ist die
`metro.config.js` da, die Datenbank läuft dann im Browser.

## Funktionen

**Training**
- Übungen direkt hinzufügen, ohne „Training starten“: der Tag wird automatisch zum Training
- Sätze mit Gewicht und Wiederholungen, Werte vom letzten Mal werden vorgeschlagen
- Stoppuhr mit Gesamtzeit und Rundenzeit; auf Wunsch startet nach jedem Satz
  automatisch eine neue Runde (Pausenzeit). Läuft weiter, auch wenn die App geschlossen wird
- Verlauf aller Trainings, vergangene Trainings nachträglich bearbeitbar

**Ernährung**
- Tagebuch pro Tag mit Frühstück, Mittagessen, Abendessen, Snacks
- Suche in Open Food Facts, Barcode-Scanner, manuelle Eingabe
- Mahlzeiten als Vorlage speichern und mit einem Tipp wieder eintragen
- Tagesziele für Kalorien, Eiweiß, Kohlenhydrate, Fett

**Fortschritt**
- Körperkarte (vorne/hinten) mit Ampelfarben: Sätze pro Muskel und Woche
  (Hauptmuskel 1 Satz, mittrainierter Muskel 0,5; grün ab 10 Sätzen)
- Übersicht und Wochenverlauf für jede Muskelgruppe
- Körpergewicht mit Verlauf
- Kalorien und Eiweiß der letzten 14 Tage
- Pro Übung: geschätztes 1RM, Höchstgewicht und Volumen über die Zeit

## Projektstruktur

```
src/app/(training)   Training-Tab
src/app/(food)       Ernährungs-Tab (Tagebuch, Suche, Scanner, Ziele)
src/app/(progress)   Fortschritts-Tab
src/db/              Datenbank-Schema und Abfragen
src/lib/             Formatierung, Open-Food-Facts-Anbindung
src/components/      Gemeinsame UI-Bausteine und Diagramme
```

## Als eigene App installieren (kostenlos, Sideloadly)

1. Auf GitHub unter **Actions → „iOS-App bauen (unsigniert)“ → Run workflow** den Build starten.
2. Nach dem Lauf unter **Artifacts** die `.ipa` herunterladen und entpacken.
3. Mit **Sideloadly** (braucht iTunes und iCloud von apple.com) per Kabel aufs iPhone installieren.
4. Alle 7 Tage in Sideloadly neu signieren: einfach über die bestehende App installieren. Die Daten bleiben erhalten, solange App, Apple-ID und Bundle-ID gleich bleiben.

## Drahtlose Updates (EAS Update)

Änderungen am JavaScript-Code (Screens, Funktionen, Berechnungen) kommen ohne neuen Build aufs iPhone:

```powershell
npx eas-cli@latest update --channel production --message "Was sich geändert hat"
```

Die App lädt das Update beim nächsten Start im Hintergrund und zeigt es ab dem darauffolgenden Start.
Neue native Pakete (z. B. HealthKit, Benachrichtigungen) brauchen weiterhin einen neuen Build.

## Später mit bezahltem Apple-Konto

Für eine eigenständige App (ohne Expo Go) oder den App Store wird ein Apple-Developer-Konto (99 $/Jahr) gebraucht. Der Build läuft dann in der Cloud, ohne Mac:

```powershell
npx eas-cli@latest build --platform ios
```
