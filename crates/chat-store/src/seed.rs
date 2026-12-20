//! Seed data mirroring `packages/landing/src/data/workspace.ts` so the API and
//! the static frontend start from the same workspace.

use chat_core::ME_ID;
use rusqlite::{Connection, params};

use crate::Result;

/// `Date.UTC(2026, 11, 20, 12, 0, 0)` — fixed base keeps seed timestamps
/// deterministic (same value as the TypeScript seed).
const BASE_TS: i64 = 1_797_768_000_000;
const HOUR_MS: i64 = 3_600_000;
const DAY_MS: i64 = 86_400_000;

const USERS: &[(&str, &str, &str, &str)] = &[
    (ME_ID, "You", "you", "#4f46e5"),
    ("u-ana", "Ana Souza", "ana", "#0d9488"),
    ("u-ben", "Ben Okafor", "ben", "#b45309"),
    ("u-chi", "Chi Nguyen", "chi", "#be185d"),
    ("u-dev", "Dev Patel", "dev", "#0369a1"),
];

const CHANNELS: &[(&str, &str, &str, bool)] = &[
    (
        "c-general",
        "general",
        "Company-wide announcements and watercooler chat",
        false,
    ),
    (
        "c-random",
        "random",
        "Off-topic, pets, and hot takes",
        false,
    ),
    (
        "c-engineering",
        "engineering",
        "Builds, reviews, and incident chatter",
        false,
    ),
    (
        "c-design",
        "design",
        "Mockups, critiques, and design-system work",
        false,
    ),
    (
        "c-leads",
        "leads-private",
        "Private channel for team leads",
        true,
    ),
];

const DMS: &[(&str, &str)] = &[
    ("dm-ana", "u-ana"),
    ("dm-ben", "u-ben"),
    ("dm-dev", "u-dev"),
];

const MESSAGES: &[(&str, &str, &str, &str)] = &[
    (
        "m-1",
        "c-general",
        "u-ana",
        "Morning all — deploy freeze is lifted, ship whenever ready.",
    ),
    (
        "m-2",
        "c-general",
        "u-ben",
        "Thanks! I will tag the release once CI is green.",
    ),
    (
        "m-3",
        "c-general",
        "u-chi",
        "Reminder: design crit for the new onboarding flow is at 3pm.",
    ),
    (
        "m-4",
        "c-general",
        "u-dev",
        "Can we get a decision on the dark-mode palette this week?",
    ),
    (
        "m-5",
        "c-general",
        "u-ana",
        "Yes — I will write up the tokens tonight.",
    ),
    (
        "m-6",
        "c-random",
        "u-ben",
        "My cat walked across the keyboard and submitted a PR. It was just \"asdf\" but still.",
    ),
    ("m-7", "c-random", "u-chi", "Did it pass review?"),
    ("m-8", "c-random", "u-ben", "Approve with comments."),
    (
        "m-9",
        "c-engineering",
        "u-dev",
        "The flaky test in notifications is fixed — it was a race on the timer mock.",
    ),
    (
        "m-10",
        "c-engineering",
        "u-ana",
        "Nice. Let us bump the coverage gate back to 80% then.",
    ),
    (
        "m-11",
        "c-engineering",
        "u-dev",
        "Already done in the same PR.",
    ),
    (
        "m-12",
        "c-design",
        "u-chi",
        "New icon set explorations are in the shared folder — feedback welcome.",
    ),
    (
        "m-13",
        "c-design",
        ME_ID,
        "The rounded variant reads much better at 16px.",
    ),
    (
        "m-14",
        "c-leads",
        "u-ana",
        "Heads up: hiring loop for the platform role moves to next week.",
    ),
    (
        "m-15",
        "dm-ana",
        "u-ana",
        "Did you see the roadmap doc? Left comments on the Q1 section.",
    ),
    (
        "m-16",
        "dm-ana",
        ME_ID,
        "Just finished — the infra bets look solid.",
    ),
    (
        "m-17",
        "dm-ben",
        "u-ben",
        "Release checklist is ready for review whenever you are free.",
    ),
    (
        "m-18",
        "dm-dev",
        "u-dev",
        "Pair on the websocket reconnect logic after standup?",
    ),
];

/// Message age offsets matching the TypeScript `at()` calls, in ms before
/// `BASE_TS`.
const OFFSET_MS: &[(&str, i64)] = &[
    ("m-1", 2 * DAY_MS + 4 * HOUR_MS),
    ("m-2", 2 * DAY_MS + 19_000_000), // 3.8h rounded to ms
    ("m-3", DAY_MS + 5 * HOUR_MS),
    ("m-4", DAY_MS + 16_200_000), // 4.5h
    ("m-5", DAY_MS + 4 * HOUR_MS),
    ("m-6", DAY_MS + 2 * HOUR_MS),
    ("m-7", DAY_MS + 6_840_000), // 1.9h
    ("m-8", DAY_MS + 6_480_000), // 1.8h
    ("m-9", 20 * HOUR_MS),
    ("m-10", 19 * HOUR_MS),
    ("m-11", 66_600_000), // 18.5h
    ("m-12", 6 * HOUR_MS),
    ("m-13", 5 * HOUR_MS),
    ("m-14", 8 * HOUR_MS),
    ("m-15", 3 * HOUR_MS),
    ("m-16", 9_000_000), // 2.5h
    ("m-17", 7 * HOUR_MS),
    ("m-18", HOUR_MS),
];

pub fn seed(conn: &Connection) -> Result<()> {
    for (id, name, handle, color) in USERS {
        conn.execute(
            "INSERT INTO users (id, name, handle, color) VALUES (?1, ?2, ?3, ?4)",
            params![id, name, handle, color],
        )?;
    }
    for (id, name, topic, is_private) in CHANNELS {
        conn.execute(
            "INSERT INTO channels (id, name, topic, is_private) VALUES (?1, ?2, ?3, ?4)",
            params![id, name, topic, *is_private as i64],
        )?;
    }
    for (id, user_id) in DMS {
        conn.execute(
            "INSERT INTO dms (id, user_id) VALUES (?1, ?2)",
            params![id, user_id],
        )?;
    }
    for (id, conversation_id, author_id, text) in MESSAGES {
        let offset = OFFSET_MS
            .iter()
            .find(|(mid, _)| mid == id)
            .map(|(_, ms)| *ms)
            .unwrap_or(0);
        conn.execute(
            "INSERT INTO messages (id, conversation_id, author_id, text, ts)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![id, conversation_id, author_id, text, BASE_TS - offset],
        )?;
    }
    Ok(())
}
