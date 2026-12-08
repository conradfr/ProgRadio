import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_q1043';
const url = 'https://q1043.iheart.com/schedule/';

const getScrap = (dateObj, _subRadio, config) => {
  return scrapAbstract.getScrap(dateObj, url, name, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
