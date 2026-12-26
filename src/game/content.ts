import { drink, drinks, effect, give, outcome, pickOne } from '../play/steps';
import {
  EX,
  beatTheClock,
  chosenOneBeatsTheClock,
  doItOrDrink,
  givers,
  ifTrueDrinks,
  ifTrueDrinksElseGives,
  nameDrinks,
  nameGives,
  nothing,
  somebodyGives,
  theOneDrinks,
  whoeverDrinks,
  whoeverGives,
} from './plays';
import type { Drink } from '../play/types';
import type { Card } from './types';
import {
  einzelCards,
  alleCards,
  teamImportedCards,
  zeitaufgabeImportedCards,
  importedThemenspielTopics,
  importedVotePairs,
} from './importedContent';
import {
  challengePlay,
  quizCards,
  extraChallengeCards,
  mathChallengeCard,
  virusRuleCards,
  virusTwistCards,
} from './moreContent';

// ---------------------------------------------------------------------------
// Themenspiel: shared template, one random player starts, next player who has
// no idea / repeats an idea drinks.
// ---------------------------------------------------------------------------
const themenspielTopics = [
  'Filme von Statham',
  'Lieder von Ufo361',
  'Lieder von Shakira',
  'Musik-Alben',
  'Biermarken',
  'Automarken',
  'Spiele-Namen',
  'Spiele-Genre',
  'Pokemon',
  'Animes',
  'Serien',
  'Pornodarsteller',
  'Städte',
  'Drogen',
  'Zigaretten/Vape-Marken',
  'Fußballvereine',
  'Rapper',
  'Süßigkeiten',
  'Cocktails',
  'Simpsons-Charaktere',
  ...importedThemenspielTopics,
];

const themenspielCards: Card[] = themenspielTopics.map((topic, i) => ({
  id: `themenspiel-${i}`,
  category: 'themenspiel',
  render: 'text',
  text: `Themenspiel: ${topic}\n\nReihum nennt jeder ein Beispiel. Die Person, die keine Idee mehr hat oder eine Idee wiederholt, trinkt {sips} Schlücke. {name} beginnt.`,
  sipRange: [2, 4],
  play: theOneDrinks('Wer ist raus?'),
}));

// ---------------------------------------------------------------------------
// Live-Events: 20 traits, 10 randomly become "trinkt", 10 "verteilt" each
// session (shuffled at deck-build time).
// ---------------------------------------------------------------------------
const liveEventTraits = [
  'aktuell Tennissocken trägt',
  'aktuell ein schwarzes T-Shirt trägt',
  'aktuell ein weißes T-Shirt trägt',
  'den meisten Bartwuchs hat',
  'raucht',
  'keinen Führerschein hat',
  'als Letztes gegoont hat',
  'gerade am meisten mitwippt, während Electro-Musik läuft',
  'eine Kette trägt',
  'ein Tattoo hat',
  'Sneaker trägt',
  'aktuell Single ist',
  'eine Brille trägt',
  'gerade barfuß ist',
  'als Erstes hier angekommen ist',
  'zuletzt auf der Toilette war',
  'gerade am meisten abgeht, während Hip-Hop läuft',
  'gerade am meisten mitsingt, während eine Ballade läuft',
  'die kürzeste Hose trägt',
  'ein Cap trägt',
];

/** These fit exactly one person, so nobody has to ask how many there are. */
const singleTraits = ['meisten', 'Letztes', 'Erstes', 'zuletzt', 'kürzeste'];

const liveEventCards: Card[] = liveEventTraits.map((trait, i) => ({
  id: `live-event-${i}`,
  category: 'live-event',
  render: 'text',
  text: `Wer ${trait}, {verb} {sips} Schlücke.`,
  sipRange: [1, 5],
  play: (card) => {
    const single = singleTraits.some((word) => trait.includes(word));
    if (card.text.includes('verteilt')) return (single ? somebodyGives : whoeverGives())(card);
    return (single ? theOneDrinks('Wer ist es?') : whoeverDrinks())(card);
  },
}));

