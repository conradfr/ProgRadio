import scrapAbstract from '../_abstract/_abstract_nostalgie_be.js';

const name = 'nostalgie_be';

const getScrap = dateObj => {
  const url = 'https://www.nostalgie.be/radio/grille';
  return scrapAbstract.getScrap(dateObj, url);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
