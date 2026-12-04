import moment from 'moment-timezone';
import scrapAbstract from '../_abstract/_abstract_trace.js';

const name = 'trace_reunion';

const getScrap = dateObj => {
  const dateWantedObj = moment(dateObj);

  dateObj.tz('Indian/Reunion');

  const url = 'http://re.trace.fm/program/';
  return scrapAbstract.getScrap(dateObj, dateWantedObj, name, url);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
