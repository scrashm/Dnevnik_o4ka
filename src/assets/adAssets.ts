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
    caption:
      'ОТПУСК НА ЮГЕ\nИнформационный детокс\nНезабываемые ощущения\nПрисоединяйся к СВОим',
  },
  {
    image: require('../../assets/AD/Cyber.jpeg'),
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
  {
    image: require('../../assets/AD/Vano.png'),
    url: '',
    caption: 'КУРСЫ ОРНИТОЛОГИИ ДЛЯ ДЕТЕЙ ОТ 3-18 ЛЕТ',
  },
  {
    image: require('../../assets/AD/guk.png'),
    url: '',
    caption: 'Опухоль головного мозга. Причины, симптомы и лечение.',
  },
];
