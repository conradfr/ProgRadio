import scrapAbstract from '../_abstract/_abstract_rts.js';

const name = 'la1ere';

const getScrap = dateObj => {
  const url = 'https://programmesradio.rts.ch/la-1ere/';
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
