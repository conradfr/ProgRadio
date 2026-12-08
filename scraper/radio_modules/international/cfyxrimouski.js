import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const dayFr = {
  1: 'lundi',
  2: 'mardi',
  3: 'mercredi',
  4: 'jeudi',
  5: 'vendredi',
  6: 'samedi',
  7: 'dimanche'
};

let scrapedData = [];
let scraperConfig = {};

// day name => iso weekday
const dayNum = Object.fromEntries(Object.entries(dayFr).map(([num, day]) => [day, Number(num)]));
const allDays = Object.values(dayNum);

// "Lundi", "Lundi, Samedi et Dimanche", "Lundi au Vendredi" => iso weekdays, empty if not understood
const parseDays = raw => {
  const days = raw.trim().toLowerCase();
  const range = days.match(/^(\S+)\s+au\s+(\S+)$/);

  if (range !== null) {
    const [from, to] = [dayNum[range[1]], dayNum[range[2]]];

    if (from === undefined || to === undefined) {
      return [];
    }

    return allDays.filter(num => from <= to ? num >= from && num <= to : num >= from || num <= to);
  }

  const list = days.split(/\s*,\s*|\s+et\s+/).map(day => dayNum[day]);

  return list.includes(undefined) ? [] : list;
};

// "04h30 à 05h30", "de 5h30 à 6h00", "21H00 À 00H00"
const timeRegexp = /(?:\bde\s+)?([0-9]{1,2})\s*h\s*([0-9]{2})\s*à\s*([0-9]{1,2})\s*h\s*([0-9]{2})/i;

// "Lundi au Vendredi\n\n04h30 à 05h30" or "Lundi au vendredi\nde 5h30 à 6h00", days and hours can also be
// on the same line, no days = every day => [{days, start: [h, m], end: [h, m]}]
const parseSchedule = raw => {
  const slots = [];
  let days = null;

  raw.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(line => line !== '').forEach(line => {
    const match = line.match(timeRegexp);
    const daysPart = (match !== null ? line.slice(0, match.index) : line).trim();

    if (daysPart !== '') {
      days = parseDays(daysPart);
    }

    if (match !== null) {
      slots.push({
        days: days === null ? allDays : days,
        start: [Number(match[1]), Number(match[2])],
        end: [Number(match[3]), Number(match[4])]
      });
    }
  });

  return slots;
};

// words that stay lowercase: "PATRICK LAGACÉ ET SES COLLABORATEURS" => "Patrick Lagacé et ses collaborateurs"
const lowercaseWords = ['et', 'ses', 'son', 'sa', 'leur', 'leurs', 'collaborateurs', 'collaboratrices', 'équipe', 'de', 'du', 'des'];

// "PATRICK LAGACÉ" => "Patrick Lagacé", "DAVID-ALEXANDRE" => "David-Alexandre",
// names not all uppercase are kept as they are
const capitalize = text => {
  if (text !== text.toUpperCase()) {
    return text;
  }

  return text.toLowerCase().replace(/[\p{L}]+/gu, (word, offset) => {
    if (offset > 0 && lowercaseWords.includes(word)) {
      return word;
    }

    return word.charAt(0).toUpperCase() + word.slice(1);
  });
};

// first paragraph "AVEC MICHEL TURCOTTE, DAVID-ALEXANDRE MARIER ET FRANÇOIS DUMAS" or "Avec Louis-Philippe Guy"
// => {host, description (the other paragraphs)}
const parseDescription = paragraphs => {
  const texts = (paragraphs || []).map(text => text.replace(/\s+/g, ' ').trim()).filter(text => text !== '');
  const match = texts.length > 0 ? texts[0].match(/^avec\s+(.+)$/i) : null;
  const host = match !== null ? capitalize(match[1].trim()) : null;
  const description = (match !== null ? texts.slice(1) : texts).join(' ');

  return {
    host: host || null,
    description: description || null
  };
};

const format = async dateObj => {
  const day = moment(dateObj).startOf('day');
  const at = ([hour, minute]) => moment(day).hour(hour).minute(minute).second(0).millisecond(0);
  const starts = new Set();

  const cleanedData = scrapedData.reduce(function (prev, entry) {
    if (!entry.datetime_raw || entry.datetime_raw.trim() === '' || !entry.title) {
      return prev;
    }

    const { host, description } = parseDescription(entry.description);

    parseSchedule(entry.datetime_raw)
      .filter(slot => slot.days.includes(dateObj.isoWeekday()))
      .forEach(slot => {
        const startDateTime = at(slot.start);
        const endDateTime = at(slot.end);

        // end at midnight etc
        if (endDateTime.isSameOrBefore(startDateTime)) {
          endDateTime.add(1, 'days');
        }

        // the page can have two shows at the same time (Samedi 12h00 Top succès and Génération): keep the first
        if (starts.has(startDateTime.valueOf())) {
          logger.log('warn', `cfyxrimouski - ${entry.title.trim()}: another show already starts at ${startDateTime.format('HH:mm')}`);
          return;
        }

        starts.add(startDateTime.valueOf());

        prev.push({
          'date_time_start': startDateTime.toISOString(),
          'date_time_end': endDateTime.toISOString(),
          'title': entry.title.trim(),
          'host': host,
          'img': entry.img ? new URL(entry.img, 'https://www.cfyxrimouski.com').href : null,
          'description': description
        });
      });

    return prev;
  }, []);

  return Promise.resolve(cleanedData.sort((a, b) => a.date_time_start.localeCompare(b.date_time_start)));
};

const fetch = async dateObj => {
  const url = `https://www.cfyxrimouski.com/programmation`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);
  const $ = cheerio.load(response.data);
  const data = $.extract({
    shows: [
      {
        selector: '#podcasts-liste .emission',
        value: {
          datetime_raw: '.horaire',
          title: '.titre-ecoute div strong',
          img: {
            selector: '.img-emission img',
            value: 'src'
          },
          // one per paragraph, the first one can be the hosts
          description: ['.description p'],
        }
      }
    ]
  });

  if (data && data.shows) {
    scrapedData = data.shows;
  }

  return Promise.resolve(true);
};

const fetchAll = dateObj => {
  dateObj.locale('fr');
  dateObj.tz('America/Montreal');
  return fetch(dateObj);
};

const getScrap = (dateObj, _sub_radio, config) => {
  scraperConfig = config || {};

  return fetchAll(dateObj)
    .then(() => {
      return format(dateObj);
    });
};
export default {
  getName: 'cfyxrimouski',
  supportTomorrow: true,
  getScrap
};
