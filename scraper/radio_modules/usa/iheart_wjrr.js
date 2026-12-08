import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_wjrr';
const url = 'https://wjrr.iheart.com/schedule/';

const getScrap = (dateObj, _subRadio, config) => {
  return scrapAbstract.getScrap(dateObj, url, name, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
