import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_wrno';
const url = 'https://wrno.iheart.com/schedule/';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
