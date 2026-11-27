import scrapAbstract from '../_abstract/_abstract_radioking.js';

const name = 'rcb_radio';

const getScrap = (dateObj, _subRadio, config) => {
  const url = 'https://www.rcbradio.net/emissions';
  return scrapAbstract.getScrap(dateObj, name, url, 'https://www.rcbradio.net', config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
