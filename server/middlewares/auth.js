import { findSessionUser, readSessionToken } from "../utils/session.js";
import { accountRestriction, restrictionFields } from "../utils/communityModeration.js";

const isAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      code: 401,
      status: false,
      message: "Vui lòng đăng nhập để tiếp tục.",
    });
  }
  const token = authHeader.substring(7);
  const decoded = readSessionToken(token, process.env.JWT_ACCESS_TOKEN);
  if (!decoded) {
    return res.status(401).json({ code: 401, status: false, message: "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
  }
  try {
    const user = await findSessionUser(decoded, "role +sessionVersion " + restrictionFields);
    if (!user) {
      return res.status(401).json({ message: "Phiên đã hết hiệu lực." });
    }
    const blocked = accountRestriction(user);
    if (blocked) return res.status(403).json({ message: blocked });
    req.user = {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
      role: user.role,
      postingRestrictedUntil: user.postingRestrictedUntil,
    };
    next();
  } catch (error) {
    next(error);
  }
};

const isAdmin = (req, res, next) => {
  try {
    const role = req.user.role;

    if (role !== 1) {
      return res
        .status(403)
        .json({ code: 403, status: false, message: "Bạn không có quyền thực hiện thao tác này." });
    }
    if (role === 1) {
      next();
    }
  } catch (error) {
    next(error);
  }
};

export { isAuth, isAdmin };
