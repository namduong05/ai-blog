import User from "../models/User.js";

const vietnamDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export async function reserveDailySlot(userId, field, limit, { verifiedOnly = false, session } = {}) {
  const day = vietnamDate.format(new Date());
  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      ...(verifiedOnly ? { isVerified: true } : {}),
      $or: [{ [`${field}.day`]: { $ne: day } }, { [`${field}.count`]: { $lt: limit } }],
    },
    [{
      $set: {
        [field]: {
          day,
          count: {
            $cond: [
              { $eq: [`$${field}.day`, day] },
              { $add: [`$${field}.count`, 1] },
              1,
            ],
          },
        },
      },
    }],
    { updatePipeline: true, session },
  );
  return user ? day : null;
}

export async function releaseDailySlot(userId, field, day, session) {
  await User.updateOne(
    { _id: userId, [`${field}.day`]: day, [`${field}.count`]: { $gt: 0 } },
    { $inc: { [`${field}.count`]: -1 } },
    { session },
  );
}
