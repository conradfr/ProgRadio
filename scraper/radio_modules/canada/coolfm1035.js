import scrapAbstract from '../_abstract/_abstract_grouperadio.js';

const name = 'coolfm1035';
const url = 'https://www.coolfm.biz/podcasts-et-programmation';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
