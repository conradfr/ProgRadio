import scrapAbstract from '../_abstract/_abstract_bfm.js';

const name = 'bfmbusiness';

const getScrap = dateObj => {
  return scrapAbstract.getScrap(dateObj, 'https://www.bfmtv.com/economie/programme-tv-radio/');
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
