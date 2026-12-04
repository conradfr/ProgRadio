import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';
import cache from '../../lib/cache.js';

// The grid has one list of shows for the week days, one for saturday and one for sunday,
// each after a <h2 class="highlighted-text-color">: "Lundi — Vendredi", "Samedi", "Dimanche".
// The short programs of the .infos block (news, weather...) are added as sections of the shows,
// each is a <h2> followed by <p> with the days and the times: "EN SEMAINE<br/>6h30 / 7h00 / ..."

// labels of the .infos days (uppercased, letters only) => iso week days
const infosDays = {
  'ENSEMAINE': [1, 2, 3, 4, 5],
  'LEWEEKEND': [6, 7],
  'LESAMEDI': [6],
  'LEDIMANCHE': [7],
};

let scraperConfig = {};
let scrapedData = {
  shows: [],
  nextDayShows: [],
  infos: []
};

const getDayLabel = day => {
  if (day === 6) {
    return 'samedi';
  } else if (day === 7) {
    return 'dimanche';
  }

  return 'lundi';
};

const setTime = (dateObj, hour, minute) => {
  return moment(dateObj)
    .hour(hour)
    .minute(minute)
    .second(0)
    .millisecond(0);
};

// "6h00 – 9h00" => start and end of the show on the given day
const parseRange = (dateObj, datetimeRaw) => {
  const match = (datetimeRaw || '').trim().match(/([0-9]{1,2})[hH]([0-9]{2}) – ([0-9]{1,2})[hH]([0-9]{2})/);

  if (!match) {
    return null;
  }

  const start = setTime(dateObj, parseInt(match[1], 10), parseInt(match[2], 10));
  const end = setTime(dateObj, parseInt(match[3], 10), parseInt(match[4], 10));

  if (start.isSameOrAfter(end)) {
    end.add(1, 'days');
  }

  return {start, end};
};

const format = async dateObj => {
  const shows = [];

  scrapedData.shows.forEach(entry => {
    const range = parseRange(dateObj, entry.datetime_raw);

    if (!range) {
      return;
    }

    shows.push({
      ...range,
      entry: {
        'date_time_start': range.start.toISOString(),
        'date_time_end': range.end.toISOString(),
        'title': entry.title.trim(),
        'host': (entry.host || '').replace(/\s+/g, ' ').trim() || null,
        'img': entry.img || null,
        'sections': []
      }
    });
  });

  // the last show ends the next day (ex: 19h00 – 5h00), it gets the sections of the next day
  // until the first show of the next day (which gets them on its own scrap)
  const nextDayObj = moment(dateObj).add(1, 'days');
  const nextDayFirstRange = parseRange(nextDayObj, (scrapedData.nextDayShows[0] || {}).datetime_raw);
  const nextDayLimit = nextDayFirstRange ? nextDayFirstRange.start : moment(nextDayObj).startOf('day');

  [dateObj, nextDayObj].forEach(day => {
    scrapedData.infos.forEach(info => {
      info.schedules
        .filter(schedule => schedule.days.includes(day.isoWeekday()))
        .forEach(schedule => {
          schedule.times.forEach(([hour, minute]) => {
            const start = setTime(day, hour, minute);

            if (!start.isBefore(nextDayLimit)) {
              return;
            }

            const show = shows.find(show => start.isSameOrAfter(show.start) && start.isBefore(show.end));

            if (show) {
              show.entry.sections.push({
                'date_time_start': start.toISOString(),
                'title': info.title
              });
            }
          });
        });
    });
  });

  const cleanedData = shows.map(show => show.entry);
  cleanedData.forEach(show => show.sections.sort((a, b) => a.date_time_start.localeCompare(b.date_time_start)));

  return Promise.resolve(cleanedData);
};

const getShows = ($, dayLabel) => {
  const heading = $('h2.highlighted-text-color')
    .filter((_i, el) => $(el).text().trim().toLowerCase().startsWith(dayLabel))
    .first();

  const data = heading.nextAll('ul.liste_programme').first().extract({
    shows: [
      {
        selector: 'li',
        value: {
          datetime_raw: '.horaire',
          title: '.nom_emission',
          host: '.presentateur',
          img: {
            selector: 'p.visuel > img',
            value: 'src'
          },
        }
      }
    ]
  });

  return data.shows || [];
};

// [{title: 'Météo', schedules: [{days: [1, 2, 3, 4, 5], times: [[6, 33], [7, 3], ...]}, ...]}, ...]
const getInfos = $ => {
  const infos = [];

  $('.infos h2').each((_i, heading) => {
    const title = $(heading).text().trim();
    const schedules = [];

    $(heading).nextUntil('h2', 'p').each((_j, p) => {
      $(p).find('br').replaceWith('\n');
      const [label, ...lines] = $(p).text().split('\n');
      const days = infosDays[label.toUpperCase().replace(/[^A-Z]/g, '')];

      if (!days) {
        logger.log('warn', `frequenceplus: unknown days "${label.trim()}" for ${title}`);
        return;
      }

      // "6h30 / 7h00 / 9H35"
      const times = [...lines.join(' ').matchAll(/([0-9]{1,2})\s*[hH]\s*([0-9]{2})?/g)]
        .map(match => [parseInt(match[1], 10), parseInt(match[2] || '0', 10)]);

      schedules.push({days, times});
    });

    if (title !== '' && schedules.length > 0) {
      infos.push({title, schedules});
    }
  });

  return infos;
};

const fetch = async dateObj => {
  const url = 'https://www.frequenceplus.fr/grille';

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);

  scrapedData = {
    shows: getShows($, getDayLabel(dateObj.isoWeekday())),
    nextDayShows: getShows($, getDayLabel(moment(dateObj).add(1, 'days').isoWeekday())),
    infos: getInfos($)
  };

  return Promise.resolve(true);
};

const fetchAll = dateObj => {
  return fetch(dateObj);
};

const getScrap = (dateObj, _sub_radio, config) => {
  scraperConfig = config;
  dateObj.tz('Europe/Paris');
  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};
export default {
  getName: 'frequenceplus',
  supportTomorrow: true,
  getScrap
};
