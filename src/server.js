require('dotenv').config({ quiet: true });

const criarApp = require('./app');
const Database = require('./infrastructure/database/prismaClient');

const PORT = Number(process.env.PORT) || 3000;
const app = criarApp();

const server = app.listen(PORT, () => {
  console.log(`API da Biblioteca rodando em http://localhost:${PORT}`);
});

/** Encerra o servidor e a conexão com o banco ao receber Ctrl+C ou SIGTERM. */
function encerrar() {
  server.close(async () => {
    await Database.disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
