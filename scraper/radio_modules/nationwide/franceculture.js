import scrapAbstract from '../_abstract/_abstract_radiofrance_webscrap.js';

const name = 'franceculture';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(name, dateObj);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
