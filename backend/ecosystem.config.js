module.exports = {
  apps: [
    {
      name: 'journal-api',
      script: 'src/index.js',
      instances: 1, // 1 for t2.micro, increase later
      exec_mode: 'fork',
      max_memory_restart: '500M',
      watch: false,
      env: {
        NODE_ENV: 'development',
      },
      env_production: {
        NODE_ENV: 'production',
      },
      error_file: 'logs/err.log',
      out_file: 'logs/out.log',
      log_file: 'logs/combined.log',
      time: true,
    },
    {
      name: 'journal-worker',
      script: 'src/workers/reminder.worker.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};