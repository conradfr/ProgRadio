import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_thebig98';
const url = 'https://thebig98.iheart.com/schedule/';

const getScrap = (dateObj, _subRadio, config) => {
  return scrapAbstract.getScrap(dateObj, url, name, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
