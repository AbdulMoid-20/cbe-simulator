// The API lives in this project at /api/v1 (pages/api/v1/[...path].js), so no proxy/rewrite is needed.
export default {
  serverExternalPackages: ['mongoose', 'express', 'express-rate-limit', 'helmet', 'cors', 'cookie-parser', 'jsonwebtoken', 'bcryptjs', 'dotenv'],
};
