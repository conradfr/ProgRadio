import axios from 'axios';
import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const baseUrl = 'https://www.berryfm.fr';

// iso weekdays (moment isoWeekday())
const days = {
  'lundi': 1,
  'mardi': 2,
  'mercredi': 3,
  'jeudi': 4,
  'vendredi': 5,
  'samedi': 6,
  'dimanche': 7
};

const day = '(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)';
const hours = 'de\\s+([0-9]{1,2})[:h]([0-9]{2})\\s+à\\s+([0-9]{1,2})[:h]([0-9]{2})';

// "Du Lundi au Vendredi, de 07:00 à 09:00"
const rangeRegexp = new RegExp(`^du\\s+${day}\\s+au\\s+${day},?\\s+${hours}`, 'i');
// "Samedi, de 20:00 à 22:00" / "Lundi, Mardi et Dimanche, de 20:00 à 01:00"
const listRegexp = new RegExp(`^(${day}(?:\\s*(?:,|\\bet\\b)\\s*${day})*),?\\s+${hours}`, 'i');

// returns {days: [iso weekdays], hours: [start hour, start minute, end hour, end minute]} or null
const parseTimeLabel = timeLabel => {
  const label = (timeLabel || '').trim();

  let match = label.match(rangeRegexp);
  if (match !== null) {
    const first = days[match[1].toLowerCase()];
    const last = days[match[2].toLowerCase()];
    const showDays = [];

    // a range can go over the end of the week (du samedi au lundi)
    for (let i = 0; i < 7; i++) {
      const d = ((first - 1 + i) % 7) + 1;
      showDays.push(d);
      if (d === last) {
        break;
      }
    }

    return {days: showDays, hours: match.slice(3, 7).map(h => parseInt(h, 10))};
  }

  match = label.match(listRegexp);
  if (match !== null) {
    const showDays = match[1]
      .toLowerCase()
      .split(/\s*(?:,|\bet\b)\s*/)
      .map(d => days[d.trim()])
      .filter(d => d !== undefined);

    return {days: showDays, hours: match.slice(match.length - 4).map(h => parseInt(h, 10))};
  }

  return null;
};

// "...\n\nAnimateur(s) de l’émission\n\nDavid Leroy\n\nPrésident ..." : the description stops there,
// the host is the next non-empty line
const parseDescription = rawDescription => {
  const [description, hostPart] = (rawDescription || '').split(/Animateur\(s\) de l['’]émission/i);
  const host = hostPart === undefined
    ? null
    : hostPart.split('\n').map(line => line.trim()).find(line => line !== '') || null;

  return {
    description: description.trim().replace(/\s+/g, ' ') || null,
    host
  };
};

const format = (shows, dateObj) => {
  const weekday = dateObj.isoWeekday();

  // we use reduce instead of map to act as a map+filter in one pass
  return shows.reduce(function (prev, curr) {
    const schedule = parseTimeLabel(curr.time_label);

    if (schedule === null) {
      logger.log('warn', `berryfm - unknown time format: ${curr.time_label}`);
      return prev;
    }

    if (!schedule.days.includes(weekday)) {
      return prev;
    }

    const [startHour, startMinute, endHour, endMinute] = schedule.hours;
    const startDateTime = moment(dateObj).startOf('day').hour(startHour).minute(startMinute);
    const endDateTime = moment(dateObj).startOf('day').hour(endHour).minute(endMinute);

    // end at midnight etc
    if (endDateTime.isSameOrBefore(startDateTime)) {
      endDateTime.add(1, 'days');
    }

    const {description, host} = parseDescription(curr.description);

    prev.push({
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString(),
      'title': curr.title.trim(),
      'description': description,
      'host': host,
      // relative url (/media/uploads/...)
      'img': curr.image_url ? new URL(curr.image_url, baseUrl).href : null
    });

    return prev;
  }, []).sort((a, b) => a.date_time_start.localeCompare(b.date_time_start));
};

// the shows of the page (#showsGrid) are rendered in the browser from this json
const fetch = async () => {
  const url = `${baseUrl}/api/site`;

  logger.log('info', `fetching ${url}`);

  const response = await axios.get(url);

  return (response.data?.shows || [])
    .filter(show => Number(show.published) !== 0 && show.title && show.time_label);
};

const getScrap = async dateObj => {
  dateObj.tz('Europe/Paris');
  const shows = await fetch();
  return format(shows, dateObj);
};

export default {
  getName: 'berryfm',
  supportTomorrow: true,
  getScrap
};
