import jwt from "jsonwebtoken";
import { e, call, start, check } from "../../../libs/shared/src/utils";
const accounts = new Map([
  ["khachhang1", "guest"],
  ["khachhang2", "guest"],
  ["khachhang3", "guest"],
  ["admin", "admin"],
  ["nhanvien", "staff"],
]);
function login({ username, password }) {
  const user = String(username).trim().toLowerCase().replace(/ +/g, "");
  const role = accounts.get(user);
  check(
    e.DEMO_LOGIN === "true" && role && password === "123",
    "Tên tài khoản hoặc mật khẩu chưa đúng",
    403,
  );
  return {
    user,
    role,
    token: jwt.sign({ user, role }, e.JWT_KEY, { expiresIn: "4h" }),
  };
}
const routes: any = { login };
for (const route of [
  "movie/list",
  "movie/save/admin",
  "seat/map",
  "seat/pos/staff",
  "seat/hold/guest",
  "booking/orders/guest",
  "booking/history/staff",
  "payment/pay/guest",
  "payment/paymentQR/guest",
  "booking/cancel/guest",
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
