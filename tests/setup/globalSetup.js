const { execSync } = require('node:child_process');

// Executado uma vez antes de toda a suíte: cria/atualiza o banco de testes aplicando as migrations.
module.exports = async () => {
  execSync('npx prisma migrate deploy', {
    stdio: 'ignore',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
};
