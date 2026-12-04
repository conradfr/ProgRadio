import scrapAbstract from '../_abstract/_abstract_ici.js';

const name = 'france_bleu';

// sub radio "france_bleu_<key>" => ici.fr grid name (radio/grille-programmes/<name>)
const localGrids = {
  'main': '107-1',
  'paris': '107-1',
  'alsace': 'alsace',
  'armorique': 'armorique',
  'auxerre': 'auxerre',
  'azur': 'azur',
  'bassenormandie': 'normandie-caen',
  'bearn': 'bearn',
  'belfortmontbeliard': 'belfort-montbeliard',
  'berry': 'berry',
  'besancon': 'besancon',
  'bourgogne': 'bourgogne',
  'breizhizel': 'breizh-izel',
  'champagneardenne': 'champagne-ardenne',
  'cotentin': 'cotentin',
  'creuse': 'creuse',
  'dromeardeche': 'drome-ardeche',
  'elsass': 'elsass',
  'gardlozere': 'gard-lozere',
  'gascogne': 'gascogne',
  'gironde': 'gironde',
  'hautenormandie': 'normandie-rouen',
  'herault': 'herault',
  'isere': 'isere',
  'larochelle': 'la-rochelle',
  'limousin': 'limousin',
  'loireocean': 'loire-ocean',
  'lorrainenord': 'lorraine-nord',
  'maine': 'maine',
  'mayenne': 'mayenne',
  'nord': 'nord',
  'occitanie': 'toulouse',
  'orleans': 'orleans',
  'paysbasque': 'pays-basque',
  'paysdauvergne': 'pays-d-auvergne',
  'paysdesavoie': 'pays-de-savoie',
  'perigord': 'perigord',
  'picardie': 'picardie',
  'poitou': 'poitou',
  'provence': 'provence',
  'rcfm': 'rcfm',
  'roussillon': 'roussillon',
  'saintetienneloire': 'saint-etienne-loire',
  'sudlorraine': 'sud-lorraine',
  'touraine': 'touraine',
  'vaucluse': 'vaucluse'
};

const getScrap = (dateObj, subRadio) => {
  const key = (subRadio || 'france_bleu_main').replace(/^france_bleu_/, '');
  const urlName = localGrids[key];

  if (urlName === undefined) {
    return Promise.reject(new Error(`france_bleu - unknown sub radio ${subRadio}`));
  }

  return scrapAbstract.getScrap(dateObj, urlName, subRadio);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
