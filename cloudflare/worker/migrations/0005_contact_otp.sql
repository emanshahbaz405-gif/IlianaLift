-- Short-lived contact-form OTP challenges and hashed rate-limit keys.
CREATE TABLE IF NOT EXISTS otp_challenges (
  phone_hash TEXT PRIMARY KEY NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 3),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_send_limits (
  limit_key TEXT PRIMARY KEY NOT NULL,
  window_started_at INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  last_sent_at INTEGER
);
