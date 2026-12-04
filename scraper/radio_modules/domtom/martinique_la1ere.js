import moment from 'moment-timezone';
import scrapAbstract from '../_abstract/_abstract_1ere.js';

const name = 'martinique_la1ere';

const getScrap = dateObj => {
  const dateWantedObj = moment(dateObj);

  dateObj.tz('America/Martinique');

  const url = 'https://la1ere.francetvinfo.fr/martinique/programme-audio/';
  return scrapAbstract.getScrap(dateObj, dateWantedObj, name, url);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
