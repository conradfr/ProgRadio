import scrapAbstract from '../_abstract/_abstract_cogecolive.js';

const name = 'rythme1057';
const stationId = 3;

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, stationId);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
