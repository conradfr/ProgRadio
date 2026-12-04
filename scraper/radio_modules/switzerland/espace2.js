import scrapAbstract from '../_abstract/_abstract_rts.js';

const name = 'espace2';

const getScrap = dateObj => {
  const url = 'https://programmesradio.rts.ch/espace-2/';
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
