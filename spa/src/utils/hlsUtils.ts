import {
  HLS_LIMIT_CONNECTION_TYPE,
  HLS_LIMIT_EFFECTIVE_TYPES,
  HLS_LIMIT_MAX_BITRATE
} from '@/config/config';

// loaded dynamically by the players, untyped
declare const Hls: any;

// not in the typescript dom types, only the chromium browsers have it
interface NetworkConnection {
  type?: string
  effectiveType?: string
  saveData?: boolean
}

/* Safari and the iOS browsers (all WebKit) play hls natively, with hls.js some streams are in mono there.
   canPlayType() alone is not enough: Chrome also answers 'maybe', and it must stay on hls.js */
const canPlayNatively = (): boolean => navigator.vendor.startsWith('Apple')
  && document.createElement('audio').canPlayType('application/vnd.apple.mpegurl') !== '';

/* index of the highest quality allowed on the current connection, -1 = no limit.
   hls.js sorts the levels by ascending bitrate */
const getMaxLevel = (levels: { bitrate: number }[]): number => {
  const { connection } = window.navigator as Navigator & { connection?: NetworkConnection };

  if (!connection) {
    return -1;
  }

  // "data saver" setting of the device
  if (connection.saveData) {
    return 0;
  }

  if (connection.type !== HLS_LIMIT_CONNECTION_TYPE
    || !connection.effectiveType
    || !HLS_LIMIT_EFFECTIVE_TYPES.includes(connection.effectiveType)) {
    return -1;
  }

  const allowed = levels.filter(level => level.bitrate <= HLS_LIMIT_MAX_BITRATE);
  return Math.max(allowed.length - 1, 0);
};

/* a live playlist is reloaded every few seconds, so a connection change (wifi to mobile) is also
   handled while playing. hls.destroy() removes the listeners */
const limitQuality = (hls: any): void => {
  const updateLimit = () => {
    // eslint-disable-next-line no-param-reassign
    hls.autoLevelCapping = getMaxLevel(hls.levels);
  };

  hls.on(Hls.Events.MANIFEST_PARSED, updateLimit);
  hls.on(Hls.Events.LEVEL_LOADED, updateLimit);
};

export default {
  canPlayNatively,
  limitQuality
};
