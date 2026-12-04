import scrapAbstract from '../_abstract/_abstract_radioking.js';

const name = 'radio_collection';

const getScrap = (dateObj, _subRadio, config) => {
  const url = 'https://radiocollection.fr/emissions';
  return scrapAbstract.getScrap(dateObj, name, url, 'https://radiocollection.fr', config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
