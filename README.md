# Chillig Trinken

Ein Trinkspiel fürs Handy: Karte ziehen, Aufgabe erledigen, Schlücke verteilen. Mit dabei ist Drinkopoly, das Brettspiel. Das Handy zählt für alle mit: Schlücke, Shots und Gläser auf ex.

![Startbild, Moduswahl, Schlücke verteilen, Bierdeckel und Drinkopoly](docs/vorschau.jpg)

Ab 18. Alkoholfreie Getränke sind immer erlaubt, und niemand muss mitmachen.

## Android

1. Öffne diesen Link auf dem Handy: **[Chillig-Trinken.apk herunterladen](https://github.com/Larskv00/Trinkspiel/releases/latest/download/Chillig-Trinken.apk)**
2. Tippe auf die geladene Datei. Beim ersten Mal fragt Android, ob dein Browser Apps installieren darf. Erlaube es und geh zurück.
3. Tippe auf „Installieren“.

Bricht die Installation ab, ist meistens noch eine ältere Version der App auf dem Handy. Lösche sie zuerst.

## iPhone

1. Öffne **<https://larskv00.github.io/Trinkspiel/>** in Safari.
2. Tippe auf „Teilen“ und dann auf „Zum Home-Bildschirm“.

Danach startet das Spiel wie eine App und läuft auch ohne Internet. Der Link funktioniert genauso auf jedem anderen Handy, Tablet oder Computer.

## Selbst weiterbauen

Du brauchst [Node.js](https://nodejs.org) ab Version 20.19.

```sh
npm install
npx expo start
```

| Ordner            | Inhalt                                             |
| ----------------- | -------------------------------------------------- |
| `src/game/`       | Texte aller Karten und die Regeln des Kartenspiels |
| `src/drinkopoly/` | Felder, Karten und Regeln von Drinkopoly           |
| `src/screens/`    | die Bildschirme                                    |
| `assets/`         | Zeichnungen, Fotos und Schriften                   |

Jede Änderung im Zweig `main` baut automatisch eine neue Android-App (unter [Releases](https://github.com/Larskv00/Trinkspiel/releases)) und eine neue Browser-Version.

## Lizenzen

Die Schriften Knewave und Signika stehen unter der SIL Open Font License, die Texte dazu liegen in `assets/fonts/`. Das Grundgerüst stammt aus der Expo-Vorlage (MIT, siehe `docs/LICENSE-expo-vorlage.txt`).
