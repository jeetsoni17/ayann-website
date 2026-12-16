-- AYANN launch waitlist. Netlify applies this automatically before each production publish.
-- Never edit this file after it has been deployed; add a new migration instead.
CREATE TABLE ayann_waitlist (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CHECK (char_length(email) BETWEEN 3 AND 254 AND email = lower(email)),
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  consent BOOLEAN NOT NULL CHECK (consent)
);
