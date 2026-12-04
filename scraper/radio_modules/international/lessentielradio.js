import scrapAbstract from '../_abstract/_abstract_radioking.js';

const name = 'lessentielradio';

// this show is more a section that is not correctly listed (09:00 to 19:00 every week day), remove it
const excludedTitles = ['La Story'];

const getScrap = async (dateObj, _subRadio, config) => {
  const url = 'https://lessentielradio.lu/programs';
  const data = await scrapAbstract.getScrap(dateObj, name, url, 'https://lessentielradio.lu', config);

  return data.filter(entry => !excludedTitles.includes(entry.title));
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
