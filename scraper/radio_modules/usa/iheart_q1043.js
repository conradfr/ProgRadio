import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_q1043';
const url = 'https://q1043.iheart.com/schedule/';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
