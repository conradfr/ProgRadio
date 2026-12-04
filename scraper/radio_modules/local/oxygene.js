import scrapAbstract from '../_abstract/_abstract_radioking.js';

const name = 'oxygene';

const getScrap = (dateObj, _subRadio, config) => {
  const url = 'https://www.radiooxygene.fr/emissions';
  return scrapAbstract.getScrap(dateObj, name, url, 'https://www.radiooxygene.fr', config);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