// ---------------------------------------------------------------------------
// Challenge: category + start/end letter or letter count, revealed by tap.
// ---------------------------------------------------------------------------
const challengeCategories = [
  'Land',
  'Spirituosenmarke (über 10%)',
  'Palworld-Pal',
  'Disney-Charakter',
  'Gewürz',
  'Serien-Charakter',
  'Hunderasse',
  'Katzenrasse',
  'Festival',
  'Star-Wars-Charakter',
  'League-of-Legends-Charakter',
  'Politiker',
  'Fluss',
  'Videospiel',
  'Tier',
  'Rapper',
  'Beruf',
  'Vorname',
  'Marvel-Charakter',
  'Getränk',
];

const challengeCards: Card[] = challengeCategories.map((category, i) => ({
  id: `challenge-${i}`,
  category: 'challenge',
  render: 'challenge',
  text: category,
  challengeCategory: category,
  sipRange: [1, 3],
  play: challengePlay,
}));

// ---------------------------------------------------------------------------
// Zeitaufgabe: each entry appears twice in the pool.
// ---------------------------------------------------------------------------
const zeitaufgaben: { text: string; seconds: number; made?: Drink }[] = [
  { text: '{name} wählt eine Person aus, die in 30 Sekunden ihr Glas exen muss.', seconds: 30, made: EX },
  { text: '{name} wählt eine Person aus, die in 10 Sekunden 5 Fischarten nennen soll.', seconds: 10 },
  { text: '{name} wählt eine Person aus, die in 5 Sekunden 5 Tiere nennen soll.', seconds: 5 },
  { text: '{name} wählt eine Person aus, die in 15 Sekunden 5 Biermarken nennen muss.', seconds: 15 },
  { text: '{name} wählt eine Person aus, die in 20 Sekunden auf einem Bein stehen muss.', seconds: 20 },
  { text: '{name} wählt eine Person aus, die in 10 Sekunden 5 Filme nennen muss.', seconds: 10 },
  { text: '{name} wählt eine Person aus, die in 15 Sekunden ihren halben Drink leeren muss.', seconds: 15 },
  { text: '{name} wählt eine Person aus, die in 10 Sekunden 3 Länder in Europa nennen muss.', seconds: 10 },
];

const zeitaufgabeCards: Card[] = zeitaufgaben.flatMap((task, i) => [0, 1].map((copy) => ({
  id: `zeitaufgabe-${i}-${copy}`,
  category: 'zeitaufgabe' as const,
  render: 'text' as const,
  text: task.text,
  sipRange: [3, 5] as [number, number],
  play: chosenOneBeatsTheClock(task.seconds, task.made),
})));

// ---------------------------------------------------------------------------
// Pflicht / Wahrheit / Team / Event (persistent) - one-off, as given.
// ---------------------------------------------------------------------------
const pflichtCards: Card[] = [
  {
    id: 'pflicht-0',
    category: 'pflicht',
    render: 'text',
    text: '{name}, rieche an den Füßen aller Spieler oder trinke {sips} Schlücke. Wenn du es gemacht hast, darf der Spieler mit den am besten riechenden Füßen 3 Schlücke verteilen.',
    sipRange: [3, 3],
    play: (card) => [
      outcome('Gemacht', give(undefined, 3, card.players, { ask: 'Die besten Füße verteilen 3 Schlücke' })),
      outcome('Lieber trinken', drink(card.name, card.sips)),
    ],
  },
  {
    id: 'pflicht-1',
    category: 'pflicht',
    render: 'text',
    text: '{name}, rufe eine Person des anderen Geschlechts an und bitte sie um ein Date. Weigerst du dich, trinkst du {sips} Schlücke.',
    sipRange: [3, 5],
    play: doItOrDrink(undefined, 'Angerufen'),
  },
];

const wahrheitCards: Card[] = [
  {
    id: 'wahrheit-0',
    category: 'wahrheit',
    render: 'text',
    text: '{name}: Wenn du schon einmal sexuelle Fantasien mit einer Zeichentrickfigur hattest, trinkst du {sips} Schlücke.',
    sipRange: [2, 4],
    play: ifTrueDrinks(),
  },
];

