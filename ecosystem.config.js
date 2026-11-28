module.exports = {
  apps: [{
    name: 'farhan-parts',
    script: 'server.js',
    instances: 1,
    exec_mode: 'fork',
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    max_memory_restart: '256M',
    restart_delay: 2000,
    log_file: 'pm2/logs/pm2.log',
    out_file: 'pm2/logs/out.log',
    err_file: 'pm2/logs/err.log',
    watch: false
  }]
}
