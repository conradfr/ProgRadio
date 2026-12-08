import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_dc101';
const url = 'https://dc101.iheart.com/schedule/';

const getScrap = (dateObj, _subRadio, config) => {
  return scrapAbstract.getScrap(dateObj, url, name, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
