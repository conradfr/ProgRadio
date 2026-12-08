import scrapAbstract from '../_abstract/_abstract_iheart.js';

const name = 'iheart_kfbx';
const url = 'https://970kfbx.iheart.com/schedule/';

const getScrap = (dateObj, _subRadio, config) => {
  return scrapAbstract.getScrap(dateObj, url, name, config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
