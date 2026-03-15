-- ============================================================================
-- Telemetry Analytics Queries
-- Example SQL queries for the telemetry_events table
-- ============================================================================

-- 1. Ghost edge acceptance rate
--    Counts accepted vs rejected from ghost_edge_resolved events
SELECT
  metadata->>'action_taken' AS action_taken,
  COUNT(*) AS count,
  ROUND(COUNT(*)::numeric / SUM(COUNT(*)) OVER () * 100, 1) AS percentage
FROM telemetry_events
WHERE event_type = 'ghost_edge_resolved'
GROUP BY metadata->>'action_taken';

-- 2. Average provocation response time (seconds)
SELECT
  ROUND(AVG((metadata->>'time_to_answer_seconds')::numeric), 2) AS avg_response_seconds,
  ROUND(MIN((metadata->>'time_to_answer_seconds')::numeric), 2) AS min_response_seconds,
  ROUND(MAX((metadata->>'time_to_answer_seconds')::numeric), 2) AS max_response_seconds
FROM telemetry_events
WHERE event_type = 'provocation_answered'
  AND metadata->>'time_to_answer_seconds' IS NOT NULL;

-- 3. Events per persona
SELECT
  persona_used,
  COUNT(*) AS event_count
FROM telemetry_events
WHERE persona_used IS NOT NULL
GROUP BY persona_used
ORDER BY event_count DESC;

-- 4. Events per session (with counts by event type)
SELECT
  session_id,
  COUNT(*) AS total_events,
  COUNT(*) FILTER (WHERE event_type = 'ghost_edge_generated') AS ghost_generated,
  COUNT(*) FILTER (WHERE event_type = 'ghost_edge_resolved') AS ghost_resolved,
  COUNT(*) FILTER (WHERE event_type = 'provocation_answered') AS provocations,
  COUNT(*) FILTER (WHERE event_type = 'session_duration') AS duration_events
FROM telemetry_events
GROUP BY session_id
ORDER BY total_events DESC;

-- 5. Ghost edge generation distance distribution
SELECT
  (metadata->>'distance_between_nodes')::int AS distance,
  COUNT(*) AS count
FROM telemetry_events
WHERE event_type = 'ghost_edge_generated'
  AND metadata->>'distance_between_nodes' IS NOT NULL
GROUP BY (metadata->>'distance_between_nodes')::int
ORDER BY distance;

-- 6. Daily event volume
SELECT
  DATE(created_at) AS day,
  event_type,
  COUNT(*) AS count
FROM telemetry_events
GROUP BY DATE(created_at), event_type
ORDER BY day DESC, count DESC;
