import moment from 'moment-timezone';
import scrapAbstract from '../_abstract/_abstract_trace.js';

const name = 'trace_guyane';

const getScrap = dateObj => {
  const dateWantedObj = moment(dateObj);

  dateObj.tz('America/Cayenne');

  const url = 'http://gy.trace.fm/program/';
  return scrapAbstract.getScrap(dateObj, dateWantedObj, name, url);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
