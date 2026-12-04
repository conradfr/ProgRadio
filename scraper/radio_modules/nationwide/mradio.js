  import scrapAbstract from '../_abstract/_abstract_espacegroup.js';

const name = 'mradio';

const getScrap = (dateObj, _subRadio, config) => {
  const url = 'https://mradio.fr/radio/grille-programme';
  return scrapAbstract.getScrap(dateObj, name, url, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
