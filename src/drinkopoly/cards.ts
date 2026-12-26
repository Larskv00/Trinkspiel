import {
  EX,
  SHOT,
  board,
  drink,
  drinkAll,
  effect,
  give,
  lasting,
  loserDrinks,
  manageOrDrink,
  moves,
  nothing,
  others,
  outcome,
  perMistake,
  pickMany,
  pickOne,
  taskOrDrink,
} from './plays';
import type { DrinkopolyCard } from './types';

/**
 * All 50 cards. `play` says which buttons a card has and who drinks what, so
 * keep it in sync if you change what a card asks for.
 */
export const cards: DrinkopolyCard[] = [
  // --- Interaktion (pink) ---
  {
    id: 1,
    category: 'interaktion',
    text: 'Tausche für die nächsten zwei Runden dein Oberteil mit der Person links von dir. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }),
  },
  {
    id: 2,
    category: 'interaktion',
    text: 'Lass die Person rechts von dir eine Nachricht von deinem Handy an einen deiner Kontakte senden. (Oder trinke 4 Schlucke)',
    play: taskOrDrink({ sips: 4 }),
  },
  {
    id: 3,
    category: 'interaktion',
    text: 'Rufe jemanden aus deinen Kontakten an und singe ein Geburtstagslied, egal ob die Person Geburtstag hat oder nicht. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }),
  },
  {
    id: 4,
    category: 'interaktion',
    text: 'Sprich bis zu deinem nächsten Zug mit einem Akzent deiner Wahl. Vergisst du es, trinke jedes Mal einen Schluck.',
    play: lasting(1, (turn) => ({
      title: `${turn.name} spricht mit Akzent`,
      text: `${turn.name} spricht bis zum nächsten Zug mit Akzent.`,
      penalty: { label: 'Akzent vergessen', drink: { sips: 1 }, who: [turn.name] },
    })),
  },
  {
    id: 5,
    category: 'interaktion',
    text: 'Lass dir von der Gruppe mit einem Stift ein lustiges Tattoo auf den Arm malen. (Oder trinke 2 Schlucke)',
    play: taskOrDrink({ sips: 2 }),
  },
  {
    id: 6,
    category: 'interaktion',
    text: 'Zeige der Runde das peinlichste Foto auf deinem Smartphone. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }),
  },
  {
    id: 7,
    category: 'interaktion',
    text: 'Setze dich für die nächsten zwei Runden auf den Schoß der Person gegenüber von dir. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }),
  },
  {
    id: 8,
    category: 'interaktion',
    text: 'Beichte der Runde eine Jugendsünde. Wenn die Gruppe die Story zu langweilig findet, trinke 2 Schlucke.',
    play: manageOrDrink('Gute Story', 'Zu langweilig', { sips: 2 }),
  },
  {
    id: 9,
    category: 'interaktion',
    text: 'Lass dich von der Person links von dir für 30 Sekunden im Gesicht kitzeln, ohne zu lachen. (Oder trinke 2 Schlucke)',
    play: taskOrDrink({ sips: 2 }, 30),
  },
  {
    id: 10,
    category: 'interaktion',
    text: 'Mache der Person rechts von dir ein extrem übertriebenes und langes Kompliment. (Oder trinke 1 Schluck)',
    play: taskOrDrink({ sips: 1 }),
  },
  {
    id: 11,
    category: 'interaktion',
    text: "Du bist ab jetzt der 'Gläser-Nachfüller'. Immer wenn ein Glas leer ist, musst du es einschenken, bis jemand anderes diese Karte zieht.",
    play: lasting(undefined, (turn) => ({
      title: `Gläser-Nachfüller: ${turn.name}`,
      text: `${turn.name} schenkt nach, sobald ein Glas leer ist.`,
      replaces: 'refill',
    })),
  },
  {
    id: 12,
    category: 'interaktion',
    text: 'Halte bis zu deinem nächsten Zug die Hand der Person links von dir. (Oder trinke 2 Schlucke)',
    play: (turn) => [
      {
        ...outcome(
          'Mach ich',
          effect({
            title: `${turn.name} hält die Hand von ${turn.left}`,
            text: `${turn.name} und ${turn.left} halten Händchen.`,
            lasts: turn.players.length,
          }),
        ),
        note: 'bis zum nächsten Zug',
      },
      outcome('Lieber trinken', { kind: 'drink', players: [turn.name], drink: { sips: 2 }, fine: true }),
    ],
  },
  {
    id: 13,
    category: 'interaktion',
    text: 'Erlaube der Gruppe, einen Post in deiner Social-Media-Story zu veröffentlichen. (Oder nimm einen Shot)',
    play: taskOrDrink(SHOT),
  },
  {
    id: 14,
    category: 'interaktion',
    text: "Spiele für die nächsten drei Runden die 'Stumme Person' – du darfst kein Wort sprechen. Wer redet, trinkt 2 Schlucke.",
    play: lasting(3, (turn) => ({
      title: `${turn.name} ist stumm`,
      text: `${turn.name} darf kein Wort sprechen.`,
      penalty: { label: 'Hat geredet', drink: { sips: 2 }, who: [turn.name] },
    })),
  },
  {
    id: 15,
    category: 'interaktion',
    text: 'Massiere der Person rechts von dir für eine Minute die Schultern. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }, 60),
  },

  // --- Aktiv (grün) ---
  {
    id: 16,
    category: 'aktiv',
    text: 'Mache 10 Liegestütze. Schaffst du es nicht, trinke für jeden fehlenden Liegestütz einen Schluck.',
    play: perMistake('Wie viele Liegestütze fehlen?', 10),
  },
  {
    id: 17,
    category: 'aktiv',
    text: 'Stehe bis zu deinem nächsten Zug auf einem Bein. Setzt du den Fuß ab, trinke 2 Schlucke.',
    play: lasting(1, (turn) => ({
      title: `${turn.name} steht auf einem Bein`,
      text: `${turn.name} steht bis zum nächsten Zug auf einem Bein.`,
      penalty: { label: 'Fuß abgesetzt', drink: { sips: 2 }, who: [turn.name] },
    })),
  },
  {
    id: 18,
    category: 'aktiv',
    text: 'Mache einen Kopfstand oder Handstand an der Wand für 10 Sekunden. (Oder nimm einen Shot)',
    play: taskOrDrink(SHOT, 10),
  },
  {
    id: 19,
    category: 'aktiv',
    text: 'Mache 15 Kniebeugen, während du dein Glas auf dem Kopf balancierst. Geht etwas daneben, trinke das Glas aus.',
    play: manageOrDrink('Geschafft', 'Etwas ging daneben', EX),
  },
  {
    id: 20,
    category: 'aktiv',
    text: 'Tanze für 30 Sekunden ohne Musik, als wärst du in einem Club. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }, 30),
  },
  {
    id: 21,
    category: 'aktiv',
    text: 'Renne einmal komplett ums Haus (oder die Wohnung). (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }),
  },
  {
    id: 22,
    category: 'aktiv',
    text: 'Planke für eine Minute. Wenn du vorzeitig zusammenbrichst, trinke 3 Schlucke.',
    play: manageOrDrink('Geschafft', 'Zusammengebrochen', { sips: 3 }, 60),
  },
  {
    id: 23,
    category: 'aktiv',
    text: 'Balanciere einen Löffel auf deiner Nase für 20 Sekunden. (Oder trinke 2 Schlucke)',
    play: taskOrDrink({ sips: 2 }, 20),
  },
  {
    id: 24,
    category: 'aktiv',
    text: 'Versuche, eine leere Getränkedose aus 2 Metern Entfernung in den Mülleimer zu werfen. Triffst du nicht, trinke 2 Schlucke.',
    play: manageOrDrink('Getroffen', 'Daneben', { sips: 2 }),
  },
  {
    id: 25,
    category: 'aktiv',
    text: "Mache den 'Ententanz' für eine halbe Minute. (Oder trinke 2 Schlucke)",
    play: taskOrDrink({ sips: 2 }, 30),
  },

  // --- Denksport (blau) ---
  {
    id: 26,
    category: 'denksport',
    text: "Zählt abwechselnd im Uhrzeigersinn hoch. Jede Zahl mit einer 7 oder ein Vielfaches von 7 muss durch 'Ex' ersetzt werden. Wer patzt, trinkt 2 Schlucke.",
    play: loserDrinks('Wer hat gepatzt?', { sips: 2 }),
  },
  {
    id: 27,
    category: 'denksport',
    text: "Nenne innerhalb von 15 Sekunden 5 Automarken, die mit dem Buchstaben 'B' beginnen. (Oder trinke 3 Schlucke)",
    play: taskOrDrink({ sips: 3 }, 15),
  },
  {
    id: 28,
    category: 'denksport',
    text: 'Sage das Alphabet rückwärts auf. Du hast 30 Sekunden Zeit. Für jeden Fehler gibt es einen Schluck.',
    play: perMistake('Wie viele Fehler waren es?', 26),
  },
  {
    id: 29,
    category: 'denksport',
    text: "Spiele mit der Person links von dir eine Runde 'Schere, Stein, Papier'. Der Verlierer trinkt 3 Schlucke.",
    play: loserDrinks('Wer hat verloren?', { sips: 3 }, (turn) => [turn.name, turn.left]),
  },
  {
    id: 30,
    category: 'denksport',
    text: 'Nenne 5 Songs von einer Band oder einem Künstler, den die Gruppe für dich aussucht. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }),
  },
  {
    id: 31,
    category: 'denksport',
    text: 'Beginne ein Wortspiel: Nenne ein Wort, die nächste Person muss ein zusammengesetztes Wort bilden (z. B. Bier – Bierglas). Wer hängen bleibt, trinkt 2 Schlucke.',
    play: loserDrinks('Wer bleibt hängen?', { sips: 2 }),
  },
  {
    id: 32,
    category: 'denksport',
    text: 'Zähle 5 Länder auf, die an Deutschland grenzen, ohne zu zögern. (Oder trinke 2 Schlucke)',
    play: taskOrDrink({ sips: 2 }),
  },
  {
    id: 33,
    category: 'denksport',
    text: 'Triff eine Vorhersage: Welche Zahl zeigt der nächste Würfelwurf? Liegst du falsch, trinke 1 Schluck.',
    play: (turn) => [
      {
        ...outcome('Tippen', {
          kind: 'number',
          ask: `Welche Zahl tippt ${turn.name}?`,
          min: 1,
          max: 6,
          then: (guess) => [
            {
              kind: 'dice',
              ask: `Getippt: ${guess}`,
              then: (value) => (value === guess ? [] : [drink(turn.name, { sips: 1 })]),
            },
          ],
        }),
        note: 'daneben: 1 Schluck',
      },
    ],
  },
  {
    id: 34,
    category: 'denksport',
    text: 'Erkläre einen Begriff, den dir dein Nachbar ins Ohr flüstert, nur mit Händen und Füßen (Pantomime). Die Gruppe muss ihn in 40 Sekunden erraten. (Oder trinke 3 Schlucke)',
    play: taskOrDrink({ sips: 3 }, 40),
  },
  {
    id: 35,
    category: 'denksport',
    text: 'Nenne 5 Dinge, die man im Badezimmer findet, in unter 10 Sekunden. (Oder trinke 2 Schlucke)',
    play: taskOrDrink({ sips: 2 }, 10),
  },
  {
    id: 36,
    category: 'denksport',
    text: 'Summe ein Lied. Wer es zuerst errät, darf 2 Schlucke verteilen. Errät es niemand, trinkst du 3 Schlucke.',
    play: (turn) => [
      {
        ...outcome('Erraten', give(undefined, 2, turn.players, { ask: 'Wer es zuerst wusste, verteilt 2 Schlücke' })),
        note: 'verteilt 2 Schlücke',
      },
      outcome('Niemand errät es', drink(turn.name, { sips: 3 })),
    ],
  },
  {
    id: 37,
    category: 'denksport',
    text: "'Ich packe meinen Koffer' – Spiele eine Runde mit der Gruppe. Wer als Erster einen Fehler macht, trinkt 3 Schlucke.",
    play: loserDrinks('Wer macht den ersten Fehler?', { sips: 3 }),
  },
  {
    id: 38,
    category: 'denksport',
    text: 'Nenne 3 Hauptstädte in Europa, die nicht Berlin, Paris oder London sind. (Oder trinke 2 Schlucke)',
    play: taskOrDrink({ sips: 2 }),
  },
  {
    id: 39,
    category: 'denksport',
    text: 'Ziehe eine Karte und lies sie laut vor, ohne dabei die Zähne zu zeigen. Schaffst du es nicht ohne Lachen, trinke 2 Schlucke.',
    play: manageOrDrink('Geschafft', 'Gelacht', { sips: 2 }),
  },
  {
    id: 40,
    category: 'denksport',
    text: 'Nenne rückwärts die Namen deiner Eltern. (Oder trinke 1 Schluck)',
    play: taskOrDrink({ sips: 1 }),
  },

  // --- Trink-Aufgabe (orange) ---
  {
    id: 41,
    category: 'trink',
    text: 'Wasserfall! Du beginnst zu trinken, die Person rechts von dir zieht nach, und so weiter. Erst wenn du absetzt, darf die nächste Person aufhören.',
    play: () => [nothing('Prost!')],
  },
  {
    id: 42,
    category: 'trink',
    text: "Bestimme einen 'Trink-Buddy'. Jedes Mal, wenn du in den nächsten drei Runden trinken musst, muss diese Person die gleiche Menge trinken.",
    play: (turn) => [
      {
        ...outcome(
          'Bestimmen',
          pickOne(`Wer ist der Trink-Buddy von ${turn.name}?`, others(turn), (buddy) => [
            effect({
              title: `${buddy} trinkt mit ${turn.name}`,
              text: `Immer wenn ${turn.name} trinken muss, trinkt ${buddy} die gleiche Menge.`,
              lasts: 3 * turn.players.length,
              modifier: { kind: 'follow', leader: turn.name, follower: buddy },
            }),
          ]),
        ),
        note: '3 Runden lang',
      },
    ],
  },
  {
    id: 43,
    category: 'trink',
    text: 'Trinke 2 Schlucke aus dem Glas der Person, die aktuell am weitesten hinten auf dem Spielfeld steht.',
    play: (turn) => [outcome('Prost!', drink(turn.name, { sips: 2 }))],
  },
  {
    id: 44,
    category: 'trink',
    text: 'Verteile insgesamt 5 Schlucke auf die Mitspieler deiner Wahl.',
    play: (turn) => [outcome('Verteilen', give(turn.name, 5, turn.players))],
  },
  {
    id: 45,
    category: 'trink',
    text: 'Nimm einen Shot deiner Wahl oder rücke 3 Felder auf dem Spielbrett zurück.',
    play: (turn) => [
      outcome('Shot nehmen', drink(turn.name, SHOT)),
      outcome('Zurück', board({ kind: 'move', by: -3 })),
    ],
  },
  {
    id: 46,
    category: 'trink',
    text: 'Alle Brillenträger in der Runde müssen 2 Schlucke trinken. (Gibt es keine, trinkst du selbst 3 Schlucke.)',
    play: (turn) => [
      outcome(
        'Prost!',
        pickMany(
          'Wer trägt eine Brille?',
          turn.players,
          (picked) => [picked.length ? drink(picked, { sips: 2 }) : drink(turn.name, { sips: 3 })],
          { hint: drinkAll({ sips: 2 }), none: `Niemand, ${turn.name} trinkt 3` },
        ),
      ),
    ],
  },
  {
    id: 47,
    category: 'trink',
    text: 'Die Person, die als Letztes auf der Toilette war, muss ihr Glas exen.',
    play: loserDrinks('Wer war zuletzt auf der Toilette?', EX),
  },
  {
    id: 48,
    category: 'trink',
    text: 'Trinke einen Schluck, ohne deine Hände zu benutzen (lass dir das Glas von jemandem an den Mund halten).',
    play: (turn) => [outcome('Prost!', drink(turn.name, { sips: 1 }))],
  },
  {
    id: 49,
    category: 'trink',
    text: 'Der jüngste und der älteste Spieler der Runde stoßen an und trinken je 3 Schlucke.',
    play: (turn) => [
      outcome('Prost!', {
        kind: 'pick',
        ask: 'Wer ist am jüngsten und wer am ältesten?',
        hint: drinkAll({ sips: 3 }),
        from: turn.players,
        count: 2,
        then: (picked) => [drink(picked, { sips: 3 })],
      }),
    ],
  },
  {
    id: 50,
    category: 'trink',
    text: 'Glück gehabt! Du darfst diese Karte behalten. Setze sie ein, um eine zukünftige Trink-Strafe komplett zu ignorieren.',
    play: moves('Joker behalten', { kind: 'joker' }),
  },
];