const teamCards: Card[] = [
  {
    id: 'team-0',
    category: 'team',
    render: 'text',
    text: '{name} schließt die Augen und sagt, welche Augenfarbe {name2} hat. Wenn {name} falsch liegt, trinkt {name} {sips} Schlücke.',
    sipRange: [2, 4],
    play: (card) => [nothing('Richtig'), outcome('Falsch', drink(card.name, card.sips))],
  },
];

const eventCards: Card[] = [
  {
    id: 'event-0',
    category: 'event',
    render: 'text',
    text: 'Wählt einen Trinkpartner. Ab jetzt trinkt ihr für die nächsten 20 Karten immer gemeinsam.',
    play: (card) => [
      outcome('Weiter', {
        kind: 'pick',
        ask: 'Welche zwei trinken gemeinsam?',
        hint: 'für die nächsten 20 Karten',
        from: card.players,
        count: 2,
        then: (pair) => [
          effect({
            title: `${pair.join(' und ')} trinken gemeinsam`,
            text: `${pair.join(' und ')} sind Trinkpartner. Trinkt einer, trinkt der andere mit.`,
            lasts: 20,
            modifier: { kind: 'together', players: pair },
          }),
        ],
      }),
    ],
  },
];

// ---------------------------------------------------------------------------
// Events Einmalig: weight 4 by default, the three "peinliche Nachricht"
// cards are 1x im Pool.
// ---------------------------------------------------------------------------
type EinmaligDraft = Omit<Card, 'category' | 'render'>;

const eventEinmaligDrafts: EinmaligDraft[] = [
  {
    id: 'einmalig-0',
    text: '{name}, trinke {sips} {schlucke}.',
    sipRange: [1, 1],
    multiply: true,
    weight: 4,
    play: nameDrinks(),
  },
  {
    id: 'einmalig-1',
    text: '{name}, trinke {sips} {schlucke}.',
    sipRange: [2, 2],
    multiply: true,
    weight: 4,
    play: nameDrinks(),
  },
  {
    id: 'einmalig-2',
    text: '{name}, trinke {sips} {schlucke}.',
    sipRange: [3, 3],
    multiply: true,
    weight: 4,
    play: nameDrinks(),
  },
  {
    id: 'einmalig-3',
    text: '{name} verteilt zwischen 5 und 10 Schlücke auf mindestens zwei Personen.',
    sipRange: [5, 10],
    multiply: false,
    weight: 4,
    play: nameGives({ minPlayers: 2 }),
  },
  { id: 'einmalig-4', text: '{name}, exe dein Glas.', multiply: false, weight: 4, play: nameDrinks(EX) },
  {
    id: 'einmalig-5',
    text: '{name} kontrolliert: Wer am wenigsten im Becher hat, muss auffüllen und exen.',
    multiply: false,
    weight: 4,
    play: theOneDrinks('Wer hat am wenigsten im Becher?', EX),
  },
  {
    id: 'einmalig-6',
    text: '{name}, Kings Cup: Fülle ein Viertel deines Glases mit einem beliebigen Getränk deiner Wahl.',
    multiply: false,
    weight: 4,
    play: () => [nothing()],
  },
  {
    id: 'einmalig-7',
    text: '{name} setzt sein Glas an und trinkt, so viel er/sie möchte. Alle anderen müssen nachziehen.',
    multiply: false,
    weight: 4,
    play: () => [nothing()],
  },
  {
    id: 'einmalig-8',
    text: '{name}, trinke {sips} Schlücke aus dem Glas deines rechten oder linken Nachbarn.',
    sipRange: [3, 3],
    multiply: true,
    weight: 4,
    play: nameDrinks(),
  },
  {
    id: 'einmalig-9',
    text: 'Alle aus der Runde müssen jetzt ihrer Ex schreiben, dass es ihnen leidtut, wie sie sich verhalten haben. Wer sich weigert, muss sein Glas exen.',
    multiply: false,
    weight: 1,
    forAll: true,
    play: whoeverDrinks('Wer weigert sich?', EX, 'Alle haben geschrieben'),
  },
  {
    id: 'einmalig-10',
    text: 'Alle aus der Runde müssen jetzt ihrem Chef schreiben, dass sie Montag nicht zur Arbeit kommen, weil sie getrunken haben. Wer sich weigert, muss sein Glas exen.',
    multiply: false,
    weight: 1,
    forAll: true,
    play: whoeverDrinks('Wer weigert sich?', EX, 'Alle haben geschrieben'),
  },
  {
    id: 'einmalig-11',
    text: 'Alle aus der Runde müssen jetzt einem Elternteil schreiben, dass sie das Auto zu Schrott gefahren haben. Wer sich weigert, muss sein Glas exen.',
    multiply: false,
    weight: 1,
    forAll: true,
    play: whoeverDrinks('Wer weigert sich?', EX, 'Alle haben geschrieben'),
  },
  {
    id: 'einmalig-12',
    text: '{name}, trinke {sips} Schlücke, wenn du dich schon einmal an einem öffentlichen Ort selbst befriedigt hast.',
    sipRange: [3, 3],
    multiply: true,
    weight: 4,
    play: ifTrueDrinks(),
  },
  {
    id: 'einmalig-13',
    text: '{name}, wenn du dieses Jahr schon einmal krankgeschrieben warst, trinke {sips} Schlücke. Ansonsten verteile sie.',
    sipRange: [2, 4],
    multiply: true,
    weight: 4,
    play: ifTrueDrinksElseGives,
  },
  {
    id: 'einmalig-14',
    text: 'Jeder, der die "Chillig Trinken" App auf seinem Smartphone hat, darf {sips} Schlücke verteilen.',
    sipRange: [3, 3],
    multiply: true,
    weight: 4,
    forAll: true,
    play: whoeverGives('Wer hat die App?'),
  },
  {
    id: 'einmalig-15',
    text: '{name} verteilt {sips} Schlücke und trinkt selbst genauso viele.',
    sipRange: [5, 5],
    multiply: true,
    weight: 4,
    play: (card) => [outcome('Verteilen', drink(card.name, card.sips), give(card.name, card.sips, card.players))],
  },
];

