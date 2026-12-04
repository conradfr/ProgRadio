import scrapAbstract from '../_abstract/_abstract_rts.js';

const name = 'optionmusique';

const getScrap = dateObj => {
  const url = 'https://programmesradio.rts.ch/option-musique/';
  return scrapAbstract.getScrap(dateObj, url, name);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
