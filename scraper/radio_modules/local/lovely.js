import moment from 'moment-timezone';

// the site has no radio schedule (its "programme" page is a TV listing): one static entry for the whole day
const format = dateObj => {
    let startDateTime = moment(dateObj);
    startDateTime.hour(0);
    startDateTime.minute(0);
    startDateTime.second(0);

    let endDateTime = moment(dateObj);
    endDateTime.hour(0);
    endDateTime.minute(0);
    endDateTime.second(0);
    endDateTime.add(1, 'days');

    const newEntry = {
      'title': 'Hits & Golds',
      'description': "Points info trafic détaillés (toutes les ½ heures le matin et le soir), de l'information locale, des bons plans sorties, des jeux de proximité, de la musique Hit and Gold.",
      'img': 'https://images.lesindesradios.fr/fit-in/300x2000/filters:quality(100)/radios/lovely/images/logo.png',
      'date_time_start': startDateTime.toISOString(),
      'date_time_end': endDateTime.toISOString()
    };

  const cleanedData = [newEntry];
  return Promise.resolve(cleanedData);
};

const getScrap = dateObj => {
  return format(dateObj);
};

export default {
  getName: 'lovely',
  supportTomorrow: true,
  getScrap
};
