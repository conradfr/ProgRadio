import scrapAbstract from '../_abstract/_abstract_cogecolive.js';

const name = 'ckoi';
const stationId = 1;

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, stationId);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
