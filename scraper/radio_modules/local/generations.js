import scrapAbstract from '../_abstract/_abstract_espacegroup.js';

const name = 'generations';

const getScrap = (dateObj, _subRadio, config) => {
  const url = 'https://generations.fr/radio/grille-programme';
  return scrapAbstract.getScrap(dateObj, name, url, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
