import type { ImageSourcePropType } from 'react-native';

export interface AdItem {
  image: ImageSourcePropType;
  url: string;
  caption: string;
}

export const AD_ITEMS: AdItem[] = [
  {
    image: require('../../assets/AD/Lepeha.png'),
    url: 'https://t.me/MySaveOrig',
    caption: '2,3 миллиона гривен подьёмных по ссылке',
  },
  {
    image: require('../../assets/AD/Cyber.png'),
    url: 'https://scrashm.github.io/Cyberpanks/',
    caption: 'Луксмаксинг по ссылке',
  },
  {
    image: require('../../assets/AD/kisel.jpeg'),
    url: 'https://scrashm.github.io/kisel/',
    caption: 'Лучший кисель в Липецке!',
  },
  {
    image: require('../../assets/AD/dibuny_station.jpg'),
    url: 'https://scrashm.github.io/DIBUNY/',
    caption: 'DIBUNY STATION OF DEATH',
  },
];
