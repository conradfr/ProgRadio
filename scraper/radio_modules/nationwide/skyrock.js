import axios from 'axios';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

let scrapedData = [];

const format = dateObj => {
  const firstStartTimeToday = moment(dateObj).startOf('day');
  const endStartTimeToday = moment(dateObj).endOf('day');

  // we use reduce instead of map to act as a map+filter in one pass
  const cleanedData = scrapedData.reduce(function (prev, curr) {
    const startDateTime = moment(curr.starts_at, moment.ISO_8601);
    const endDateTime = moment(curr.ends_at, moment.ISO_8601);

    if (startDateTime.isBefore(firstStartTimeToday) || startDateTime.isAfter(endStartTimeToday)) {
      return prev;
    }

    const host = (curr.radio_hosts || []).map((h) => h.name).join(', ') || null;

    const newEntry = {
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': curr.radio_emission_title,
      'description': curr.radio_emission_description || null,
      'img': curr.emission_cover_url || null,
      'host': host
    };

    prev.push(newEntry);
    return prev;
  }, []);

  return Promise.resolve(cleanedData);
};

const fetch = async dateObj => {
  const day = dateObj.format('YYYY-MM-DD');
  const url = `https://skyrock.fm/api/2020/radio/skyrock/emissions_grid/${day}`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  scrapedData = [...scrapedData, ...(response.data.scheduled_emissions || [])];

  return true;
};

const fetchAll = async dateObj => {
  scrapedData = [];

  /* radio schedule page has the format 6am -> 6am,
     so we get the previous day as well to get the full day and the filter the list later  */
  const previousDay = moment(dateObj);
  previousDay.subtract(1, 'days');

  await fetch(previousDay);
  return fetch(dateObj);
};

const getScrap = dateObj => {
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};

export default {
  getName: 'skyrock',
  supportTomorrow: true,
  getScrap
};
