import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_dc101';
const url = 'https://dc101.iheart.com/schedule/';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
