import CoinEntry from "../models/CoinEntry.js";
import User from "../models/User.js";

export async function getCoinBalance(req, res) {
  const user = await User.findById(req.user.id).select("coinBalance").lean();
  res.set("Cache-Control", "no-store");
  return res.json({ balance: user?.coinBalance ?? 0 });
}

export async function getCoinHistory(req, res) {
  const page = Number(req.query.page ?? 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000) {
    return res.status(400).json({ message: "Số trang không hợp lệ." });
  }

  const userId = req.user.id;
  const pageSize = 20;
  const [user, entries] = await Promise.all([
    User.findById(userId).select("coinBalance").lean(),
    CoinEntry.find({ user: userId })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize + 1)
      .select("amount reason createdAt")
      .lean(),
  ]);

  res.set("Cache-Control", "no-store");
  return res.json({
    balance: user?.coinBalance ?? 0,
    entries: entries.slice(0, pageSize),
    hasNext: entries.length > pageSize,
  });
}
