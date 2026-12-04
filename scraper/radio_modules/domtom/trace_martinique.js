import moment from 'moment-timezone';
import scrapAbstract from '../_abstract/_abstract_trace.js';

const name = 'trace_martinique';

const getScrap = dateObj => {
  const dateWantedObj = moment(dateObj);

  dateObj.tz('America/Martinique');

  const url = 'http://mq.trace.fm/program/';
  return scrapAbstract.getScrap(dateObj, dateWantedObj, name, url);
};

export default {
  getName: name,
  supportTomorrow: scrapAbstract.supportTomorrow,
  getScrap
};
