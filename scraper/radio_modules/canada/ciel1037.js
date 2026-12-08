import scrapAbstract from '../_abstract/_abstract_grouperadio.js';

const name = 'ciel1037';
const url = 'https://www.ciel103.com/podcasts-et-programmation';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
