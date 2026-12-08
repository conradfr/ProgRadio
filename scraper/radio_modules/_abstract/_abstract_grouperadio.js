import axios from 'axios';
import * as cheerio from 'cheerio';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

// Stations of the same site backend (cfyxrimouski.com, chox97.com...): one page lists every show
// (#podcasts-liste .emission) with its schedule in .horaire:
//   "Lundi au Vendredi\n\n04h30 à 05h30", "Lundi au vendredi\nde 5h30 à 6h00", "Samedi & Dimanche\nde 12h00 à 17h00",
//   "Lundi, Samedi et Dimanche\n\n00h00 à 03h00", "21H00 À 00H00" (no days: every day), "" (not scheduled: ignored)
// and the hosts in the first description paragraph: "AVEC MICHEL TURCOTTE ET FRANÇOIS DUMAS", "Avec Louis-Philippe Guy".

const timezone = 'America/Montreal';

const dayNum = {
  'lundi': 1,
  'mardi': 2,
  'mercredi': 3,
  'jeudi': 4,
  'vendredi': 5,
  'samedi': 6,
  'dimanche': 7
};
const allDays = Object.values(dayNum);

// "Lundi", "Lundi, Samedi et Dimanche", "Samedi & Dimanche", "Lundi au Vendredi" => iso weekdays, empty if not understood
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

  const list = days.split(/\s*,\s*|\s*&\s*|\s+et\s+/).map(day => dayNum[day]);

  return list.includes(undefined) ? [] : list;
};

// "04h30 à 05h30", "de 5h30 à 6h00", "21H00 À 00H00"
const timeRegexp = /(?:\bde\s+)?([0-9]{1,2})\s*h\s*([0-9]{2})\s*à\s*([0-9]{1,2})\s*h\s*([0-9]{2})/i;

// days and hours on two lines or on the same one, no days = every day
// => [{days, start: [h, m], end: [h, m]}]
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

// word by word, only the all uppercase ones: "LIONEL LEPAGE et LAWRENCE CASSISTA" => "Lionel Lepage et Lawrence Cassista",
// "DAVID-ALEXANDRE" => "David-Alexandre", "Meeker Guerrier" is kept as it is
const capitalize = text => {
  return text.replace(/\p{L}+/gu, (word, offset) => {
    if (word !== word.toUpperCase()) {
      return word;
    }

    const lower = word.toLowerCase();

    if (offset > 0 && lowercaseWords.includes(lower)) {
      return lower;
    }

    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });
};

// first paragraph "AVEC DIANE BOUCHARD DU LUNDI AU VENDREDI" => host "Diane Bouchard", the other paragraphs are the description
const parseDescription = paragraphs => {
  const texts = (paragraphs || []).map(text => text.replace(/\s+/g, ' ').trim()).filter(text => text !== '');
  const match = texts.length > 0 ? texts[0].match(/^avec\s+(.+)$/i) : null;

  let host = null;

  if (match !== null) {
    host = match[1]
      .replace(/\s+(?:du|le|les|chaque)\s+(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b.*$/i, '')
      .trim();
    host = capitalize(host);
  }

  const description = (match !== null ? texts.slice(1) : texts).join(' ');

  return {
    host: host || null,
    description: description || null
  };
};

const format = (scrapedData, dateObj, url, name) => {
  const day = moment(dateObj).startOf('day');
  const at = ([hour, minute]) => moment(day).hour(hour).minute(minute).second(0).millisecond(0);
  const starts = new Set();
  const cleanedData = [];

  scrapedData.forEach(entry => {
    if (!entry.datetime_raw || entry.datetime_raw.trim() === '' || !entry.title) {
      return;
    }

    const title = entry.title.replace(/\s+/g, ' ').trim();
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

        // the page can have two shows at the same time: keep the first one
        if (starts.has(startDateTime.valueOf())) {
          logger.log('warn', `${name} - ${title}: another show already starts at ${startDateTime.format('HH:mm')}`);
          return;
        }

        starts.add(startDateTime.valueOf());

        cleanedData.push({
          'date_time_start': startDateTime.toISOString(),
          'date_time_end': endDateTime.toISOString(),
          'title': title,
          'host': host,
          'img': entry.img ? new URL(entry.img, url).href : null,
          'description': description
        });
      });
  });

  return cleanedData.sort((a, b) => a.date_time_start.localeCompare(b.date_time_start));
};

const fetch = async url => {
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

  return data?.shows || [];
};

const getScrap = async (dateObj, url, name) => {
  dateObj.locale('fr');
  dateObj.tz(timezone);

  const scrapedData = await fetch(url);

  return format(scrapedData, dateObj, url, name);
};

export default {
  supportTomorrow: true,
  getScrap
};
