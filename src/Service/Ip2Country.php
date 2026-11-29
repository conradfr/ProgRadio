<?php

declare(strict_types=1);

namespace App\Service;

use Symfony\Component\HttpFoundation\Request;
use Psr\Cache\CacheItemPoolInterface;
use Symfony\Contracts\Cache\ItemInterface;

class Ip2Country
{
    protected const string CACHE_IP_PREFIX = 'cache_ip_data_';
    protected const int CACHE_IP_TTL = 604800; // one week in seconds

    protected const string API_URL = 'http://www.geoplugin.net/json.gp?ip=%s';

    protected const array DEFAULT_RESULT = [
        'country_code' => null,
        'region_code' => null,
        'timezone' => null,
    ];

    public function __construct(protected CacheItemPoolInterface $cache) { }

    public function getTimeZone(Request $request): ?string
    {
        $ipData = $this->getIpData($request);

        return $ipData['timezone'] ?? null;
    }

    protected function getIpData(Request $request): array
    {
        // behind Cloudflare: real visitor IP (IPv4 or IPv6), getClientIp() only sees the proxies in front of us
        $ip = $request->headers->get('CF-Connecting-IP') ?: $request->getClientIp();

        // no usable ip: the lookup api would answer with the location of our own server
        if (filter_var($ip, FILTER_VALIDATE_IP) === false) {
            return self::DEFAULT_RESULT;
        }

        // ":" (IPv6) is a reserved character in cache keys
        $cacheKey = self::CACHE_IP_PREFIX . str_replace(':', '-', $ip);

        return $this->cache->get($cacheKey, function (ItemInterface $item) use ($ip) {
            $item->expiresAfter(self::CACHE_IP_TTL);
            return $this->getData($ip);
        });
    }

    protected function getData(string $ip): array
    {
        $url = sprintf(self::API_URL, rawurlencode($ip));
        $result = null;

        try {
            $fp = fopen($url, 'r');

            if ($fp === false) {
                return self::DEFAULT_RESULT;
            }

            $content = '';
            while(!feof($fp)){
                $content .= fgets($fp);
            }

            fclose($fp);

            $result = json_decode($content, true);
        }
        catch (\Exception $e) {
            return self::DEFAULT_RESULT;
        }

        return [
            'country_code' => $result !== null && isset($result['geoplugin_countryCode']) ? $result['geoplugin_countryCode'] : null,
            'region_code' => $result !== null && isset($result['geoplugin_regionCode']) ? $result['geoplugin_regionCode'] : null,
            'timezone' => $result !== null && isset($result['geoplugin_timezone']) ? $result['geoplugin_timezone'] : null,
        ];
    }

}
