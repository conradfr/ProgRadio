import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const format = dateObj => {
  const startDateTime = moment(dateObj).startOf('day');
  const endDateTime = moment(startDateTime).add(1, 'days');

  const newEntry = {
    'title': 'Chérie la vie en musique',
    'description': "Branchez-vous dès maintenant sur Chérie Belgique pour chérir la vie en musique",
    'date_time_start': startDateTime.toISOString(),
    'date_time_end': endDateTime.toISOString()
  };

  return Promise.resolve([newEntry]);
};

const getScrap = dateObj => {
  dateObj.tz('Europe/Brussels');
  logger.log('info', `static Chérie Belgique`);

  return format(dateObj);
};

export default {
  getName: 'cherie_be',
  supportTomorrow: true,
  getScrap
};
