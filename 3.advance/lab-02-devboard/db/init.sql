-- TaskFlow schema

CREATE TABLE IF NOT EXISTS tasks (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(255)  NOT NULL,
  description TEXT          NOT NULL DEFAULT '',
  status      VARCHAR(20)   NOT NULL DEFAULT 'todo'
                CHECK (status IN ('todo', 'in-progress', 'done')),
  priority    VARCHAR(10)   NOT NULL DEFAULT 'medium'
                CHECK (priority IN ('low', 'medium', 'high')),
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_tasks_status   ON tasks (status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks (priority);
CREATE INDEX IF NOT EXISTS idx_tasks_created  ON tasks (created_at DESC);

-- Seed data
INSERT INTO tasks (title, description, status, priority) VALUES
  ('Set up CI/CD pipeline',       'Configure automated build and deployment with GitHub Actions',    'todo',        'high'),
  ('Implement rate limiting',     'Add rate limiting via Kong to protect the API from abuse',        'in-progress', 'high'),
  ('Write integration tests',     'Cover all CRUD endpoints with integration tests using Supertest', 'todo',        'medium'),
  ('Containerize monolith',       'Split legacy app into microservices, each in its own container',  'done',        'high'),
  ('Optimize Redis cache TTL',    'Benchmark different TTL values and choose the best for our data', 'in-progress', 'medium'),
  ('Document API endpoints',      'Write OpenAPI spec for all backend routes',                        'todo',        'low'),
  ('Add database migrations',     'Implement Flyway or Liquibase for schema version control',        'todo',        'medium'),
  ('Security audit containers',   'Run Trivy scan on all images, fix HIGH and CRITICAL CVEs',        'done',        'high'),
  ('Load test with k6',           'Run 1000 VU load test and identify bottlenecks',                  'in-progress', 'medium'),
  ('Deploy to staging',           'Push latest images to the staging environment',                   'done',        'low');
