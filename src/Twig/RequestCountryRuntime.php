<?php

declare(strict_types=1);

namespace App\Twig;

use Symfony\Component\HttpFoundation\Request;
use Twig\Extension\RuntimeExtensionInterface;

class RequestCountryRuntime implements RuntimeExtensionInterface
{
    public function getCountry(Request $request): ?String
    {
        // Cloudflare: ISO 3166-1 alpha-2 code, "XX" when unknown, "T1" for Tor
        return $request->headers->get('CF-IPCountry');
    }
}
