// Reference security rules test suite for the Dirty Dozen attack payloads
export const dirtyDozenPayloads = [
  { name: 'unauthenticated_read', path: '/users/userA', op: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'unverified_email_write', path: '/users/userA', op: 'create', emailVerified: false, expected: 'PERMISSION_DENIED' },
  { name: 'cross_user_session_read', path: '/users/userA/sessions/s1', op: 'get', actor: 'userB', expected: 'PERMISSION_DENIED' },
  { name: 'uid_spoofing', path: '/users/userB/sessions/s1', op: 'create', payload: { uid: 'userA' }, expected: 'PERMISSION_DENIED' },
  { name: 'shadow_field_injection', path: '/users/userA', op: 'create', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'leaderboard_spoofing', path: '/leaderboard/userA', op: 'update', actor: 'userB', payload: { xp: 999999 }, expected: 'PERMISSION_DENIED' },
  { name: 'timestamp_spoofing', path: '/users/userA/sessions/s1', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { name: 'immutable_uid_update', path: '/users/userA', op: 'update', payload: { uid: 'userB' }, expected: 'PERMISSION_DENIED' },
  { name: 'oversized_id_injection', path: `/users/userA/savedWords/${'x'.repeat(200)}`, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'type_poisoning', path: '/leaderboard/userA', op: 'update', payload: { xp: '9000' }, expected: 'PERMISSION_DENIED' },
  { name: 'out_of_bounds_reflex_session', path: '/users/userA/reflexTopics/t1', op: 'update', payload: { sessionsCompleted: 99 }, expected: 'PERMISSION_DENIED' },
  { name: 'unbounded_array_attack', path: '/users/userA/customScenarios/c1', op: 'create', payload: { shadowingLinesCount: 120 }, expected: 'PERMISSION_DENIED' },
];
