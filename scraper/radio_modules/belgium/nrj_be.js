import scrapAbstract from '../_abstract/_abstract_nrj_be.js';

const name = 'nrj_be';
const url = 'https://www.nrj.be/grille';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(url, name, dateObj);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
