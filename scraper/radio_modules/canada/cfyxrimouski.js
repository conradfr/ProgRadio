import scrapAbstract from '../_abstract/_abstract_grouperadio.js';

const name = 'cfyxrimouski';
const url = 'https://www.cfyxrimouski.com/programmation';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
