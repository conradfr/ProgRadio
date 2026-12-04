import scrapAbstract from '../_abstract/_abstract_rtlgroup.js';

const name = 'funradio';
const url = 'https://www.funradio.fr/grille';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(url, name, dateObj);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
