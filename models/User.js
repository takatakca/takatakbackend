"use strict";
const { randomBytes } = require("node:crypto");
const repository = require("./relational");

class User {
  constructor(fields) { Object.assign(this, { _id: randomBytes(12).toString("hex") }, fields); }
  async save() { return User.create(this); }
}
const visible = ["_id","firstName","lastName","email","phone","username","role","isVerified","verifiedAt",
  "regTokenExpires","lastOtpRequestedAt","phoneVerified","lastAction","lastActionAt","activity","createdAt","updatedAt"];
const hidden = ["password","encryptedPassword","userotp","otpAttempts","upmindClientId","upmindRetryNeeded",
  "upmindProvisionLock","upmindProvisionLockExpiresAt","upmindProvisionAttemptedAt","refreshToken"];
Object.assign(User, repository("takatak_backend.users", visible, hidden));
module.exports = User;
