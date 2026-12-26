import { drink, drinkAll, effect, give, outcome, pickMany, pickOne } from '../play/steps';
import type { Drink, EffectDraft, Penalty, Step } from '../play/types';
import { durationText, nothing, others, somebodyGives, EX, SHOT, type Play, type PlayContext } from './plays';
import type { Card } from './types';

// ---------------------------------------------------------------------------
// Quizfragen: emoji clue, tap to reveal the solution. No sip amount was given
// in the source sheet, so a default 2-4 (mode-scaled) applies for whoever
// didn't know it.
// ---------------------------------------------------------------------------
const quizItems: { prompt: string; clue: string; answer: string }[] = [
  { prompt: 'Errate die Serie', clue: '🎮👑🐉', answer: 'Game of Thrones' },
  { prompt: 'Errate den Film', clue: '🦁👑', answer: 'König der Löwen' },
  { prompt: 'Errate den Film', clue: '👤✂️🧤', answer: 'Edward mit den Scherenhänden' },
  { prompt: 'Errate den Film', clue: '🛳️👩‍❤️‍👨❄️💔', answer: 'Titanic' },
  { prompt: 'Errate den Film', clue: '🐯🐍🐼💥👊', answer: 'Kung Fu Panda' },
  { prompt: 'Errate den Film', clue: '🔍🐠', answer: 'Findet Nemo' },
  { prompt: 'Errate den Film', clue: '🧸🍺🚬', answer: 'TED' },
  { prompt: 'Errate die Serie', clue: '🏠💰🔫', answer: 'Haus des Geldes' },
  { prompt: 'Errate die Serie', clue: '🍔⭐🧽🍍', answer: 'Spongebob Schwammkopf' },
  { prompt: 'Errate die Serie', clue: '🏊‍♂️🏊‍♀️👙🌊🏖️', answer: 'Baywatch' },
  { prompt: 'Errate die Serie', clue: '👩🏻👱‍♀️🧁💸🗽', answer: '2 Broke Girls' },
  { prompt: 'Errate die Serie', clue: '👨👨👶', answer: 'Two and a Half Men' },
  { prompt: 'Errate die Serie', clue: '👨👨‍🔬⚗️💰👮', answer: 'Breaking Bad' },
  { prompt: 'Errate die Serie', clue: '👩‍❤️‍👨😷👨‍⚕️💉🏥', answer: "Grey's Anatomy" },
  { prompt: 'Errate die Serie', clue: '🔭💥⚛️', answer: 'The Big Bang Theory' },
  { prompt: 'Errate die Serie', clue: '🏃‍♂️🏃‍♂️☠️⚰️', answer: 'The Walking Dead' },
  { prompt: 'Errate die Serie', clue: '🏠♣️♠️♥️♦️', answer: 'House of Cards' },
  { prompt: 'Errate die Serie', clue: '⚫➡️🍊', answer: 'Orange Is The New Black' },
  { prompt: 'Errate die Serie', clue: '🇺🇸👹📃', answer: 'American Horror Story' },
  { prompt: 'Errate die Serie', clue: '☠️👩🤫📼', answer: 'Tote Mädchen lügen nicht' },
  { prompt: 'Errate die Serie', clue: '🏃‍♂️🏢👮‍♂️🦢', answer: 'Prison Break' },
  { prompt: 'Errate die Serie', clue: '🧛‍♂️📓🖋️', answer: 'Vampire Diaries' },
];

export const quizCards: Card[] = quizItems.map((q, i) => ({
  id: `quiz-${i}`,
  category: 'quiz',
  render: 'quiz',
  quizPrompt: q.prompt,
  text: q.clue,
  quizAnswer: q.answer,
  sipRange: [2, 4],
  multiply: true,
  play: (card) => [
    outcome(
      'Weiter',
      { kind: 'reveal', button: 'Auflösung anzeigen' },
      pickMany('Wer wusste es nicht?', card.players, (picked) => [drink(picked, card.sips)], {
        hint: drinkAll({ sips: card.sips }),
        none: 'Alle wussten es',
      }),
    ),
  ],
}));

