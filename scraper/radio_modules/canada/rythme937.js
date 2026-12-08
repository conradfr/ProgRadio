import scrapAbstract from '../_abstract/_abstract_cogecolive.js';

const name = 'rythme937';
const stationId = 10;

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, stationId);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
