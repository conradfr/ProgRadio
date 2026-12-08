import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

// https://rouge.ch/programme/ is the weekly grid, one tab per day (Lundi...Dimanche):
//   <p><img></p> <h3>6/9 Camille et sa bande</h3> <ul><li>6H07 | L'info qui réveille</li>...</ul> (x3)
// the weekend tabs only have <h3>HITS NON STOP !</h3>, with no hours: one entry for the whole day.
// The "Nos émissions" sidebar has the hosts: "6/9 Rouge Matin (Vincent, Camille et Tom)".

const url = 'https://rouge.ch/programme/';
const timezone = 'Europe/Zurich';

const dayFr = {
  'lundi': 1,
  'mardi': 2,
  'mercredi': 3,
  'jeudi': 4,
  'vendredi': 5,
  'samedi': 6,
  'dimanche': 7
};

// "6/9 Camille et sa bande" => {start: 6, end: 9, title: "Camille et sa bande"}
const showRegexp = /^([0-9]{1,2})\s*\/\s*([0-9]{1,2})\s*-?\s*(.+)$/;
// "6H07 | L'info qui réveille", "7h55 | Le classique Rouge"
const sectionRegexp = /^([0-9]{1,2})\s*h\s*([0-9]{2})\s*\|\s*(.+)$/i;

const clean = text => (text || '').replace(/\s+/g, ' ').trim();

// "?_t=1749106454" cache buster
const getImg = img => img ? img.replace(/\?.*$/, '') : null;

// "HITS NON STOP !" => "Hits non stop !"
const getTitle = title => title === title.toUpperCase() ? title.charAt(0) + title.slice(1).toLowerCase() : title;

const at = (day, hour, minute = 0) => moment(day).hour(hour).minute(minute).second(0).millisecond(0);

// "6/9" => "Vincent, Camille et Tom"
const getHosts = $ => {
  const hosts = {};

  $('h2:contains("Nos émissions")').closest('div').find('li').each((i, li) => {
    const match = clean($(li).text()).match(/^([0-9]{1,2})\s*\/\s*([0-9]{1,2}).*\(([^)]+)\)\s*$/);

    if (match !== null) {
      hosts[`${Number(match[1])}/${Number(match[2])}`] = clean(match[3]);
    }
  });

  return hosts;
};

const format = ($, dateObj) => {
  const dayNum = dateObj.isoWeekday();
  const tabIndex = $('.et_pb_tabs_controls li').toArray()
    .findIndex(li => dayFr[clean($(li).text()).toLowerCase()] === dayNum);

  if (tabIndex === -1) {
    logger.log('error', `rouge - no tab for day ${dayNum}`);
    return [];
  }

  const day = moment(dateObj).startOf('day');
  const hosts = getHosts($);
  const shows = [];
  let img = null;

  $('.et_pb_tab').eq(tabIndex).find('.et_pb_tab_content').children().each((i, el) => {
    const element = $(el);

    // the image is before the title of its show
    if (element.is('p') && element.find('img').length > 0) {
      img = getImg(element.find('img').first().attr('src'));
      return;
    }

    if (element.is('h3')) {
      const title = clean(element.text());
      const match = title.match(showRegexp);

      if (match === null) {
        // no hours: the whole day ("HITS NON STOP !")
        shows.push({
          'date_time_start': at(day, 0).toISOString(),
          'date_time_end': moment(day).add(1, 'days').toISOString(),
          'title': getTitle(title),
          'img': img,
          'sections': []
        });
      } else {
        const start = at(day, Number(match[1]));
        const end = at(day, Number(match[2]));

        if (!end.isAfter(start)) {
          end.add(1, 'days');
        }

        shows.push({
          'date_time_start': start.toISOString(),
          'date_time_end': end.toISOString(),
          'title': clean(match[3]),
          'host': hosts[`${Number(match[1])}/${Number(match[2])}`] || null,
          'img': img,
          'sections': []
        });
      }

      img = null;
      return;
    }

    // the segments of the last show
    if (element.is('ul') && shows.length > 0) {
      const show = shows[shows.length - 1];

      element.find('li').each((j, li) => {
        const match = clean($(li).text()).match(sectionRegexp);

        if (match !== null) {
          show.sections.push({
            'date_time_start': at(day, Number(match[1]), Number(match[2])).toISOString(),
            'title': match[3]
          });
        }
      });
    }
  });

  return shows;
};

const getScrap = async dateObj => {
  dateObj.tz(timezone);
  dateObj.locale('fr');

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);

  return format(cheerio.load(response.data), dateObj);
};

export default {
  getName: 'rouge',
  supportTomorrow: true,
  getScrap
};