// ---------------------------------------------------------------------------
// Zufalls-Challenges: same tap-to-reveal mechanic as the letter challenges,
// just drawing from a color/sport/landmark/word pool instead.
// ---------------------------------------------------------------------------
const extraChallenges: { category: string; family: Card['challengeFamily'] }[] = [
  { category: 'Tier', family: 'color' },
  { category: 'Länderflagge', family: 'color' },
  { category: 'Markenlogo', family: 'color' },
  { category: 'Straßenschild', family: 'color' },
  { category: 'Obst/Gemüse', family: 'letterStart' },
  { category: 'Sportler/in aus diesem Sport', family: 'sport' },
  { category: 'Sehenswürdigkeit – in welchem Land?', family: 'landmark' },
  { category: 'Lied mit diesem Wort', family: 'word' },
];

/** Uncover the clue, play it out, the losers drink and the winner hands out double. */
export const challengePlay: Play = (card) => [
  outcome(
    'Weiter',
    { kind: 'reveal', button: 'Aufdecken' },
    pickMany(
      'Wer hat verloren?',
      card.players,
      (losers) => {
        if (losers.length === 0) return [];
        const winners = card.players.filter((p) => !losers.includes(p));
        const winner = winners.length === 1 ? winners[0] : undefined;
        return [
          drink(losers, card.sips),
          give(winner, card.sips * 2, card.players, {
            ask: winner ? undefined : `Der Gewinner verteilt ${card.sips * 2} Schlücke`,
          }),
        ];
      },
      { hint: drinkAll({ sips: card.sips }), none: 'Unentschieden' },
    ),
  ),
];

export const extraChallengeCards: Card[] = extraChallenges.map((c, i) => ({
  id: `challenge-extra-${i}`,
  category: 'challenge',
  render: 'challenge',
  text: c.category,
  challengeCategory: c.category,
  challengeFamily: c.family,
  sipRange: [1, 3],
  play: challengePlay,
}));

export const mathChallengeCard: Card = {
  id: 'challenge-math-0',
  category: 'challenge',
  render: 'text',
  text: 'Wer zuerst "4 + 4 × 5 + 13" korrekt ausrechnet, darf {sips} Schlücke verteilen.',
  sipRange: [3, 5],
  multiply: true,
  play: somebodyGives,
};

// ---------------------------------------------------------------------------
// Virus - persistent rules: stay active for the next cards. Rules that change
// how drinks are counted are applied by the app, for all others the list of
// active rules has a button that counts the penalty.
// ---------------------------------------------------------------------------
/** How many cards a virus rule stays active. */
const RULE_CARDS = 20;

const fine = (card: PlayContext, label: string, drink: Drink, who = card.players): Penalty => ({ label, drink, who });

