// Course video links (server only). The browser gets a link only after the server checks the course tier and the plan.
// Tiers: free = everyone; paid = courses.paid feature; advanced = courses.advanced feature. Admins can change tiers from the admin panel.

export const COURSE_VIDEOS = {
  1: "https://www.youtube.com/embed/3QhU9jd03a0",
  2: "https://www.youtube.com/embed/v_1zB2WNN14",
  3: "https://www.youtube.com/embed/qaNZKH5NohQ",
  4: "https://www.youtube.com/embed/NuyzuNBFWxQ",
  5: "https://www.youtube.com/embed/_uQrJ0TkZlc",
  6: "https://www.youtube.com/embed/ZzaPdXTrSb8",
  7: "https://www.youtube.com/embed/eIrMbAQSU34",
  8: "https://www.youtube.com/embed/8ext9G7xspg",
  9: "https://www.youtube.com/embed/4t4kBkMsDbQ",
  10: "https://www.youtube.com/embed/NUq5n7L8gwI",
  11: "https://www.youtube.com/embed/lb1Dw0elw0Q",
  12: "https://www.youtube.com/embed/MQCQv7sSJ7A",
  13: "https://www.youtube.com/embed/X0uWmKqLOU4",
  14: "https://www.youtube.com/embed/jA7Rz6iC-WI",
  15: "https://www.youtube.com/embed/3Kq1MIfTWCE",
  16: "https://www.youtube.com/embed/5hrK3k_wG9Y",
  17: "https://www.youtube.com/embed/21A_sM_jO7k",
  18: "https://www.youtube.com/embed/T8E94leZ5N4",
  19: "https://www.youtube.com/embed/7lzP2hTbD2Q",
  20: "https://www.youtube.com/embed/kYz3lLp9j5A",
  21: "https://www.youtube.com/embed/SPwyp2NG-bE",
  22: "https://www.youtube.com/embed/PkZNo7MFNFg",
  23: "https://www.youtube.com/embed/uUdKAYl-F7g",
  24: "https://www.youtube.com/embed/qg7KboOgpOQ",
  25: "https://www.youtube.com/embed/6_gfrx-5O1w",
  26: "https://www.youtube.com/embed/8wZ2ZD0JVK0",
  27: "https://www.youtube.com/embed/yyUHQIec83I",
  28: "https://www.youtube.com/embed/k2vWpPmj-1o",
  29: "https://www.youtube.com/embed/6nFkC6CmTJE",
  30: "https://www.youtube.com/embed/EJTLVj6pbo4",
  31: "https://www.youtube.com/embed/q0Sq4S7_tZg",
  32: "https://www.youtube.com/embed/9kOgQKujF7Q",
};

export const DEFAULT_TIERS = {
  1: "free",
  2: "free",
  3: "free",
  4: "paid",
  5: "free",
  6: "paid",
  7: "paid",
  8: "paid",
  9: "free",
  10: "paid",
  11: "free",
  12: "paid",
  13: "paid",
  14: "paid",
  15: "paid",
  16: "free",
  17: "paid",
  18: "paid",
  19: "paid",
  20: "advanced",
  21: "free",
  22: "paid",
  23: "free",
  24: "advanced",
  25: "paid",
  26: "paid",
  27: "paid",
  28: "paid",
  29: "paid",
  30: "advanced",
  31: "free",
  32: "advanced",
};

const TIER_FEATURE = { paid: 'courses.paid', advanced: 'courses.advanced' };
// tiers come from the code defaults, overridden by the admin (stored in private_config, no schema change)
export function mountCourses(app, { auth, adminOnly, wrap, ent, pconfig }) {
  const tiersFor = async () => ({ ...DEFAULT_TIERS, ...((await pconfig.get('course_tiers', {})) || {}) });

  app.get('/api/courses/tiers', wrap(async (_req, res) => res.json({ tiers: await tiersFor() })));

  // the only place a course link leaves the server: a paid course needs its plan feature
  app.get('/api/courses/:id/video', auth, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const url = COURSE_VIDEOS[id];
    if (!url) return res.status(404).json({ error: 'not_found' });
    const tier = (await tiersFor())[id] || 'paid';
    if (tier !== 'free') {
      const feature = TIER_FEATURE[tier] || TIER_FEATURE.paid;
      const st = await ent.state(req.user.id, feature);
      if (!st.allowed) return res.status(403).json({ error: 'plan_required', feature, tier });
    }
    res.set('Cache-Control', 'private, no-store');
    res.json({ url });
  }));

  app.put('/api/admin/course-tiers', auth, adminOnly, wrap(async (req, res) => {
    const input = req.body?.tiers;
    if (!input || typeof input !== 'object') return res.status(400).json({ error: 'invalid_request' });
    const clean = {};
    for (const [id, tier] of Object.entries(input)) {
      if (!COURSE_VIDEOS[Number(id)] || !['free', 'paid', 'advanced'].includes(tier)) return res.status(400).json({ error: 'invalid_request', detail: id });
      clean[id] = tier;
    }
    await pconfig.set('course_tiers', clean);
    res.json({ tiers: await tiersFor() });
  }));
}
