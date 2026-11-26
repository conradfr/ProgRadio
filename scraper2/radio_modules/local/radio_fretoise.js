import scrapAbstract from '../_abstract/_abstract_proradio.js';

const name = 'radio_fretoise';

const getScrap = (dateObj, subRadio, config) => {
  const url = 'https://radiofretoise.fr/programmations/';
  return scrapAbstract.getScrap(dateObj, name, subRadio, url, config)
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
