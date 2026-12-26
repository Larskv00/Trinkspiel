import type { ImageSourcePropType } from 'react-native';
import { art } from '../theme/art';

export type GameMode = {
  id: string;
  title: string;
  description: string;
  image: ImageSourcePropType;
  /** Multiplier applied to every card's sip count. Undefined = not a card-based mode. */
  multiplier?: number;
};

export const gameModes: GameMode[] = [
  {
    id: 'cordes-modus',
    title: 'Cordes Modus',
    description: 'Niveau: sogenannte Kinderverarsche',
    image: require('../../assets/modes/cordes-modus.jpg'),
    multiplier: 1,
  },
  {
    id: 'entspannter-abend',
    title: 'Entspannter Abend',
    description: 'Niveau: Flashclub',
    image: require('../../assets/modes/Enspannter Abend.jpg'),
    multiplier: 2,
  },
  {
    id: 'tequila-mit-bier',
    title: 'Tequila mit Bier mischen',
    description: 'Niveau: Dorfkinder',
    image: require('../../assets/modes/Tequila mit Bier mischen.jpeg'),
    multiplier: 3,
  },
  {
    id: 'chillig-einen-trinken',
    title: 'Chillig einen Trinken',
    description: 'Niveau: Straßenschilder klauen',
    image: require('../../assets/modes/Chillig einen Trinken.jpg'),
    multiplier: 4,
  },
  {
    id: 'vortrinken',
    title: 'Vortrinken',
    description: 'Niveau: Spuckeimer trinken',
    image: require('../../assets/modes/Vortrinken-modus.jpeg'),
    multiplier: 5,
  },
  {
    id: 'drinkopoly',
    title: 'Drinkopoly',
    description: 'Brettspiel',
    image: art.board,
  },
];
