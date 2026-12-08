import scrapAbstract from '../_abstract/_abstract_cogecolive.js';

const name = 'fm93';
const stationId = 6;

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, stationId);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
