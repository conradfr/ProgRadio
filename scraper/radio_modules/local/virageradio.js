import scrapAbstract from '../_abstract/_abstract_espacegroup.js';

const name = 'virageradio';

const getScrap = (dateObj, _subRadio, config) => {
  const url = 'https://virginradio.fr/radio/grille-programme';
  return scrapAbstract.getScrap(dateObj, name, url, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
