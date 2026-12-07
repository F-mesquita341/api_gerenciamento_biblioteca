// Executado antes de cada arquivo de teste: aponta o Prisma para um banco exclusivo de testes,
// para que os testes nunca apaguem os dados de desenvolvimento (prisma/dev.db).
process.env.DATABASE_URL = 'file:./test.db';
process.env.NODE_ENV = 'test';