const persistentRules: {
  text: string;
  dissolution: string;
  /** Short name for the chip, what breaking the rule costs, and what the app applies by itself. */
  rule: (card: PlayContext) => Pick<EffectDraft, 'title' | 'penalty' | 'modifier' | 'ending'>;
  play?: Play;
}[] = [
  {
    text: "Ab jetzt darf niemand mehr das Verb \"trinken\" benutzen. Für jeden Fehler trinkt derjenige einen Schluck zur Strafe.",
    dissolution: "Ihr dürft das Verb \"trinken\" wieder benutzen.",
    rule: (card) => ({ title: 'Nicht „trinken“ sagen', penalty: fine(card, 'Hat „trinken“ gesagt', { sips: 1 }) }),
  },
  {
    text: '{name} bekommt die Polen-Karte. Irgendwann im Laufe des Spiels kannst du eine Aufgabe, die für jemanden anderen bestimmt war, klauen und für dich beanspruchen.',
    dissolution: '{name} hat die Polen-Karte verloren.',
    rule: (card) => ({ title: `Polen-Karte: ${card.name}`, modifier: { kind: 'thief', player: card.name } }),
  },
  {
    text: 'Tauscht eure Gläser von rechts nach links.',
    dissolution: 'Ihr dürft eure Gläser wieder zurücktauschen.',
    rule: () => ({ title: 'Gläser getauscht' }),
  },
  {
    text: 'Ihr heißt ab jetzt wie euer rechter Sitznachbar und müsst euch so ansprechen. Bei jedem Fehler muss ein Schluck getrunken werden!',
    dissolution: 'Ihr könnt euch jetzt wieder mit euren richtigen Vornamen ansprechen.',
    rule: (card) => ({ title: 'Ihr heißt wie euer rechter Nachbar', penalty: fine(card, 'Falscher Name', { sips: 1 }) }),
  },
  {
    text: '{name} bekommt die Zauberspiegel-Karte. Jedes Mal, wenn {name} trinken muss, kann er/sie alle Schlücke auf einen anderen Spieler übertragen!',
    dissolution: '{name} ist kein Zauberspiegel mehr.',
    rule: (card) => ({ title: `Zauberspiegel: ${card.name}`, modifier: { kind: 'mirror', player: card.name } }),
  },
  {
    text: 'Niemand darf mehr den Tisch berühren. Strafe: 2 Schlücke!',
    dissolution: 'Ihr dürft den Tisch wieder berühren.',
    rule: (card) => ({ title: 'Tisch nicht berühren', penalty: fine(card, 'Hat den Tisch berührt', { sips: 2 }) }),
  },
  {
    text: '{name} ist der/die Rächer/in! Sobald jemand an eine andere Person Schlücke verteilt, darf {name} entscheiden, ob er/sie diese ebenfalls trinken muss.',
    dissolution: '{name} ist nicht mehr der/die Rächer/in.',
    rule: (card) => ({ title: `Rächer: ${card.name}`, modifier: { kind: 'avenger', player: card.name } }),
  },
  {
    text: 'Alle müssen {name} jetzt mit "Meister" ansprechen. 2 Schlücke bei jedem Fehler.',
    dissolution: '{name}, du bist jetzt nicht mehr der "Meister".',
    rule: (card) => ({
      title: `„Meister“ ${card.name}`,
      penalty: fine(card, '„Meister“ vergessen', { sips: 2 }, others(card)),
    }),
  },
  {
    text: '{name} muss ab jetzt jeden Satz mit "in meinem Arsch" beenden. Für jeden Fehler gibt es 2 Schlücke.',
    dissolution: '{name} kann aufhören, am Satzende "in meinem Arsch" zu sagen.',
    rule: (card) => ({
      title: `${card.name}: „in meinem Arsch“`,
      penalty: fine(card, `${card.name} hat es vergessen`, { sips: 2 }, [card.name]),
    }),
  },
  {
    text: '{name} ist der Penner des Abends! {name} trinkt jedes Mal 2 Schlücke, wenn ihm/ihr jemand 10 Cent gibt!',
    dissolution: '{name}, du bist kein Penner mehr.',
    rule: (card) => ({
      title: `Penner des Abends: ${card.name}`,
      penalty: fine(card, `${card.name} bekommt 10 Cent`, { sips: 2 }, [card.name]),
    }),
  },
  {
    text: 'Weder "Ja" noch "Nein"! Sobald jemand eines der beiden Worte sagt, muss er 3 Schlücke trinken.',
    dissolution: 'Ihr dürft wieder "Ja" und "Nein" sagen.',
    rule: (card) => ({ title: 'Weder „Ja“ noch „Nein“', penalty: fine(card, 'Hat Ja oder Nein gesagt', { sips: 3 }) }),
  },
  {
    text: 'Weder "Alkohol" noch "Trinken"! Sobald jemand eins der beiden Wörter sagt, muss er 3 Schlücke konsumieren.',
    dissolution: 'Ihr dürft wieder "Alkohol" und "Trinken" sagen.',
    rule: (card) => ({
      title: 'Weder „Alkohol“ noch „Trinken“',
      penalty: fine(card, 'Hat Alkohol oder Trinken gesagt', { sips: 3 }),
    }),
  },
  {
    text: '{name} ist ein schwarzes Loch. Jedes Mal, wenn jemand trinken muss, nimmt {name} ihm einen Schluck ab.',
    dissolution: '{name} ist nicht mehr das schwarze Loch.',
    rule: (card) => ({ title: `Schwarzes Loch: ${card.name}`, modifier: { kind: 'black-hole', player: card.name } }),
  },
  {
    text: '{name} darf ab jetzt keine Pronomen (ich, du, er, ...) mehr sagen. 2 Schlücke für jeden Fehler.',
    dissolution: '{name} darf wieder ganz normal Pronomen benutzen.',
    rule: (card) => ({
      title: `${card.name}: keine Pronomen`,
      penalty: fine(card, `${card.name} hat ein Pronomen gesagt`, { sips: 2 }, [card.name]),
    }),
  },
  {
    text: 'Alle ungeraden Schlücke werden verdoppelt.',
    dissolution: 'Die ungeraden Schlücke werden nicht mehr verdoppelt.',
    rule: () => ({ title: 'Ungerade zählt doppelt', modifier: { kind: 'double-odd' } }),
  },
  {
    text: '{name} ist Question-Master. Wer ihm/ihr eine Frage beantwortet, trinkt 2 Schlücke.',
    dissolution: '{name} ist nicht mehr der Question-Master.',
    rule: (card) => ({
      title: `Question-Master: ${card.name}`,
      penalty: fine(card, `Hat ${card.name} geantwortet`, { sips: 2 }, others(card)),
    }),
  },
  {
    text: '{name}, die anderen Spieler dürfen dir ab sofort jederzeit Fragen stellen. Wenn du nicht antwortest, musst du einen Schluck trinken.',
    dissolution: '{name} darf eure Fragen wieder normal beantworten.',
    rule: (card) => ({
      title: `${card.name} muss antworten`,
      penalty: fine(card, `${card.name} hat nicht geantwortet`, { sips: 1 }, [card.name]),
    }),
  },
  {
    text: '{name}, wähle deinen Sklaven. Dieser muss deine Schlücke trinken, bis wir das Gegenteil sagen.',
    dissolution: '{name} muss seine Schlücke wieder selbst trinken.',
    rule: (card) => ({ title: `Sklave von ${card.name}` }),
    play: (card) => [
      outcome(
        'Wählen',
        pickOne(`Wen macht ${card.name} zum Sklaven?`, others(card), (player) => [
          effect({
            title: `${player} trinkt für ${card.name}`,
            text: `${player} muss die Schlücke von ${card.name} trinken.`,
            lasts: 10,
            modifier: { kind: 'stand-in', from: card.name, to: player },
            ending: { text: card.ending },
          }),
        ]),
      ),
    ],
  },
  {
    text: 'Jeder Spieler hat bis zum Ende des Spiels eine imaginäre Pistole mit 3 Schüssen. Wenn ihr auf eine Person schießt, trinkt sie einen Schluck.',
    dissolution: 'Alle Spieler haben wieder 3 Schüsse übrig.',
    rule: (card) => ({ title: 'Pistole mit 3 Schüssen', penalty: fine(card, 'Wurde getroffen', { sips: 1 }) }),
  },
  {
    text: '{name}, such dir einen Gegenstand aus. Nach jeder Runde wird der Gegenstand zum linken Mitspieler weitergegeben.',
    dissolution: 'Der Spieler, der den Gegenstand gerade hat, verteilt 6 Schlücke.',
    rule: (card) => ({
      title: 'Gegenstand wandert nach links',
      ending: {
        text: card.ending,
        outcomes: [
          outcome(
            'Verteilen',
            pickOne('Wer hat den Gegenstand?', card.players, (player) => [give(player, 6, card.players)], {
              hint: 'verteilt 6 Schlücke',
            }),
          ),
        ],
      },
    }),
  },
  {
    text: '{name} ist jetzt Staffelläufer. Wähle einen beliebigen Gegenstand. Nach jeder Runde wird der Gegenstand an den rechten Mitspieler weitergegeben. Wer den Gegenstand erhält, muss einen Shot trinken.',
    dissolution: 'Das Staffellauf-Spiel ist beendet. Wir hoffen, euch haben die Shots geschmeckt.',
    rule: (card) => ({ title: 'Staffellauf nach rechts', penalty: fine(card, 'Hat den Gegenstand bekommen', SHOT) }),
  },
  {
    text: '{name} ist jetzt Caesar. Jedes Mal, wenn ein Spieler trinken muss, entscheidet {name}: Daumen hoch – der Spieler trinkt seine Schlücke nicht. Daumen runter – der Spieler trinkt die doppelte Anzahl.',
    dissolution: '{name} ist nicht mehr Caesar.',
    rule: (card) => ({ title: `Caesar: ${card.name}`, modifier: { kind: 'caesar', player: card.name } }),
  },
  {
    text: '{name} muss alle Sätze mit "Häää?" beenden.',
    dissolution: '{name}, hör auf, andauernd "Häää" zu sagen.',
    rule: (card) => ({ title: `${card.name} sagt „Häää?“` }),
  },
  {
    text: 'Ab jetzt und bis zum Ende des Spiels darf niemand mehr eine Kippe rauchen. Alle, die dagegen verstoßen, müssen ein volles Glas auf Ex trinken.',
    dissolution: 'Ihr dürft wieder rauchen.',
    rule: (card) => ({ title: 'Rauchverbot', penalty: fine(card, 'Hat geraucht', EX) }),
  },
  {
    text: 'Ihr sprecht nun in einem Dialekt eurer Wahl.',
    dissolution: 'Ihr könnt aufhören, Dialekt zu schwätzen.',
    rule: () => ({ title: 'Alle sprechen Dialekt' }),
  },
  {
    text: '{name} muss vor jedem Schluck bellen.',
    dissolution: '{name} kann aufhören zu bellen.',
    rule: (card) => ({ title: `${card.name} bellt vor jedem Schluck` }),
  },
];

