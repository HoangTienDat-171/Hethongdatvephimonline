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
    [seat, A] = state<string[]>([]),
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
        A((prev) => prev.filter((x) => !seats.some((y) => y.seat === x)));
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
    A([]);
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
          {shows.some((s) => !s.id.startsWith("mua-do-")) && (
            <h2>Suất chiếu khác</h2>
          )}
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
                        const checked = await api("scan", { code });
                        E(
                          "Đã soát vé " +
                            checked.short_code +
                            (checked.seat ? " · Ghế " + checked.seat : ""),
                        );
                      });
                    }}
                  >
                    <input
                      name="code"
                      required
                      placeholder="Nhập mã VE-… hoặc dán nội dung QR"
                    />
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
                    {!staff && (
                      <Checkout
                        key={hold}
                        {...{ order, left, busy, run, ticket, choose, E }}
                      />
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
                            className={v || (seat.includes(s) ? "active" : "")}
                            aria-pressed={seat.includes(s)}
                            onClick={() =>
                              A((old) =>
                                old.includes(s)
                                  ? old.filter((x) => x !== s)
                                  : [...old, s].sort(),
                              )
                            }
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                    <div className="legend">
                      {["Trống", "Đang chọn", "Đang giữ", "Đã bán"].map(
                        (label, i) => (
                          <span key={label}>
                            <i
                              className={
                                ["free", "active", "HELD", "BOOKED"][i]
                              }
                            />
                            {label}
                          </span>
                        ),
                      )}
                    </div>
                    {!staff && (
                      <button
                        className="cta"
                        disabled={
                          !show ||
                          !seat.length ||
                          busy ||
                          map.some((m) => seat.includes(m.seat))
                        }
                        onClick={() =>
                          run(async () => {
                            let r = await api("hold", {
                              showtimeId: sid,
                              seatIds: seat,
                            });
                            O([r, ...orders]);
                            choose(r.hold);
                          })
                        }
                      >
                        {seat.length
                          ? "Đặt vé · " + seat.join(", ")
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

function Checkout({ order, left, busy, run, ticket, choose, E }) {
  const [payment, P] = state(null),
    [scan, S] = state(""),
    [keep, K] = state(false);
  const { hold } = order;
  const active =
    ["PENDING_PAYMENT", "RECONCILING"].includes(order.state) && left > 0;
  const scanned = payment && scan.trim().toUpperCase() === payment.reference;
  function cancel(simulate = false) {
    run(async () => {
      const r = await api("cancel", { hold, simulate });
      if (r.state === "CANCELLED") {
        choose("");
        E(
          simulate
            ? "Đã mô phỏng hết hạn. Ghế đã được nhả."
            : "Đã hủy giữ. Bạn có thể chọn ghế khác.",
        );
      }
    });
  }
  function pay(outcome) {
    run(async () => {
      const result = await api("pay", {
        hold,
        outcome,
        reference: scanned ? payment.reference : null,
      });
      P(null);
      S("");
      if (result.state === "CANCELLED") {
        choose("");
        E("Đã hủy đơn và nhả ghế. Hãy chọn lại ghế.");
      } else if (outcome === "retry")
        E("Thanh toán thất bại. Ghế vẫn được giữ đến hết thời gian ban đầu.");
      else if (result.state === "RECONCILING")
        E("Chờ đối soát. Hạn giữ ghế không thay đổi.");
      else E("");
    });
  }
  if (order.state === "CONFIRMED")
    return (
      <div className="passes">
        {ticket.items?.length ? (
          ticket.items.map((t) => (
            <div className="pass" key={t.hold}>
              <b>Vé vào rạp · {t.seat || order.seatId}</b>
              <img src={t.qr} alt="QR soát vé" />
              <code>{t.short_code}</code>
              {t.used ? (
                <p>Đã sử dụng</p>
              ) : (
                <button
                  onClick={() =>
                    run(async () => {
                      await navigator.clipboard.writeText(t.short_code);
                      E("Đã sao chép mã soát vé");
                    })
                  }
                >
                  Sao chép mã soát vé
                </button>
              )}
            </div>
          ))
        ) : (
          <p>Đang phát hành vé…</p>
        )}
      </div>
    );
  if (!active)
    return (
      <div>
        <p>Phiên giữ ghế đã kết thúc.</p>
        {order.state === "CANCELLED" && (
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                await api("pay", { hold, outcome: "late" });
                E("Đã ghi nhận giao dịch muộn. Không cấp vé.");
              })
            }
          >
            Mô phỏng tiền về muộn
          </button>
        )}
      </div>
    );
  return (
    <div className="checkout">
      <h3>
        Thời gian giữ ghế còn lại · {Math.floor(left / 60)}:
        {String(left % 60).padStart(2, "0")}
      </h3>
      <p>Giữ tối đa 5 phút từ lúc đặt. Hết hạn, hệ thống tự nhả ghế.</p>
      {!payment ? (
        <>
          <button
            className="cta"
            disabled={busy}
            onClick={() =>
              run(async () => {
                P(await api("paymentQR", { hold }));
              })
            }
          >
            Hiện QR thanh toán
          </button>
          <button
            onClick={() => {
              choose("");
              E(
                "Ghế vẫn được giữ. Mở Đơn của tôi để thanh toán trong thời gian còn lại.",
              );
            }}
          >
            Giữ ghế và thanh toán sau
          </button>
        </>
      ) : (
        <>
          <div className="paybox">
            <img src={payment.qr} alt="QR thanh toán mô phỏng" />
            <div>
              <b>QR thanh toán mô phỏng</b>
              <p>
                Quét bằng camera rồi nhập mã hiển thị hoặc dùng nút mô phỏng.
                Không chuyển tiền thật.
              </p>
              <input
                aria-label="Mã thanh toán"
                placeholder="RAP06-DEMO-…"
                value={scan}
                onChange={(e) => S(e.target.value)}
              />
              <button onClick={() => S(payment.reference)}>
                {scanned ? "Đã quét QR" : "Mô phỏng quét QR"}
              </button>
            </div>
          </div>
          <button
            className="cta"
            disabled={!scanned || busy}
            onClick={() => pay("success")}
          >
            Giả lập thanh toán thành công
          </button>
          <label>
            <input
              type="checkbox"
              checked={keep}
              onChange={(e) => K(e.target.checked)}
            />{" "}
            Giữ ghế để thử lại nếu thanh toán thất bại
          </label>
          <button disabled={busy} onClick={() => pay(keep ? "retry" : "fail")}>
            Thất bại · {keep ? "giữ ghế" : "nhả ghế"}
          </button>
          <button disabled={busy} onClick={() => pay("wait")}>
            Chưa có phản hồi
          </button>
        </>
      )}
      <hr />
      <button disabled={busy} onClick={() => cancel()}>
        Hủy giữ và đặt lại
      </button>
      <button disabled={busy} onClick={() => cancel(true)}>
        Mô phỏng hết 5 phút
      </button>
    </div>
  );
}
