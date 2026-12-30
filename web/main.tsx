import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
const labels = {
  PENDING_PAYMENT: "Đang giữ ghế",
  RECONCILING: "Chờ đối soát",
  CANCELLED: "Đã hủy",
  LATE_PAYMENT: "Tiền về muộn · cần xử lý hoàn tiền",
  CONFIRMED: "Đã chốt ghế",
};
const date = (s) =>
  new Date(s).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  });
async function api(op, b = {}) {
  const res = await fetch("/api/" + op, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + sessionStorage.token,
    },
    body: JSON.stringify(b),
  });
  if (res.status === 401) {
    sessionStorage.clear();
    location.reload();
  }
  let r = await res.json();
  if (!res.ok) throw Error(r.error);
  return r;
}
const accounts = {
  khachhang1: "Khách hàng 1",
  khachhang2: "Khách hàng 2",
  khachhang3: "Khách hàng 3",
  admin: "Quản trị",
  nhanvien: "Nhân viên",
};
function Login() {
  const [error, setError] = state(""),
    [busy, setBusy] = state(false);
  async function enter(username, password = "123") {
    setBusy(true);
    try {
      const data = await api("login", { username, password });
      Object.assign(sessionStorage, {
        token: data.token,
        role: data.role,
        user: data.user,
      });
      location.reload();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="welcome">
      <div className="intro">
        <strong>
          RẠP <i>06</i>
        </strong>
        <h1>
          Hẹn nhau
          <br />ở rạp nhé.
        </h1>
        <p>Chọn một bộ phim, dành một buổi tối cho mình.</p>
        <div className="covers">
          <img src="/mua-do.png" alt="Mưa Đỏ" />
          <img src="/forrest.png" alt="Forrest Gump" />
        </div>
      </div>
      <form
        className="login"
        onSubmit={(e) => {
          e.preventDefault();
          let f = new FormData(e.currentTarget);
          enter(f.get("username"), f.get("password"));
        }}
      >
        <h2>Đăng nhập</h2>
        <p>Chọn tài khoản để vào nhanh</p>
        <div className="quick">
          {Object.entries(accounts).map(([k, v]) => (
            <button
              type="button"
              disabled={busy}
              key={k}
              onClick={() => enter(k)}
            >
              {v}
            </button>
          ))}
        </div>
        <hr />
        <label>
          Tài khoản
          <input
            name="username"
            autoComplete="username"
            defaultValue="khachhang1"
            required
          />
        </label>
        <label>
          Mật khẩu
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            defaultValue="123"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="cta">
          Đăng nhập
        </button>
        <p>Mật khẩu demo chung · 123</p>
      </form>
    </main>
  );
}
function App() {
  const [catalog, setCatalog] = state(sessionStorage.role === "guest");

  let [role, R] = state(sessionStorage.role || ""),
    [shows, S] = state([]),
    [sid, D] = state(""),
    [map, M] = state([]),
    [seat, A] = state(""),
    [orders, O] = state([]),
    [hold, H] = state(""),
    [ticket, T] = state({}),
    [msg, E] = state(""),
    [busy, B] = state(false),
    [search, Q] = state(""),
    [edit, F] = state(null),
    [now, N] = state(Date.now());
  const admin = role === "admin",
    staff = role === "staff",
    show = shows.find((s) => s.id === sid),
    order = orders.find((o) => o.hold === hold),
    left = Math.max(0, Math.ceil((Date.parse(order?.expires) - now) / 1000));
  async function run(fn) {
    if (busy) return;
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    let alive = true;
    async function refresh() {
      try {
        let [shows, seats, rows] = await Promise.all([
          api("list"),
          sid ? api(staff ? "pos" : "map", { showtimeId: sid }) : [],
          admin ? [] : api("orders"),
        ]);
        if (!alive) return;
        S(shows);
        if (!sid && shows.length)
          D((shows.find((s) => s.id.startsWith("mua-do-")) || shows[0]).id);
        M(seats);
        O(rows);
        N(Date.now());
        if (
          !staff &&
          rows.find((o) => o.hold === hold)?.state === "CONFIRMED"
        ) {
          let t = await api("ticket", { hold });
          if (alive) T(t);
        }
      } catch (err) {
        if (alive) E(err.message);
      }
    }
    refresh();
    const t = setInterval(refresh, 2000),
      clock = setInterval(() => N(Date.now()), 1000);
    return () => {
      alive = false;
      clearInterval(t);
      clearInterval(clock);
    };
  }, [role, sid, hold, busy]);
  function choose(h) {
    H(h);
    T({});
    A("");
    E("");
  }
  function save(e) {
    e.preventDefault();
    let data = Object.fromEntries(new FormData(e.target));
    run(async () => {
      S(
        await api("save", {
          ...data,
          starts: data.starts + ":00+07:00",
          showtimeId: edit?.id,
        }),
      );
      F(null);
      e.target.reset();
      E("Đã lưu suất chiếu");
    });
  }
  return (
    <main>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <strong>
          RẠP <i>06</i>
        </strong>
        <nav>
          {role === "guest" && (
            <button
              onClick={() => {
                choose("");
                setCatalog(!catalog);
              }}
            >
              {catalog ? "Lịch chiếu & vé của tôi" : "Danh sách phim"}
            </button>
          )}{" "}
          <b>{accounts[sessionStorage.user]}</b>{" "}
          <button
            onClick={() => {
              sessionStorage.clear();
              location.reload();
            }}
          >
            Đổi tài khoản
          </button>
        </nav>
      </header>
      {msg && <p role="alert">{msg}</p>}
      {catalog ? (
        <div className="catalog">
          <h1>Hôm nay xem gì?</h1>
          <div className="films">
            <div>
              <small>PHIM ĐANG CHIẾU</small>
              <div className="film">
                <img src="/mua-do.png" alt="Mưa Đỏ" />
                <div>
                  <h2>Mưa Đỏ</h2>
                  <p>
                    Giữa mưa bom, những người lính trẻ vẫn mang theo giấc mơ
                    ngày trở về.
                  </p>
                  {shows
                    .filter((s) => s.id.startsWith("mua-do-"))
                    .map((s) => (
                      <button
                        key={s.id}
                        className="cta"
                        onClick={() => {
                          choose("");
                          D(s.id);
                          setCatalog(false);
                        }}
                      >
                        Đặt vé · {date(s.starts)}
                      </button>
                    ))}
                </div>
              </div>
            </div>
            <div>
              <small>PHIM SẮP CHIẾU</small>
              <div className="film">
                <img src="/forrest.png" alt="Forrest Gump" />
                <div>
                  <h2>Forrest Gump</h2>
                  <p>
                    Từ một chiếc ghế dài, Forrest kể về những cuộc gặp đã thay
                    đổi đời mình.
                  </p>
                  <b>Chưa mở bán</b>
                </div>
              </div>
            </div>
          </div>
          <h2>Suất chiếu khác</h2>
          {shows
            .filter((s) => !s.id.startsWith("mua-do-"))
            .map((s) => (
              <button
                className="show"
                key={s.id}
                onClick={() => {
                  D(s.id);
                  choose("");
                  setCatalog(false);
                }}
              >
                {s.title} · {date(s.starts)} · {s.room}
              </button>
            ))}
        </div>
      ) : (
        <div className="layout">
          <aside>
            <small>{admin ? "QUẢN LÝ" : "LỊCH CHIẾU"}</small>
            <input
              placeholder="Tìm phim hoặc phòng"
              value={search}
              onChange={(e) => Q(e.target.value)}
            />
            {shows
              .filter((s) =>
                (s.title + s.room).toLowerCase().includes(search.toLowerCase()),
              )
              .map((s) => (
                <button
                  key={s.id}
                  className={"show " + (sid === s.id ? "on" : "")}
                  onClick={() => {
                    D(s.id);
                    choose("");
                    F(s);
                  }}
                >
                  {s.title}
                  <span>
                    {date(s.starts)} · {s.room}
                  </span>
                </button>
              ))}
            {!admin && (
              <>
                <small>{staff ? "GIAO DỊCH" : "ĐƠN CỦA TÔI"}</small>
                {orders.map((o) => (
                  <button
                    className="show"
                    key={o.hold}
                    onClick={() => {
                      D(o.showtimeId);
                      choose(o.hold);
                    }}
                  >
                    {o.seatId} · {o.title}
                    <span>
                      {labels[o.state]} · {o.hold.slice(0, 8)}
                    </span>
                  </button>
                ))}
              </>
            )}
          </aside>
          <section>
            {admin ? (
              <form key={edit?.id || "new"} onSubmit={save}>
                <h1>{edit ? "Sửa suất chiếu" : "Thêm suất chiếu"}</h1>Phim
                <input name="title" required defaultValue={edit?.title} />
                Phòng
                <input required name="room" defaultValue={edit?.room} />
                Giờ chiếu (Việt Nam)
                <input
                  required
                  type="datetime-local"
                  name="starts"
                  defaultValue={
                    edit
                      ? new Date(Date.parse(edit.starts) + 25200000)
                          .toISOString()
                          .slice(0, 16)
                      : ""
                  }
                />
                <button className="cta">Lưu suất</button>
                {edit && (
                  <>
                    <button type="button" onClick={() => F(null)}>
                      Tạo mới
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        confirm("Xóa suất này?") &&
                        run(async () => {
                          S(
                            await api("save", {
                              ...edit,
                              showtimeId: edit.id,
                              remove: true,
                            }),
                          );
                          F(null);
                        })
                      }
                    >
                      Xóa
                    </button>
                  </>
                )}
              </form>
            ) : (
              <>
                <small>
                  {show?.room} · {show && date(show.starts)}
                </small>
                <h1>{show?.title}</h1>
                {staff && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      let code = e.currentTarget.code.value;
                      run(async () => {
                        await api("scan", { code });
                        E("Vé hợp lệ · Đã soát vé");
                      });
                    }}
                  >
                    <input name="code" required placeholder="Dán mã từ vé QR" />
                    <button className="cta">Soát vé</button>
                  </form>
                )}
                {order ? (
                  <article>
                    <h2>
                      Ghế {order.seatId} · {labels[order.state]}
                    </h2>
                    <p>
                      {order.title} · {order.room} · {date(order.starts)}
                    </p>
                    {!staff &&
                      ["RECONCILING", "PENDING_PAYMENT", "CANCELLED"].includes(
                        order.state,
                      ) && (
                        <>
                          {left > 0 && order.state !== "CANCELLED" ? (
                            <h2>
                              {Math.floor(left / 60)}:
                              {String(left % 60).padStart(2, "0")}
                            </h2>
                          ) : (
                            <p>Hết quyền giữ ghế</p>
                          )}
                          <small>THANH TOÁN MÔ PHỎNG</small>
                          {Object.entries(
                            left && order.state !== "CANCELLED"
                              ? {
                                  success: "Thành công",
                                  fail: "Thất bại",
                                  wait: "Chưa có phản hồi",
                                }
                              : { success: "Mô phỏng tiền về muộn" },
                          ).map(([outcome, l]) => (
                            <button
                              key={outcome}
                              disabled={busy}
                              onClick={() =>
                                run(() => api("pay", { hold, outcome }))
                              }
                            >
                              {l}
                            </button>
                          ))}
                        </>
                      )}
                    {ticket.qr && (
                      <>
                        <img alt="Vé QR" src={ticket.qr} />
                        <button
                          onClick={() =>
                            run(async () => {
                              await navigator.clipboard.writeText(ticket.code);
                              E("Đã sao chép mã vé");
                            })
                          }
                        >
                          {ticket.used ? "Đã sử dụng" : "Sao chép mã vé"}
                        </button>
                      </>
                    )}
                    <button onClick={() => choose("")}>Về sơ đồ ghế</button>
                  </article>
                ) : (
                  <>
                    <div className="screen">MÀN CHIẾU</div>
                    <div className="seats">
                      {Array.from({ length: 40 }, (_, i) => {
                        let s = "ABCDE"[Math.floor(i / 8)] + ((i % 8) + 1),
                          v = map.find((m) => m.seat === s)?.state;
                        return (
                          <button
                            key={s}
                            aria-label={
                              s +
                              (v === "HELD"
                                ? " đang giữ"
                                : v
                                  ? " đã bán"
                                  : " trống")
                            }
                            disabled={staff || !!v}
                            className={v || (seat === s ? "active" : "")}
                            onClick={() => A(s)}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                    <p className="legend">
                      Trống　<em>Đang chọn</em>　<b>Đang giữ</b>　
                      <del>Đã bán</del>
                    </p>
                    {!staff && (
                      <button
                        className="cta"
                        disabled={
                          !show ||
                          !seat ||
                          busy ||
                          map.some((m) => m.seat === seat)
                        }
                        onClick={() =>
                          run(async () => {
                            let r = await api("hold", {
                              showtimeId: sid,
                              seatId: seat,
                            });
                            O([r, ...orders]);
                            choose(r.hold);
                          })
                        }
                      >
                        {map.some((m) => m.seat === seat)
                          ? "Ghế đã có người chọn. Hãy chọn ghế khác"
                          : seat
                            ? "Giữ ghế " + seat + " · 5 phút"
                            : "Chọn ghế để tiếp tục"}
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  sessionStorage.user && sessionStorage.token ? <App /> : <Login />,
);
