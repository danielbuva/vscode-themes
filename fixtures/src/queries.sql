-- favorite colors per theme
CREATE TABLE IF NOT EXISTS swatches (
    id          SERIAL PRIMARY KEY,
    theme       VARCHAR(32) NOT NULL,
    name        TEXT UNIQUE,
    hex         CHAR(7) CHECK (hex LIKE '#%'),
    weight      NUMERIC(4, 2) DEFAULT 1.0,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO swatches (theme, name, hex, weight)
VALUES ('nya', 'bubblegum', '#ff478d', 1.5),
       ('danica', 'grape', '#7600f5', NULL);

SELECT s.theme,
       COUNT(*) AS total,
       ROUND(AVG(s.weight), 2) AS avg_weight
FROM swatches AS s
LEFT JOIN themes t ON t.id = s.theme
WHERE s.hex IS NOT NULL
  AND s.created_at > NOW() - INTERVAL '30 days'
GROUP BY s.theme
HAVING COUNT(*) > 1
ORDER BY total DESC
LIMIT 10;
