import scrapAbstract from '../_abstract/_abstract_grouperadio.js';

const name = 'chlc';
const url = 'https://www.chlc.com/podcasts-et-programmation';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
