import scrapAbstract from '../_abstract/_abstract_cogecolive.js';

const name = 'montreal985';
const stationId = 4;

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, stationId);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
