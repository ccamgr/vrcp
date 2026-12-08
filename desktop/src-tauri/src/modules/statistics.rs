use std::collections::HashMap;

use serde::Serialize;
use specta::Type;

use crate::contracts::sessions::SessionPayload;

#[derive(Clone, Debug, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct WorldRecord {
    pub world_id: String,
    pub name: String,
    pub visits: i32,
    pub duration_ms: i64,
    pub last_visit: i64,
}

#[derive(Clone, Debug, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct UserRecord {
    pub user_id: String,
    pub name: String,
    pub visits: i32,
    pub duration_ms: i64,
    pub last_seen: i64,
    pub worlds: Vec<WorldRecord>,
}

#[derive(Clone, Debug, Serialize, Type)]
pub struct Statistics {
    pub users: Vec<UserRecord>,
    pub worlds: Vec<WorldRecord>,
    pub ranking: Vec<UserRecord>,
}

fn world_id(instance_id: &str) -> &str {
    instance_id.split(':').next().unwrap_or(instance_id)
}

fn add_world(
    worlds: &mut HashMap<String, WorldRecord>,
    session: &SessionPayload,
    duration: i64,
    last: i64,
) {
    let id = world_id(&session.instance_id);
    let world = worlds.entry(id.to_string()).or_insert_with(|| WorldRecord {
        world_id: id.to_string(),
        name: session.world_name.clone(),
        visits: 0,
        duration_ms: 0,
        last_visit: 0,
    });
    world.visits += 1;
    world.duration_ms += duration;
    if last >= world.last_visit {
        world.last_visit = last;
        world.name.clone_from(&session.world_name);
    }
}

fn users_for_range(
    sessions: &[SessionPayload],
    self_id: &str,
    start: i64,
    end: i64,
) -> Vec<UserRecord> {
    let mut users: HashMap<String, (UserRecord, HashMap<String, WorldRecord>)> = HashMap::new();
    for session in sessions {
        for player in &session.players {
            if player.user_id == self_id {
                continue;
            }
            let mut intervals: Vec<_> = player
                .intervals
                .iter()
                .filter_map(|i| {
                    let a = i.start.max(session.start_time).max(start);
                    let b = i.end.min(session.end_time).min(end);
                    (b > a).then_some((a, b))
                })
                .collect();
            intervals.sort_unstable();
            let mut merged: Vec<(i64, i64)> = Vec::new();
            for (a, b) in intervals {
                if let Some(last) = merged.last_mut() {
                    if a <= last.1 {
                        last.1 = last.1.max(b);
                        continue;
                    }
                }
                merged.push((a, b));
            }
            let Some(last) = merged.last().map(|i| i.1) else {
                continue;
            };
            let duration: i64 = merged.iter().map(|(a, b)| b - a).sum();
            let (user, worlds) = users.entry(player.user_id.clone()).or_insert_with(|| {
                (
                    UserRecord {
                        user_id: player.user_id.clone(),
                        name: player.name.clone(),
                        visits: 0,
                        duration_ms: 0,
                        last_seen: 0,
                        worlds: Vec::new(),
                    },
                    HashMap::new(),
                )
            });
            user.visits += 1;
            user.duration_ms += duration;
            if last >= user.last_seen {
                user.last_seen = last;
                user.name.clone_from(&player.name);
            }
            add_world(worlds, session, duration, last);
        }
    }
    let mut result: Vec<_> = users
        .into_values()
        .map(|(mut user, worlds)| {
            user.worlds = worlds.into_values().collect();
            user.worlds.sort_by(|a, b| {
                b.last_visit
                    .cmp(&a.last_visit)
                    .then(a.world_id.cmp(&b.world_id))
            });
            user.worlds.truncate(10);
            user
        })
        .collect();
    result.sort_by(|a, b| {
        b.duration_ms
            .cmp(&a.duration_ms)
            .then(a.user_id.cmp(&b.user_id))
    });
    result
}

pub fn calculate(
    sessions: &[SessionPayload],
    self_id: &str,
    ranking_start: i64,
    ranking_end: i64,
) -> Statistics {
    let mut worlds = HashMap::new();
    for session in sessions {
        add_world(
            &mut worlds,
            session,
            session.duration_ms.max(0),
            session.end_time,
        );
    }
    let mut worlds: Vec<_> = worlds.into_values().collect();
    worlds.sort_by(|a, b| {
        b.last_visit
            .cmp(&a.last_visit)
            .then(a.world_id.cmp(&b.world_id))
    });
    Statistics {
        users: users_for_range(sessions, self_id, i64::MIN, i64::MAX),
        worlds,
        ranking: users_for_range(sessions, self_id, ranking_start, ranking_end),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::contracts::sessions::{Interval, PlayerInterval};

    fn player(id: &str, intervals: &[(i64, i64)]) -> PlayerInterval {
        PlayerInterval {
            user_id: id.into(),
            name: id.into(),
            total_duration_ms: 0,
            intervals: intervals
                .iter()
                .map(|(start, end)| Interval {
                    start: *start,
                    end: *end,
                })
                .collect(),
        }
    }

    #[test]
    fn records_use_instance_bounds_merge_intervals_and_clip_ranking() {
        let sessions = vec![SessionPayload {
            source_id: 1,
            world_name: "World".into(),
            instance_id: "wrld_test:1".into(),
            start_time: 100,
            end_time: 200,
            duration_ms: 100,
            username: Some("old account".into()),
            players: vec![
                player("usr_me", &[(120, 130)]),
                player("usr_friend", &[(90, 140), (130, 160), (180, 220)]),
            ],
        }];
        let stats = calculate(&sessions, "usr_me", 150, 190);
        assert_eq!(stats.users.len(), 1);
        assert_eq!(stats.users[0].duration_ms, 80);
        assert_eq!(stats.users[0].visits, 1);
        assert_eq!(stats.users[0].last_seen, 200);
        assert_eq!(stats.users[0].worlds[0].world_id, "wrld_test");
        assert_eq!(stats.worlds[0].duration_ms, 100);
        assert_eq!(stats.ranking[0].duration_ms, 20);
        let different_account = calculate(&sessions, "usr_friend", 150, 190);
        assert_eq!(different_account.users[0].user_id, "usr_me");
    }

    #[test]
    fn recent_worlds_are_distinct_and_limited_to_ten() {
        let sessions: Vec<_> = (0..12)
            .map(|n| SessionPayload {
                source_id: n,
                world_name: format!("World {n}"),
                instance_id: format!("wrld_{n}:1"),
                start_time: n as i64 * 10,
                end_time: n as i64 * 10 + 5,
                duration_ms: 5,
                username: None,
                players: vec![player("usr_friend", &[(n as i64 * 10, n as i64 * 10 + 5)])],
            })
            .collect();
        let stats = calculate(&sessions, "usr_me", 0, 200);
        assert_eq!(stats.users[0].visits, 12);
        assert_eq!(stats.users[0].worlds.len(), 10);
        assert_eq!(stats.users[0].worlds[0].world_id, "wrld_11");
        assert_eq!(stats.users[0].worlds[9].world_id, "wrld_2");
    }
}
