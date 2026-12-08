import scrapAbstract from '../_abstract/_abstract_cogecolive.js';

const name = 'rythme1029';
const stationId = 33;

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, stationId);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