const eventEinmaligCards: Card[] = eventEinmaligDrafts.map((c) => ({
  ...c,
  category: 'event-einmalig',
  render: 'text',
}));

// ---------------------------------------------------------------------------
// Vote: majority stays, minority drinks.
// ---------------------------------------------------------------------------
const votePairs: [string, string, number][] = [
  ['Lieber Arsch', 'oder Titten?', 2],
  ['Auf dem Land wohnen', 'oder in der Stadt wohnen?', 2],
  ['Blind sein', 'oder Taub sein?', 2],
  ['Keine Arme haben', 'oder keine Beine haben?', 2],
  ['Reich und alleine sein', 'oder arm und mit Familie sein?', 2],
  ['Goth-Girl', 'oder Snowbunny?', 2],
  ['Seestern und geil', 'oder freaky und hässlich?', 2],
  ['Jedes Wochenende in die Kirche gehen', 'oder jedes Wochenende auf Partys gehen?', 2],
  ['Bekifft ficken', 'oder betrunken ficken?', 2],
  ['Den Anus eines Hundes lecken', 'oder ihm einen blasen?', 2],
  ...importedVotePairs,
];

const voteCards: Card[] = votePairs.map(([a, b, sips], i) => ({
  id: `vote-${i}`,
  category: 'vote',
  render: 'vote',
  text: 'Stimmt alle gleichzeitig ab. Die Minderheit trinkt {sips} Schlücke.',
  optionA: a,
  optionB: b,
  sipRange: [sips, sips],
  multiply: true,
  play: whoeverDrinks('Wer ist in der Minderheit?', undefined, 'Gleichstand'),
}));

export const allCards: Card[] = [
  ...themenspielCards,
  ...liveEventCards,
  ...challengeCards,
  ...zeitaufgabeCards,
  ...pflichtCards,
  ...wahrheitCards,
  ...teamCards,
  ...eventCards,
  ...eventEinmaligCards,
  ...voteCards,
  ...einzelCards,
  ...alleCards,
  ...teamImportedCards,
  ...zeitaufgabeImportedCards,
  ...quizCards,
  ...extraChallengeCards,
  mathChallengeCard,
  ...virusRuleCards,
  ...virusTwistCards,
];
