import moment from 'moment-timezone';
import scrapAbstract from '../_abstract/_abstract_1ere.js';

const name = 'reunion_la1ere';

const getScrap = dateObj => {
  const dateWantedObj = moment(dateObj);

  dateObj.tz('Indian/Reunion');

  const url = 'https://la1ere.francetvinfo.fr/reunion/programme-audio/';
  return scrapAbstract.getScrap(dateObj, dateWantedObj, name, url);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
