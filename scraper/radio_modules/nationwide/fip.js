import moment from 'moment-timezone';
import logger from '../../lib/logger.js';

const format = dateObj => {
  const startDateTime = moment(dateObj).startOf('day');
  const endDateTime = moment(startDateTime).add(1, 'days');

  const newEntry = {
    'title': 'En direct sur FIP',
    'description': "Bienvenue sur Fip, la radio musicale la plus éclectique au monde ! Fip, c'est aussi l'actualité musicale : nouveautés, sorties d'albums, interviews, sessions live exclusives. Toute la musique est sur Fip !",
    'date_time_start': startDateTime.toISOString(),
    'date_time_end': endDateTime.toISOString()
  };

  return Promise.resolve([newEntry]);
};

const getScrap = dateObj => {
  dateObj.tz('Europe/Paris');
  logger.log('info', `static FIP`);

  return format(dateObj);
};

export default {
  getName: 'fip',
  supportTomorrow: true,
  getScrap
};
