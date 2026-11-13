<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\ListeningSession;
use App\Entity\Radio;
use App\Entity\Stream;
use App\Entity\User;
use App\Service\DateUtils;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\ORM\Query\Parameter;
use Doctrine\ORM\QueryBuilder;
use Doctrine\Persistence\ManagerRegistry;
use Doctrine\ORM\Query\ResultSetMapping;
use SortDirection;

class ListeningSessionRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Radio::class);
    }

    public function getRadiosData($startDate, $endDate=null, ?string $countryCode=null, bool $subRadiosOnly=false): array
    {
        $qb = $this->getEntityManager()->createQueryBuilder();

        $qb->select('s.id, s.radioStreamCodeName, s.name, r.codeName as codeNameRadio, c.id as c_id, c.codeName as c_codeName,'
                . 'COALESCE(SUM(EXTRACT(ls.dateTimeEnd, ls.dateTimeStart)), 0) as total_seconds, COUNT(ls.id) as total_sessions')
            ->from(Radio::class, 'r')
            ->innerJoin('r.collection', 'c')
            ->leftJoin('r.streams', 's')
            ->leftJoin('s.listeningSessions', 'ls')
            ->groupBy('s.id, r.codeName, c.id')
            ->addOrderBy('total_seconds', SortDirection::Descending);

        $this->addDates($qb, $startDate, $endDate);
        $this->addCountryCode($qb, 'r', $countryCode);

        // sub radios streams summed per radio, same keys as above so the template doesn't change
        if ($subRadiosOnly) {
            $qb->select('r.id, r.codeName as radioStreamCodeName, r.name, r.codeName as codeNameRadio, c.id as c_id, c.codeName as c_codeName,'
                    . 'COALESCE(SUM(EXTRACT(ls.dateTimeEnd, ls.dateTimeStart)), 0) as total_seconds, COUNT(ls.id) as total_sessions')
                ->groupBy('r.id, c.id')
                ->andWhere('s.isSubRadio = true');
        }

        $query = $qb->getQuery();
        $query->disableResultCache();

        return $query->getResult();
    }

    public function getPerDeviceData($startDate, $endDate=null, $type='radio'): array
    {
        $qb = $this->getEntityManager()->createQueryBuilder();

        $qb->select('ls.source,'
            . 'COALESCE(SUM(EXTRACT(ls.dateTimeEnd, ls.dateTimeStart)), 0) as total_seconds, COUNT(ls.id) as total_sessions')
            ->from(ListeningSession::class, 'ls')
            ->join('ls.stream', 's')
            ->leftJoin('s.radio', 'r')
            ->groupBy('ls.source')
            ->addOrderBy('total_seconds', SortDirection::Descending);

        $this->addDates($qb, $startDate, $endDate);

        $qb->andWhere('ls.source IS NOT NULL');

        if ($type === 'radio') {
            $qb->andWhere('r.id IS NOT NULL');
        } else {
            $qb->andWhere('r.id IS NULL');
        }

        $query = $qb->getQuery();
        $query->disableResultCache();

        $result = $query->getResult();

        return array_column($result, null, 'source');
    }

    public function getStreamsData($startDate, $endDate=null, ?string $countryCode=null): array
    {
        $qb = $this->getEntityManager()->createQueryBuilder();

        $qb->select('s.id, s.name, s.img, s.countryCode as country_code, r.codeName as radio_code_name, s.enabled, s.popup, CASE WHEN(rd.id is not null) THEN 1 ELSE 0 END as redirect_to,'
            . 'CASE WHEN s.streamUrl LIKE \'http://%\' THEN true ELSE false END AS is_http,'
            . 'COALESCE(SUM(EXTRACT(ls.dateTimeEnd, ls.dateTimeStart)), 0) as total_seconds, COUNT(ls.id) as total_sessions')
            ->from(Stream::class, 's')
            ->leftJoin('s.redirectToStream', 'rd')
            ->leftJoin('s.radio', 'r')
            ->leftJoin('s.listeningSessions', 'ls')
            ->groupBy('s.id, r.codeName, rd.id')
            ->addOrderBy('total_seconds', SortDirection::Descending);

        $this->addDates($qb, $startDate, $endDate);
        $this->addCountryCode($qb, 's', $countryCode);

        $qb->andWhere('r.id IS NULL');

        $query = $qb->getQuery();
        $query->disableResultCache();

        return $query->getResult();
    }

    // Paris days from startDate to endDate (inclusive), converted to UTC bounds on the raw column
    // so the (stream_id, date_time_start) and BRIN (date_time_start) indexes can be used
    protected function addDates(QueryBuilder $qb, \DateTime $startDate, ?\DateTime $endDate = null): void
    {
        $paris = new \DateTimeZone('Europe/Paris');
        $utc = new \DateTimeZone('UTC');

        $start = new \DateTime($startDate->format('Y-m-d'), $paris);
        $end = new \DateTime(($endDate ?? $startDate)->format('Y-m-d'), $paris);
        $end->modify('+1 day');

        $qb->where('ls.dateTimeStart >= :startDate AND ls.dateTimeStart < :endDate');

        $qb->setParameters(new ArrayCollection([
            new Parameter('startDate', $start->setTimezone($utc)->format('Y-m-d H:i:s')),
            new Parameter('endDate', $end->setTimezone($utc)->format('Y-m-d H:i:s'))
        ]));
    }

    protected function addCountryCode(QueryBuilder $qb, string $entityShorts, ?string $countyCode=null): void
    {
        if ($countyCode === null) {
            return;
        }

        $qb->andWhere($entityShorts . '.countryCode = :countryCode')
           ->setParameter('countryCode', strtoupper($countyCode));
    }

    public function getCurrent()
    {
        $baseResults = [
            'seo' => [
                'total_radios' => 0,
                'total_streams' => 0,
                'list_radios' => [],
                'list_streams' => []
            ],
            'web' => [
                'total_radios' => 0,
                'total_streams' => 0,
                'list_radios' => [],
                'list_streams' => []
            ],
            'android' => [
                'total_radios' => 0,
                'total_streams' => 0,
                'list_radios' => [],
                'list_streams' => []
            ]
        ];

        $sql = "
            select ls.source,
                    COALESCE(SUM(ls.total_radios), 0) as total_radios,
                    COALESCE(SUM(ls.total_streams), 0) as total_streams,
                    COALESCE(json_agg(json_build_object('radio', ls.radio_stream_code_name, 'total', ls.total_radios))
                        FILTER (WHERE ls.radio_stream_code_name IS NOT NULL), '[]') as list_radios,
                    COALESCE(json_agg(json_build_object('stream', ls.stream_id, 'total', ls.total_streams))
                        FILTER (WHERE ls.radio_stream_code_name IS NULL AND ls.stream_id IS NOT NULL), '[]') as list_streams
            FROM (
                    select ls.source, s.radio_stream_code_name, count(r.id) as total_radios, s.id as stream_id,
                        count(s.id) FILTER (WHERE s.radio_stream_code_name IS NULL) as total_streams
                    from listening_session ls
                    left join stream s on ls.stream_id = s.id
                    left join radio r on s.radio_id = r.id
                     WHERE ls.date_time_end > (now() at time zone 'utc' - interval '32 second')
                       AND ls.date_time_end < (now() at time zone 'utc' + interval '32 second')
                     GROUP BY ls.source, s.radio_stream_code_name, s.id
            ) ls
            GROUP BY ls.source
        ";

        $rsm = new ResultSetMapping();
        $rsm->addScalarResult('total_radios', 'total_radios', 'integer')
            ->addScalarResult('total_streams', 'total_streams', 'integer')
            ->addScalarResult('list_radios', 'list_radios', 'string')
            ->addScalarResult('list_streams', 'list_streams', 'string')
            ->addScalarResult('source', 'source', 'string');

        $query = $this->getEntityManager()->createNativeQuery($sql, $rsm);
        $query->disableResultCache();

        $result = $query->getResult();
        $resultIndexed = array_merge($baseResults, array_column($result, null, 'source'));

        foreach ($resultIndexed as &$row) {
            $jsonRadios = is_array($row['list_radios']) ? $row['list_radios'] : json_decode((string) $row['list_radios'], null, 512, JSON_THROW_ON_ERROR);
            $jsonStreams = is_array($row['list_streams']) ? $row['list_streams'] : json_decode((string) $row['list_streams'], null, 512, JSON_THROW_ON_ERROR);
            $row['list_radios'] =  array_column($jsonRadios, 'total', 'radio');
            $row['list_streams'] = array_column($jsonStreams, 'total', 'stream');
        }

        return $resultIndexed;
    }

    public function getStatsOfStream(Stream $stream)
    {
        $thisMonth = DateUtils::getDatesFromRelativeFormat('thismonth');
        $lastMonth = DateUtils::getDatesFromRelativeFormat('lastmonth');

        return [
            'this_month' => $this->getStreamListeningSession($thisMonth[0], $thisMonth[1], $stream),
            'last_month' => $this->getStreamListeningSession($lastMonth[0], $lastMonth[1], $stream),
        ];
    }

    protected function getStreamListeningSession($startDate, $endDate, Stream $stream): ?array
    {
        $qb = $this->getEntityManager()->createQueryBuilder();

        $qb->select('s.id, COALESCE(SUM(EXTRACT(ls.dateTimeEnd, ls.dateTimeStart)), 0) as total_seconds, COUNT(ls.id) as total_sessions')
            ->from(Stream::class, 's')
            ->leftJoin('s.listeningSessions', 'ls')
            ->groupBy('s.id');

        $this->addDates($qb, $startDate, $endDate);
        $qb->andWhere('s.id = :streamId')
           ->setParameter('streamId', $stream->getId()->toRfc4122());

        $query = $qb->getQuery();
        $query->disableResultCache();

        return $query->getOneOrNullResult();
    }
}
