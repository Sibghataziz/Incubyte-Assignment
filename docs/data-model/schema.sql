-- Salary management: draft schema (PostgreSQL 16)
-- Design notes: docs/data-model/README.md
-- This is the agreed target; the real migrations will be generated from it in the build phase.

CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- fast "contains" search on name and email

-- ---------------------------------------------------------------------------
-- Reference data (fixed lists, loaded by the seed script)
-- ---------------------------------------------------------------------------

CREATE TABLE currencies (
    code        CHAR(3)   PRIMARY KEY CHECK (code ~ '^[A-Z]{3}$'),           -- ISO-4217, e.g. INR
    minor_unit  SMALLINT  NOT NULL CHECK (minor_unit BETWEEN 0 AND 3)        -- decimal places, e.g. 2
);

CREATE TABLE exchange_rates (
    currency_code  CHAR(3)        PRIMARY KEY REFERENCES currencies (code),
    usd_rate       NUMERIC(18, 8) NOT NULL CHECK (usd_rate > 0),            -- 1 unit of currency = usd_rate USD
    as_of_date     DATE           NOT NULL                                  -- shown as "rates as of"
);

CREATE TABLE countries (
    code           CHAR(2)  PRIMARY KEY CHECK (code ~ '^[A-Z]{2}$'),        -- ISO-3166, e.g. IN
    name           TEXT     NOT NULL UNIQUE,
    currency_code  CHAR(3)  NOT NULL REFERENCES currencies (code),
    UNIQUE (code, currency_code)                                            -- target of the employees composite FK
);

CREATE TABLE departments (
    id    SMALLINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name  TEXT      NOT NULL UNIQUE
);

CREATE TABLE job_titles (
    id             SMALLINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    department_id  SMALLINT  NOT NULL REFERENCES departments (id),
    name           TEXT      NOT NULL UNIQUE                                -- a title belongs to exactly one department
);

CREATE INDEX department_id_asc ON job_titles (department_id ASC);

-- ---------------------------------------------------------------------------
-- Employees
-- ---------------------------------------------------------------------------

CREATE TABLE employees (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name       TEXT         NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 100),
    email           TEXT         NOT NULL CHECK (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    job_title_id    SMALLINT     NOT NULL REFERENCES job_titles (id),
    country_code    CHAR(2)      NOT NULL,
    currency_code   CHAR(3)      NOT NULL,
    salary_minor    BIGINT       NOT NULL CHECK (salary_minor > 0),         -- annual base salary, minor units (paise, cents)
    hired_on        DATE         NOT NULL CHECK (hired_on >= DATE '1970-01-01'),
    status          TEXT         NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    deactivated_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),

    -- the currency must be the employee's country currency
    FOREIGN KEY (country_code, currency_code) REFERENCES countries (code, currency_code),

    -- deactivated_at is set exactly when the employee is inactive
    CHECK ((status = 'inactive') = (deactivated_at IS NOT NULL))
);

-- Index names: <column>_<direction> for each column in order; _unique for unique indexes, _trgm for search indexes.

-- Uniqueness: one employee per email, ignoring case
CREATE UNIQUE INDEX lower_email_asc_unique ON employees (lower(email) ASC);

-- Employees list: default filter is status = 'active', usually combined with country
CREATE INDEX status_asc_country_code_asc ON employees (status ASC, country_code ASC);

-- Filters by job title, and by department through job_titles
CREATE INDEX job_title_id_asc ON employees (job_title_id ASC);

-- Salary sort within one country, and country insights (min / max / median)
CREATE INDEX country_code_asc_salary_minor_asc ON employees (country_code ASC, salary_minor ASC);

-- Sort by name
CREATE INDEX full_name_asc ON employees (full_name ASC);

-- Search: name or email "contains" (ILIKE '%term%')
CREATE INDEX full_name_trgm ON employees USING gin (full_name gin_trgm_ops);
CREATE INDEX email_trgm     ON employees USING gin (email gin_trgm_ops);

-- updated_at is set by the API's repository layer on every update (one updateEmployee function);
-- created_at and updated_at default to now() on insert.
