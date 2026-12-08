import scrapAbstract from '../_abstract/_abstract_cogecolive.js';

const name = 'rythme1001';
const stationId = 12;

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, stationId);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
