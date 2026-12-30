import jwt from "jsonwebtoken";
import { e, id, call, start, check } from "../../../libs/shared/src/utils";
function login({ role, key }) {
  check(
    role === "guest" ||
      (role === "admin" && key === e.ADMIN) ||
      (role === "staff" && key === e.STAFF),
    "Sai mã truy cập",
    403,
  );
  return {
    token: jwt.sign({ user: id(), role }, e.JWT_KEY, { expiresIn: "4h" }),
  };
}
const routes: any = { login };
for (const route of [
  "movie/list",
  "movie/save/admin",
  "seat/map",
  "seat/pos/staff",
  "seat/hold/guest",
  "booking/orders",
  "payment/pay/guest",
  "ticket/ticket/guest",
  "ticket/scan/staff",
]) {
  const [host, op, role] = route.split("/");
  routes[op] = (b, req) => {
    let u;
    try {
      u = jwt.verify(req.headers.authorization.slice(7), e.JWT_KEY);
    } catch {
      check(false, "Vui lòng đăng nhập lại", 401);
    }
    check(!role || role === u.role, "Không có quyền", 403);
    return call(host + "/" + op, { ...b, user: u.user, role: u.role });
  };
}
start(routes);