export const virusRuleCards: Card[] = persistentRules.map((r, i) => ({
  id: `virus-rule-${i}`,
  category: 'virus',
  render: 'text',
  text: r.text,
  dissolutionText: r.dissolution,
  play:
    r.play ??
    ((card) => {
      const draft: EffectDraft = {
        text: card.text,
        lasts: RULE_CARDS,
        ending: { text: card.ending },
        ...r.rule(card),
      };
      return [{ ...outcome('Regel gilt', effect(draft)), note: durationText(draft) }];
    }),
}));

// ---------------------------------------------------------------------------
// Virus - immediate twists: the second half is uncovered after the first.
// ---------------------------------------------------------------------------
const TWIST: Step = { kind: 'reveal', button: 'Auflösung anzeigen' };

/** One person drinks 3 or 4 sips - and then comes the twist. */
const victimTwist =
  (ask: string, sips: number, twist: (player: string, card: PlayContext) => Step[]): Play =>
  (card) => [
    outcome(
      'Weiter',
      pickOne(ask, card.players, (player) => [drink(player, sips), TWIST, ...twist(player, card)], {
        hint: `trinkt ${sips} Schlücke`,
      }),
    ),
  ];

const twists: { text: string; dissolution: string; play: Play }[] = [
  {
    text: 'Wählt alle gemeinsam den Spieler, der am meisten verträgt. Er/sie trinkt 4 Schlücke.',
    dissolution: 'Twist: Er/sie rächt sich und darf 3 Schlücke verteilen!',
    play: victimTwist('Wer verträgt am meisten?', 4, (player, card) => [give(player, 3, card.players)]),
  },
  {
    text: 'Wählt eine Person unter euch, sie trinkt 3 Schlücke.',
    dissolution: 'Twist: Wärst mal nicht so dumm gewesen – die Person trinkt nochmal 3 Schlücke.',
    play: victimTwist('Wen wählt ihr?', 3, (player) => [
      { kind: 'confirm', label: 'Prost!', ask: `${player} trinkt nochmal 3 Schlücke` },
      drink(player, 3),
    ]),
  },
  {
    text: 'Wählt eine Person unter euch, sie trinkt 3 Schlücke.',
    dissolution: 'Twist: Unser Genie rächt sich und darf 5 Schlücke verteilen.',
    play: victimTwist('Wen wählt ihr?', 3, (player, card) => [give(player, 5, card.players)]),
  },
  {
    text: 'Jeder wählt selbst: Kopf oder Zahl?',
    dissolution: 'Twist: Jeder, der Zahl gewählt hat, trinkt 2 Schlücke.',
    play: (card) => [
      outcome(
        'Weiter',
        TWIST,
        pickMany('Wer hat Zahl gewählt?', card.players, (picked) => [drink(picked, 2)], {
          hint: drinkAll({ sips: 2 }),
          none: 'Niemand',
        }),
      ),
    ],
  },
  {
    text: 'Die goldene Zahl: Jeder Spieler wählt eine Zahl zwischen 1 und 10 und merkt sie sich. {name} beginnt.',
    dissolution: 'Twist: Alle Spieler trinken ihre gewählte Zahl in Schlücken.',
    play: (card) => [
      outcome('Weiter', TWIST, { kind: 'each', ask: 'Welche Zahl hatte wer?', players: card.players, min: 1, max: 10 }),
    ],
  },
  {
    text: 'Die goldene Zahl: Jeder Spieler wählt eine Zahl zwischen 1 und 10 und merkt sie sich. {name} beginnt.',
    dissolution: 'Twist: Alle Spieler, die eine Zahl unter 5 gewählt haben, trinken 6 Schlücke.',
    play: (card) => [
      outcome(
        'Weiter',
        TWIST,
        pickMany('Wer hatte eine Zahl unter 5?', card.players, (picked) => [drink(picked, 6)], {
          hint: drinkAll({ sips: 6 }),
          none: 'Niemand',
        }),
      ),
    ],
  },
];

export const virusTwistCards: Card[] = twists.map((t, i) => ({
  id: `virus-twist-${i}`,
  category: 'virus',
  render: 'twist',
  text: t.text,
  dissolutionText: t.dissolution,
  play: t.play,
}));
