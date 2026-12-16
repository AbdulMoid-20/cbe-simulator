const { Schema, model } = require('mongoose');
module.exports = model('AuditLog', new Schema({
  actorId: { type: Schema.Types.ObjectId, ref: 'User' }, action: String, entity: String,
  entityId: Schema.Types.ObjectId, before: Schema.Types.Mixed, after: Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } }));
