import scrapAbstract from '../_abstract/_abstract_grouperadio.js';

const name = 'chox97';
const url = 'https://www.chox97.com/podcasts-et-programmation';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
