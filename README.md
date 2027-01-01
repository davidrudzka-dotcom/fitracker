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

## Funktionen

**Training**
- Training starten, Übungen aus einer Liste wählen oder eigene anlegen
- Sätze mit Gewicht und Wiederholungen loggen, Werte vom letzten Mal werden vorgeschlagen
- Verlauf aller Trainings mit Volumen und Dauer

**Ernährung**
- Tagebuch pro Tag mit Frühstück, Mittagessen, Abendessen, Snacks
- Suche in der Open-Food-Facts-Datenbank, Barcode-Scanner, manuelle Eingabe
- Zuletzt verwendete Lebensmittel für schnelles Eintragen
- Tagesziele für Kalorien, Eiweiß, Kohlenhydrate, Fett

**Fortschritt**
- Kalorien und Eiweiß der letzten 14 Tage als Diagramm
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

## Später als echte App installieren

Für eine eigenständige App (ohne Expo Go) oder den App Store wird ein Apple-Developer-Konto (99 $/Jahr) gebraucht. Der Build läuft dann in der Cloud, ohne Mac:

```powershell
npx eas-cli@latest build --platform ios
```
