const mongoose = require('mongoose');
const { mongoUri } = require('./env');
// Serverless functions are reused between requests, so keep one cached connection per instance.
const cache = global.__icmaMongo || (global.__icmaMongo = { promise: null });
module.exports = function connectDb() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);
  if (!cache.promise) {
    mongoose.set('strictQuery', true);
    cache.promise = mongoose.connect(mongoUri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000, bufferCommands: false })
      .catch(e => { cache.promise = null; throw e; });
  }
  return cache.promise;
};
