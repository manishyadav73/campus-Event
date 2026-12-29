import "./station.css";
import { Board, Flaps, boardPass, useRoute } from "./Station";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { api, categories, instant } from "./api";
import { Login, Editor } from "./Forms";

const session = JSON.parse(sessionStorage.getItem("session"));
const admin = session?.role === "ADMIN",
  student = session?.role === "STUDENT";
const serial = (e) => "VT–" + String(e.id).padStart(4, "0");
function date(e, options = { day: "2-digit", month: "short" }) {
  return new Date(instant(e)).toLocaleString("en-GB", {
    timeZone: "Asia/Kolkata",
    ...options,
  });
}
const time = (e) => date(e, { hour: "2-digit", minute: "2-digit" });
function App() {
  const [path, go] = useState(location.pathname),
    [events, set] = useState(() =>
      JSON.parse(localStorage.getItem("board") || "[]"),
    ),
    [passes, issue] = useState([]),
    [busy, loading] = useState(true),
    [error, fail] = useState(""),
    [edit, open] = useState(null),
    [query, search] = useState(""),
    [category, filter] = useState("All"),
    [past, tab] = useState(false),
    [manifest, show] = useState(null),
    [saving, lock] = useState(false);
  useRoute(path, events, query, category, past);
  const [, clock] = useState(0);
  useEffect(() => {
    const id = setInterval(() => clock(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  function navigate(url) {
    const change = () => {
      history.pushState(null, "", url);
      flushSync(() => {
        go(url);
        fail("");
        show(null);
      });
      window.scrollTo(0, 0);
      document.querySelector("main")?.focus();
    };
    if (
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      document.startViewTransition(change);
    else change();
  }
  async function refresh() {
    loading(true);
    fail("");
    try {
      const [list, tickets] = await Promise.all([
        api("/events"),
        student ? api("/passes") : [],
      ]);
      set(list);
      issue(tickets);
      if (!admin) localStorage.setItem("board", JSON.stringify(list));
    } catch (e) {
      fail(e.message);
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    const pop = () => {
      go(location.pathname);
      show(null);
    };
    addEventListener("popstate", pop);
    refresh();
    return () => removeEventListener("popstate", pop);
  }, []);
  async function action(fn) {
    lock(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  function done(s) {
    sessionStorage.setItem("session", JSON.stringify(s));
    const next = sessionStorage.getItem("next");
    sessionStorage.removeItem("next");
    location.assign(s.role === "ADMIN" ? "/admin" : next || "/");
  }
  function demo(role) {
    action(async () => done(await api("/auth/demo/" + role, "POST")));
  }
  const future = events.filter((e) => instant(e) > Date.now());
  const visible = events.filter(
    (e) =>
      instant(e) <= Date.now() === past &&
      (category === "All" || category === e.category) &&
      [e.title, e.location, e.description]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const current = events.find((e) => path === "/events/" + e.id);
  function ticket(e, detail = false, pass = null) {
    const mine = pass || passes.find((p) => p.event.id === e.id);
    const closed = instant(e) <= Date.now() || e.capacity <= e.booked;
    function book(ev) {
      if (!student) {
        sessionStorage.setItem("next", "/events/" + e.id);
        navigate("/login");
        return;
      }
      const node = ev.currentTarget.closest("article");
      action(async () => {
        const p = await api("/events/" + e.id + "/register", "POST");
        boardPass(node);
        issue((old) => [...old, p]);
        set((old) => old.map((x) => (x.id === e.id ? p.event : x)));
      });
    }
    return (
      <article
        className={"ticket " + e.category + (detail ? " detail" : "")}
        key={e.id}
        style={{ viewTransitionName: "event-" + e.id }}
      >
        <div className="body">
          <div className="stripe" />
          <div className="meta">
            <b>{e.category}</b> {serial(e)}
          </div>
          <h2>
            {detail || pass ? (
              e.title
            ) : (
              <button onClick={() => navigate("/events/" + e.id)}>
                {e.title}
              </button>
            )}
          </h2>
          <p>{e.location}</p>
          {detail && (
            <>
              <p>{e.description}</p>
              {e.imageUrl && (
                <img
                  alt=""
                  src={e.imageUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
            </>
          )}
          <div className="date">
            {date(e)} · {time(e)} IST
          </div>
          {admin && path === "/admin" && (
            <div className="actions">
              <button
                onClick={() =>
                  action(async () =>
                    show({
                      e,
                      rows: await api("/events/" + e.id + "/attendees"),
                    }),
                  )
                }
              >
                Attendees
              </button>
              {(!session.demo || e.editable) && (
                <>
                  <button onClick={() => open(e)}>Edit</button>
                  <button
                    onClick={() =>
                      confirm("Delete this departure and its passes?") &&
                      action(async () => {
                        await api("/events/" + e.id, "DELETE");
                        await refresh();
                      })
                    }
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <div className="stub">
          {pass ? (
            <>
              <QRCodeSVG
                value={pass.code}
                size={116}
                marginSize={4}
                title="Registration code"
              />
              <small>{pass.code}</small>
            </>
          ) : (
            <>
              <strong>{admin ? e.booked : e.capacity - e.booked}</strong>
              <small>{admin ? "Booked" : "Seats left"}</small>
              {!admin &&
                (mine ? (
                  <button className="stamp" onClick={() => navigate("/passes")}>
                    Boarded
                  </button>
                ) : (
                  <button disabled={closed || busy || saving} onClick={book}>
                    {closed
                      ? instant(e) <= Date.now()
                        ? "Departed"
                        : "Full"
                      : "Register"}
                  </button>
                ))}
            </>
          )}
        </div>
      </article>
    );
  }
  const login =
    path === "/login" ||
    (path === "/passes" && !student) ||
    (path === "/admin" && !admin);
  return (
    <>
      <header>
        <nav>
          <button className="logo" onClick={() => navigate("/")}>
            <span aria-hidden="true"><svg width="32" height="30" viewBox="0 0 32 30"><path d="M4 10H14 M2 15H13 M5 20H14 M13 23L25 8H15 M25 8V19" stroke="currentColor" strokeWidth="3" fill="none"/></svg></span> Campus Rail
          </button>
          <button onClick={() => navigate("/")}>Events</button>
          <button
            id="passes"
            onClick={() => navigate(admin ? "/admin" : "/passes")}
          >
            {admin
              ? "Control room"
              : "My Passes" + (passes.length ? " (" + passes.length + ")" : "")}
          </button>
          {session ? (
            <button
              onClick={() => {
                sessionStorage.clear();
                location.assign("/");
              }}
            >
              Log out
            </button>
          ) : (
            <button onClick={() => navigate("/login")}>Sign in</button>
          )}
        </nav>
      </header>
      <main tabIndex="-1">
        {error && (
          <aside role="alert">
            {error} <button onClick={refresh}>Refresh</button>
          </aside>
        )}
        {(busy || saving) && !login && (
          <aside role="status">
            <span className="train" aria-hidden="true">
              ▰▰◩
            </span>{" "}
            Train arriving…{" "}
            {events.length && busy
              ? "Showing saved timetable while we reconnect."
              : ""}
          </aside>
        )}
        {login ? (
          <Login done={done} />
        ) : path === "/passes" ? (
          <>
            <h1>My Passes</h1>
            {passes.map((p) => ticket(p.event, false, p))}
            {!busy && !passes.length && (
              <p>No passes yet. Register for a departure to get one.</p>
            )}
          </>
        ) : path.startsWith("/events/") ? (
          <>
            <button onClick={() => navigate("/")}>← All departures</button>
            {current
              ? ticket(current, true)
              : !busy && <p>Departure unavailable</p>}
          </>
        ) : (
          <>
            {path === "/admin" ? (
              <section className="control">
                <h1>Control room</h1>
                <p>
                  <Flaps value={String(events.length).padStart(2, "0")} />{" "}
                  events ·{" "}
                  <Flaps
                    value={String(
                      events.reduce((a, e) => a + e.booked, 0),
                    ).padStart(3, "0")}
                  />{" "}
                  registrations
                </p>
                <button onClick={() => open({})}>New event</button>
                {session.demo && (
                  <p>
                    Demo mode · Only events you create can be changed. Attendee
                    details are hidden.
                  </p>
                )}
              </section>
            ) : (
              <Board
                events={future}
                time={time}
                date={date}
                navigate={navigate}
              >
                {!session && (
                  <div className="demos">
                    <button disabled={saving} onClick={() => demo("STUDENT")}>
                      Try as Student
                    </button>
                    <button disabled={saving} onClick={() => demo("ADMIN")}>
                      Try as Admin
                    </button>
                  </div>
                )}
              </Board>
            )}
            <div className="sectionTitle">
              <h2>Event line</h2>
              <span>{String(visible.length).padStart(2, "0")} stops</span>
            </div>
            <div className="filters">
              <button aria-pressed={!past} onClick={() => tab(false)}>
                Upcoming
              </button>
              <button aria-pressed={past} onClick={() => tab(true)}>
                Past
              </button>
              <input
                type="search"
                aria-label="Search events"
                placeholder="Search events"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Category"
                value={category}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="All">All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="route">
              <div className="track" />
              {visible.map((e) => ticket(e))}
            </div>
            {!busy && !visible.length && <p>No departures match this view.</p>}
          </>
        )}
        {edit && (
          <Editor
            event={edit}
            close={() => open(null)}
            saved={() => {
              tab(false);
              filter("All");
              search("");
              refresh();
            }}
          />
        )}
        {manifest && (
          <dialog
            aria-label="Attendees"
            ref={(n) => {
              if (n && !n.open) n.showModal();
            }}
            onClose={() => show(null)}
          >
            <h2>{manifest.e.title}</h2>
            <p>{manifest.rows.length} attendees</p>
            {manifest.rows.map((r, i) => (
              <p key={i}>
                {r.email} · {r.code}
              </p>
            ))}
            <button
              onClick={() =>
                action(async () => {
                  const url = URL.createObjectURL(
                    await api("/events/" + manifest.e.id + "/attendees.csv"),
                  );
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = serial(manifest.e) + ".csv";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                })
              }
            >
              Export CSV
            </button>{" "}
            <button onClick={() => show(null)}>Close</button>
          </dialog>
        )}
      </main>
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
