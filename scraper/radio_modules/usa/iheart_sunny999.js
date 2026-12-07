import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_sunny999';
const url = 'https://sunny999fm.iheart.com/schedule/';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
