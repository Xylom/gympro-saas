export const config = {
  port: Number(process.env.PORT || 3400),
  jwtSecret: process.env.JWT_SECRET || 'gympro_cloud_jwt_2026_secret_key',
  pg: {
    host: process.env.PG_HOST || 'postgres',
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER || 'gympro',
    password: process.env.PG_PASSWORD || 'GymPro2026*PG',
    masterDb: process.env.PG_MASTER_DB || 'gympro_master',
  },
  superAdmin: {
    name: 'Kamilo Webmaster',
    email: (process.env.SUPERADMIN_EMAIL || 'kamilowebmaster@gmail.com').toLowerCase(),
    password: process.env.SUPERADMIN_PASSWORD || 'hinata2030',
  },
};
