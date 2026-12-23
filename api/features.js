// Site switches from the admin settings page, enforced on the server: a switched-off area refuses everyone but admins.
const AREAS = [
  { flag: 'chatEnabled', prefixes: ['/api/chat'] },
  { flag: 'toolsEnabled', prefixes: ['/api/tools'] },
  { flag: 'gamesEnabled', prefixes: ['/api/games'] },
  { flag: 'challengesEnabled', prefixes: ['/api/teams'] },
  { flag: 'giftsEnabled', prefixes: ['/api/gifts'] },
];

export function mountFeatures(app, { pconfig, identify, wrap }) {
  app.use('/api', wrap(async (req, res, next) => {
    const path = `/api${req.path}`;
    const area = AREAS.find((a) => a.prefixes.some((p) => path === p || path.startsWith(p + '/')));
    if (!area) return next();
    if ((await pconfig.site())[area.flag] !== false) return next();
    const u = await identify(req);
    if (u && ['admin', 'super_admin'].includes(u.role)) return next();
    return res.status(503).json({ error: 'feature_disabled' });
  }));
}
