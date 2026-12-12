import axios from 'axios';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = [];
// api shows: day is 0 = sunday (sent as float: 0.0), start_time/end_time are "HH:mm" (Europe/Paris),
// end_time <= start_time means the show ends the next day (22:00 -> 07:00, 22:00 -> 00:00)

const timeRegexp = /^([0-9]{1,2}):([0-9]{2})/;

const dateTimeFromTime = (dateObj, time) => {
  const match = (time || '').match(timeRegexp);

  if (!match) {
    return null;
  }

  return moment(dateObj)
    .hour(parseInt(match[1], 10))
    .minute(parseInt(match[2], 10))
    .second(0)
    .millisecond(0);
};

const format = async dateObj => {
  dateObj.tz('Europe/Paris');
  const dayIndex = dateObj.day();

  const cleanedData = scrapedData
    .filter(entry => entry.active !== false && Math.round(Number(entry.day)) === dayIndex)
    .reduce(function (prev, entry) {
      const startDateTime = dateTimeFromTime(dateObj, entry.start_time);
      const endDateTime = dateTimeFromTime(dateObj, entry.end_time);

      if (startDateTime === null || endDateTime === null || !entry.name) {
        return prev;
      }

      if (!endDateTime.isAfter(startDateTime)) {
        endDateTime.add(1, 'days');
      }

      const newEntry = {
        'date_time_start': startDateTime.toISOString(),
        'date_time_end': endDateTime.toISOString(),
        'title': entry.name.trim(),
      };

      if (entry.description && entry.description.trim() !== '') {
        newEntry.description = entry.description.replace(/\s+/g, ' ').trim();
      }

      if (entry.host && entry.host.trim() !== '') {
        newEntry.host = entry.host.trim();
      }

      prev.push(newEntry);
      return prev;
    }, [])
    .sort((a, b) => a.date_time_start.localeCompare(b.date_time_start));

  return Promise.resolve(cleanedData);
};

const baseUrl = 'https://bordeauxmediafm.com';
const appIdRegexp = /appId\s*[=:]\s*["'`]([0-9a-f]{24})["'`]/;

// base44 app: the app id is in the api url and changes when the site is republished as a new app.
// It is in an inline script of the page, otherwise in the sdk config of the app-params chunk
const fetchAppId = async () => {
  const pageUrl = `${baseUrl}/grille`;
  logger.log('info', `fetching ${pageUrl}`);
  const page = await axios.get(pageUrl);

  let match = page.data.match(appIdRegexp);
  if (match) {
    return match[1];
  }

  const chunk = page.data.match(/\/assets\/app-params-[A-Za-z0-9_-]+\.js/);
  if (chunk) {
    logger.log('info', `fetching ${baseUrl}${chunk[0]}`);
    const script = await axios.get(`${baseUrl}${chunk[0]}`);
    match = script.data.match(appIdRegexp);
    if (match) {
      return match[1];
    }
  }

  throw new Error('bordeauxmediafm - app id not found');
};

const fetch = async dateObj => {
  const appId = await fetchAppId();
  const url = `${baseUrl}/api/apps/${appId}/entities/Show/v2/list?q=%7B%22active%22:true%7D&limit=200`;
  dateObj.locale('fr');

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  scrapedData = response.data.items || [];

  return Promise.resolve(true);
};

const fetchAll = dateObj => {
  return fetch(dateObj);
};

const getScrap = dateObj => {
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};
export default {
  getName: 'bordeauxmediafm',
  supportTomorrow: true,
  getScrap
};
