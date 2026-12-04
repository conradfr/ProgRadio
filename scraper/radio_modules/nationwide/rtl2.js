import scrapAbstract from '../_abstract/_abstract_rtlgroup.js';

const name = 'rtl2';
const url = 'https://www.rtl2.fr/grille';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(url, name, dateObj);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
