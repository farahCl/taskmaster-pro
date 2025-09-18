
app.get('/api/health', async (req, res) => {
const health = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version,
    uptime: process.uptime(),
    services: {
    database: await checkDatabaseHealth(),
    redis: await checkRedisHealth(),
    websocket: getConnectedUsersCount()
    }
};

res.json(health);
});