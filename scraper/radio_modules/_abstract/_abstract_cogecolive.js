import moment from 'moment-timezone';
import axios from 'axios';
import { convert } from 'html-to-text';
import logger from '../../lib/logger.js';

// Cogeco stations (98.5 Montréal, FM93...): https://api.cogecolive.com/shows returns the shows of a
// station between two dates, with their slots (trueschedule) in local time.

const timezone = 'America/Montreal';
const apiFormat = 'YYYY-MM-DD';

const fetchDay = async (stationId, day) => {
  const date = day.format(apiFormat);
  const url = `https://api.cogecolive.com/shows?stationId=${stationId}&dateFrom=${date}%2000:00:00&dateTo=${date}%2023:59:00&with=images,shows,trueschedule,users,stations`;

  logger.log('info', `fetching ${url}`);

  try {
    const response = await axios.get(url);
    return response.data?.shows || [];
  } catch (error) {
    logger.log('error', `cogecolive - error fetching ${url}: ${error.message}`);
    return [];
  }
};

const getHost = show => {
  const hosts = (show.users?.ANIMATOR || [])
    .map(user => [user.firstName, user.lastName].filter(Boolean).join(' '))
    .filter(host => host !== '');

  return hosts.length > 0 ? hosts.join(', ') : null;
};

const format = (shows, dayStart, dayEnd) => {
  const seen = new Set();
  const cleanedData = [];

  shows.forEach(show => {
    (show.trueschedule || []).forEach(slot => {
      const start = moment.tz(slot.begin, timezone);

      // the previous day request can return the same slot
      if (seen.has(slot.begin) || start.isBefore(dayStart) || !start.isBefore(dayEnd)) {
        return;
      }

      seen.add(slot.begin);

      cleanedData.push({
        'date_time_start': start.toISOString(),
        'date_time_end': moment.tz(slot.end, timezone).toISOString(),
        'title': show.name,
        'description': show.description ? convert(show.description, { wordwrap: false }) : null,
        'img': show.images?.profile?.ori || null,
        'host': getHost(show)
      });
    });
  });

  return cleanedData.sort((a, b) => a.date_time_start.localeCompare(b.date_time_start));
};

const getScrap = async (dateObj, stationId) => {
  dateObj.tz(timezone);

  const dayStart = moment(dateObj).startOf('day');
  const dayEnd = moment(dayStart).add(1, 'days');

  // a show starting the day before can go past midnight
  const previousShows = await fetchDay(stationId, moment(dayStart).subtract(1, 'days'));
  const shows = await fetchDay(stationId, dayStart);

  return format([...previousShows, ...shows], dayStart, dayEnd);
};

export default {
  supportTomorrow: true,
  getScrap
};
