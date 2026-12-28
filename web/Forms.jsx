import React, { useRef, useEffect, useState } from "react";
import { api, categories } from "./api";
export function Editor({ event, close, saved }) {
  const ref = useRef();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  async function save(ev) {
    ev.preventDefault();
    setBusy(true);
    try {
      const data = Object.fromEntries(new FormData(ev.target));
      data.capacity = Number(data.capacity);
      await api(
        event.id ? "/events/" + event.id : "/events",
        event.id ? "PUT" : "POST",
        data,
      );
      saved();
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} onClose={close} aria-labelledby="heading">
      <form onSubmit={save}>
        <h2 id="heading">{event.id ? "Edit" : "New"} departure</h2>
        {Object.entries({
          title: "Title",
          description: "Description",
          location: "Location",
          eventDate: "Departure (IST)",
          capacity: "Seats",
          imageUrl: "Image URL (optional)",
        }).map(([n, label]) => (
          <label key={n}>
            {label}
            <input
              name={n}
              defaultValue={event[n] ?? ""}
              type={
                {
                  capacity: "number",
                  eventDate: "datetime-local",
                  imageUrl: "url",
                }[n] || "text"
              }
              min="1"
              max="5000"
              required={n !== "imageUrl"}
            />
          </label>
        ))}
        <label>
          Category
          <select name="category" defaultValue={event.category}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <p role="alert">{error}</p>
        <button disabled={busy}>Save</button>{" "}
        <button type="button" onClick={close}>
          Cancel
        </button>
      </form>
    </dialog>
  );
}
export function Login({ done }) {
  const [signup, toggle] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(path, data) {
    setBusy(true);
    try {
      done(await api("/auth/" + path, "POST", data));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <section className="login">
      <h1>{signup ? "Student sign up" : "Sign in"}</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(
            signup ? "signup" : "login",
            Object.fromEntries(new FormData(e.target)),
          );
        }}
      >
        <label>
          Email
          <input type="email" name="email" required />
        </label>
        <label>
          Password
          <input type="password" name="password" minLength="8" required />
        </label>
        <button disabled={busy}>{signup ? "Create account" : "Log in"}</button>
      </form>
      <button onClick={() => toggle(!signup)}>
        {signup ? "Already registered? Sign in" : "Create student account"}
      </button>
      <div className="demos">
        <button disabled={busy} onClick={() => submit("demo/STUDENT")}>
          Try as Student
        </button>
        <button disabled={busy} onClick={() => submit("demo/ADMIN")}>
          Try as Admin
        </button>
      </div>
      <p role="alert">{busy ? "Train arriving…" : error}</p>
    </section>
  );
}
