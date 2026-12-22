import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileText,
  LayoutDashboard,
  Inbox,
  Menu,
  MoreHorizontal,
  MoreVertical,
  UserRound,
  Users,
  Settings,
  X,
} from "lucide-react";
import "./styles.css";
import "./brand.css";
import QRCode from "qrcode";
import ReportDashboard from "./ReportDashboard.jsx";
import SignatureSheets, { SignatureSheetPage } from "./SignatureSheets.jsx";
import QrLogin from "./QrLogin.jsx";
import AttendanceScanner from "./AttendanceScanner.jsx";
import ProfileQrs from "./ProfileQrs.jsx";
import {
  cacheOfflineSession,
  clearExpiredOfflineData,
  getDeviceId,
  getOfflineSession,
  listOfflineSessions,
  listPendingAttendanceEvents,
  makeAttendanceEvent,
  markAttendanceEvent,
  pendingAttendanceCount,
  queueAttendanceEvent,
} from "./offline-attendance.js";

const initial = {
  programs: [
    {
      id: 1,
      title: "Community Seed Leadership",
      description:
        "A practical program for community organizers working with local seed systems.",
      meta: "Application closes 15 Dec 2026 · 24 seats",
      status: "Published",
    },
    {
      id: 2,
      title: "Farm Market Readiness",
      description:
        "Build planning and communication skills for a resilient farm market.",
      meta: "Application closes 20 Jan 2027 · No seat limit",
      status: "Published",
    },
  ],
  applications: [
    {
      id: 1,
      name: "Aye Aye Win",
      email: "ayeaye@example.com",
      organization: "Green Roots",
      program: "Community Seed Leadership",
      reason: "I coordinate a community seed exchange.",
      status: "Pending",
      submitted: "25 Nov 2026",
    },
    {
      id: 2,
      name: "Ko Min Thu",
      email: "minthu@example.com",
      organization: "Thazin Farm",
      program: "Farm Market Readiness",
      reason: "I want to improve our market planning.",
      status: "Approved",
      submitted: "22 Nov 2026",
    },
  ],
  sessions: [
    {
      id: 1,
      program: "Community Seed Leadership",
      title: "Introduction and goals",
      date: "03 Dec 2026",
      time: "09:00–12:00",
      location: "Training room A",
      trainers: "Daw Hnin Ei, U Zaw Min",
      attendance: "Open",
    },
    {
      id: 2,
      program: "Community Seed Leadership",
      title: "Local action planning",
      date: "10 Dec 2026",
      time: "09:00–12:00",
      location: "Training room A",
      trainers: "Daw Hnin Ei",
      attendance: "Closed",
    },
  ],
};
const roles = {
  admin: "Admin / Coordinator",
  trainer: "Trainer",
  staff: "Staff",
  trainee: "Trainee",
};
const isDesktopViewport = () =>
  typeof window.matchMedia === "function"
    ? window.matchMedia("(min-width: 851px)").matches
    : window.innerWidth > 850;
const nav = {
  admin: [
    ["admin-program", "Programs", BookOpen],
    ["settings", "Settings", Settings],
    ["reports", "Reports", ClipboardList],
  ],
  trainer: [
    ["trainer-programs", "My programs", BookOpen],
    ["trainer-sessions", "My sessions", CalendarDays],
    ["trainer-resources", "Resources", FileText],
    ["trainer-assessments", "Assessments", ClipboardList],
    ["profile", "Profile", UserRound],
  ],
  staff: [
    ["staff-today", "Today", CalendarDays],
    ["staff-attendance", "Attendance", CheckCircle2],
    ["staff-missing", "Missing", Users],
    ["staff-participants", "Participants", Users],
    ["staff-sync", "Sync", CheckCircle2],
  ],
  trainee: [
    ["browse", "Explore", BookOpen],
    ["my-programs", "My programs", BookOpen],
    ["profile", "Profile", UserRound],
  ],
};
const programGroups = [
  [
    "Applications",
    ClipboardList,
    [
      ["applications", "Applicants"],
      ["registration", "Registration form"],
    ],
  ],
  [
    "Participants",
    Users,
    [
      ["participants", "Roster"],
      ["completion", "Completion"],
    ],
  ],
  [
    "Sessions",
    CalendarDays,
    [
      ["sessions", "Schedule"],
      ["trainers", "Trainers"],
      ["attendance", "Attendance"],
    ],
  ],
  [
    "Learning",
    BookOpen,
    [
      ["resources", "Resources"],
      ["assessments", "Assessments"],
    ],
  ],
];

function ScrollableNav({ children, activeKey }) {
  const scrollerRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [edges, setEdges] = useState({ left: false, right: false });

  const updateEdges = () => {
    const element = scrollerRef.current;
    if (!element) return;
    setEdges({
      left: element.scrollLeft > 2,
      right: element.scrollLeft + element.clientWidth < element.scrollWidth - 2,
    });
  };

  useEffect(() => {
    const element = scrollerRef.current;
    if (!element) return undefined;
    updateEdges();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(element);
    observer.observe(element.firstElementChild || element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = scrollerRef.current;
    const active = element && element.querySelector('[aria-current="page"]');
    if (!element || !active) return;
    const target =
      active.offsetLeft - (element.clientWidth - active.offsetWidth) / 2;
    if (typeof element.scrollTo === "function") {
      element.scrollTo({ left: target, behavior: "smooth" });
    } else {
      element.scrollLeft = target;
    }
  }, [activeKey]);

  return (
    <div
      className={
        "mobile-dock" +
        (edges.left ? " has-left-overflow" : "") +
        (edges.right ? " has-right-overflow" : "")
      }
    >
      <nav
        ref={scrollerRef}
        className="mobile-dock-scroller"
        aria-label="Quick navigation"
        onScroll={updateEdges}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startScroll: event.currentTarget.scrollLeft,
            moved: false,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!dragRef.current || dragRef.current.pointerId !== event.pointerId)
            return;
          const delta = event.clientX - dragRef.current.startX;
          if (Math.abs(delta) > 4) dragRef.current.moved = true;
          if (dragRef.current.moved)
            event.currentTarget.scrollLeft =
              dragRef.current.startScroll - delta;
        }}
        onPointerUp={() => {
          if (dragRef.current?.moved) {
            suppressClickRef.current = true;
            window.setTimeout(() => {
              suppressClickRef.current = false;
            }, 0);
          }
          dragRef.current = null;
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
        }}
      >
        {children}
      </nav>
    </div>
  );
}

function getData() {
  return { ...initial, programs: [], applications: [] };
}
export function App() {
  const [account, setAccount] = useState(null);
  const [role, setRole] = useState("admin");
  const [page, setPage] = useState("admin-program");
  const [trainerScreen, setTrainerScreen] = useState("programs");
  const [route, setRoute] = useState(window.location.pathname);
  const [open, setOpen] = useState(isDesktopViewport);
  const [openProgramId, setOpenProgramId] = useState(null);
  const [data, setData] = useState(getData);
  const [notice, setNotice] = useState("");
  const [apiOnline, setApiOnline] = useState(false);
  const [connectionState, setConnectionState] = useState("offline");
  const [pendingSync, setPendingSync] = useState(0);
  const [resetRequestCount, setResetRequestCount] = useState(0);
  const [newProgramRequested, setNewProgramRequested] = useState(false);
  const registrationProgramId =
    route.match(/^\/programs\/([^/]+)\/register$/)?.[1] || null;
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const media = window.matchMedia("(min-width: 851px)");
    const syncSidebar = (event) => setOpen(event.matches);
    media.addEventListener?.("change", syncSidebar);
    return () => media.removeEventListener?.("change", syncSidebar);
  }, []);
  useEffect(() => {
    const refreshConnection = async () => {
      const pending = await pendingAttendanceCount().catch(() => 0);
      setPendingSync(pending);
      if (!navigator.onLine)
        return setConnectionState(pending ? "offline-ready" : "offline");
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        setConnectionState(
          response.ok ? "online" : pending ? "offline-ready" : "offline",
        );
      } catch {
        setConnectionState(pending ? "offline-ready" : "offline");
      }
    };
    refreshConnection();
    window.addEventListener("online", refreshConnection);
    window.addEventListener("offline", refreshConnection);
    const timer = window.setInterval(refreshConnection, 5000);
    return () => {
      window.removeEventListener("online", refreshConnection);
      window.removeEventListener("offline", refreshConnection);
      window.clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const programRoute = route.match(
    /^\/admin\/programs\/([^/]+)(?:\/([^/]+))?\/?$/,
  );
  const lastProgram = useRef(null);
  const selectedProgram = programRoute
    ? data.programs.find((p) => String(p.id) === programRoute[1])
    : data.programs.find((p) => p.id === lastProgram.current) ||
      data.programs[0];
  useEffect(() => {
    if (account?.role !== "admin") lastProgram.current = null;
    else if (selectedProgram) lastProgram.current = selectedProgram.id;
  }, [account, selectedProgram]);
  const legacyTask = route.match(/^\/admin\/(?:admin-)?([^/]+)\/?$/)?.[1];
  const section = programRoute?.[2] ?? legacyTask;
  const group = programGroups.find(([, , items]) =>
    items.some(([id]) => id === section),
  );
  function navigateProgram(id, task) {
    const path = id
      ? "/admin/programs/" + id + (task ? "/" + task : "")
      : "/admin/programs";
    if (path !== route) window.history.pushState({}, "", path);
    setRoute(path);
    setPage("admin-program");
    setOpen(isDesktopViewport());
    setNotice("");
  }
  useEffect(() => {
    if (account?.role !== "admin") return;
    const destination = route.split("/")[2];
    setPage(
      ["reports", "settings"].includes(destination)
        ? destination
        : "admin-program",
    );
  }, [account?.role, route]);
  useEffect(() => {
    if (account?.role !== "admin") {
      setResetRequestCount(0);
      return;
    }
    let active = true;
    const loadCount = async () => {
      try {
        const response = await fetch(
          "/api/admin/password-reset-requests/count",
        );
        const body = await response.json();
        if (active && response.ok)
          setResetRequestCount(Number(body.count) || 0);
      } catch {
        if (active) setResetRequestCount(0);
      }
    };
    loadCount();
    const timer = window.setInterval(loadCount, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [account?.id, account?.role]);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ account: current }) => {
        setAccount(current);
        setRole(current.role);
        setPage(
          current.role === "trainee" && registrationProgramId
            ? "registration"
            : current.role === "trainee"
              ? "browse"
              : current.role === "trainer"
                ? "sessions"
                : current.role === "staff"
                  ? "staff-today"
                  : "admin-program",
        );
      })
      .catch(() => setApiOnline(false));
  }, []);
  useEffect(() => {
    if (!account) {
      setData(getData());
      return;
    }
    let active = true;
    const refresh = async () => {
      try {
        const read = async (url) => {
          const response = await fetch(url);
          const body = await response.json();
          if (!response.ok)
            throw new Error(body.error || "Could not load records");
          if (!Array.isArray(body)) throw new Error("Invalid records response");
          return body;
        };
        const [programs, applications] = await Promise.all([
          read("/api/programs"),
          read(
            account.role === "admin"
              ? "/api/applications"
              : account.role === "trainer"
                ? "/api/trainer/sessions"
                : "/api/my/applications",
          ),
        ]);
        if (!active) return;
        setData((current) => ({
          ...current,
          programs: Array.from(
            new Map(
              programs
                .filter((p) => p && p.id)
                .map((p) => [
                  p.id,
                  {
                    ...p,
                    meta: p.seat_limit ? p.seat_limit + " seats" : "No limit",
                    status:
                      String(p.status || "draft")[0].toUpperCase() +
                      String(p.status || "draft").slice(1),
                  },
                ]),
            ).values(),
          ),
          applications: applications.filter(Boolean).map((a) => ({
            ...a,
            status:
              String(a.status || "Pending")[0].toUpperCase() +
              String(a.status || "Pending")
                .slice(1)
                .replaceAll("_", " "),
          })),
        }));
        setApiOnline(true);
      } catch (error) {
        if (active) {
          setApiOnline(false);
          setData(getData());
          setNotice(error.message);
        }
      }
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [account?.id, account?.role, page]);
  const set = (next) => {
    setData(next);
    localStorage.setItem("myanseed-demo-data", JSON.stringify(next));
  };
  const links = nav[role];
  const current = links.find((x) => x[0] === page) || links[0];
  const go = (p) => {
    if (role === "trainer" && p.startsWith("trainer-")) {
      const screen = p.replace("trainer-", "");
      const path = `/trainer/${screen === "programs" ? "my-programs" : screen === "sessions" ? "my-sessions" : screen}`;
      window.history.pushState({}, "", path);
      setRoute(path);
      setTrainerScreen(screen);
      setPage("sessions");
    } else {
      setPage(p);
      const label =
        p === "admin-trainees"
          ? "trainees"
          : p === "admin-trainers"
            ? "trainers"
            : p === "profile"
              ? "profile"
              : p === "browse"
                ? "explore"
                : p === "my-programs"
                  ? "my-programs"
                  : p;
      const path = `/${role}/${label}`;
      window.history.pushState({}, "", path);
      setRoute(path);
    }
    setOpenProgramId(null);
    setOpen(isDesktopViewport());
    setNotice("");
  };
  const openProgram = (program) => {
    if (role === "admin") {
      const key = "myanseed-admin-program-visits";
      const visits = JSON.parse(localStorage.getItem(key) || "{}");
      visits[program.id] = (visits[program.id] || 0) + 1;
      localStorage.setItem(key, JSON.stringify(visits));
    }
    setOpenProgramId(program.id);
    setPage("my-programs");
    setOpen(isDesktopViewport());
    setNotice("");
  };
  if (!account)
    return (
      <Login
        onLogin={(current) => {
          setAccount(current);
          setRole(current.role);
          setPage(
            current.role === "trainee" && registrationProgramId
              ? "registration"
              : current.role === "trainee"
                ? "browse"
                : current.role === "trainer"
                  ? "sessions"
                  : current.role === "staff"
                    ? "staff-today"
                    : "admin-program",
          );
          setApiOnline(true);
        }}
      />
    );
  const signatureSheetId = route.match(
    /^\/admin\/signature-sheets\/([^/]+)$/,
  )?.[1];
  if (signatureSheetId)
    return (
      <SignatureSheetPage
        sheetId={signatureSheetId}
        allowed={account.role === "admin"}
      />
    );
  return (
    <div className={`app ${role}-app${open ? "" : " sidebar-collapsed"}`}>
      <aside
        id="primary-navigation"
        className={open ? "sidebar open" : "sidebar"}
      >
        <div className="brand-text">
          <img
            src="/myanseed-logo.png"
            alt="MyanSeed Agri-Business Consulting"
          />
        </div>
        <div className="role-label">
          ROLE<strong className="role-name">{roles[role]}</strong>
        </div>
        <nav>
          {links.map(([id, label, Icon]) => (
            <React.Fragment key={id}>
              <button
                className={
                  id === "admin-program"
                    ? page.startsWith("admin-")
                      ? "active"
                      : ""
                    : page === id ||
                        (role === "trainer" &&
                          id.startsWith("trainer-") &&
                          trainerScreen === id.replace("trainer-", ""))
                      ? "active"
                      : ""
                }
                onClick={() =>
                  id === "admin-program"
                    ? navigateProgram(selectedProgram?.id)
                    : go(id)
                }
              >
                <span className="nav-icon-wrap">
                  <Icon size={17} />
                  {id === "settings" && resetRequestCount > 0 && (
                    <span className="nav-notification-count">
                      {resetRequestCount > 99 ? "99+" : resetRequestCount}
                    </span>
                  )}
                </span>
                {label}
              </button>
              {id === "admin-program" && (
                <div className="admin-program-picker" aria-label="Programs">
                  {data.programs.map((program) => (
                    <button
                      className={
                        page === "admin-program" &&
                        selectedProgram?.id === program.id
                          ? "active"
                          : ""
                      }
                      key={program.id}
                      onClick={() => navigateProgram(program.id)}
                    >
                      {program.title}
                    </button>
                  ))}
                  <button
                    className="admin-new-program-button"
                    onClick={() => {
                      setNewProgramRequested(true);
                      navigateProgram();
                    }}
                  >
                    + New program
                  </button>
                </div>
              )}
            </React.Fragment>
          ))}
        </nav>
        <div className="side-foot">
          ●{" "}
          {connectionState === "online"
            ? "Online"
            : connectionState === "offline-ready"
              ? `Offline ready · ${pendingSync} pending`
              : "Offline"}
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              setAccount(null);
            }}
          >
            Sign out
          </button>
          <small className="slice-version">Slice 0.0.192</small>
        </div>
      </aside>
      {open && (
        <button
          className="scrim"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        />
      )}
      <ScrollableNav activeKey={page + ":" + trainerScreen}>
        {links.map(([id, label, Icon]) => {
          const active =
            id === "admin-program"
              ? page.startsWith("admin-")
              : page === id ||
                (role === "trainer" &&
                  id.startsWith("trainer-") &&
                  trainerScreen === id.replace("trainer-", ""));
          return (
            <button
              aria-current={active ? "page" : undefined}
              className={active ? "active" : ""}
              key={id}
              onClick={() => {
                if (id === "admin-program")
                  navigateProgram(selectedProgram?.id);
                else go(id);
                setOpen(isDesktopViewport());
              }}
              title={label}
            >
              <Icon aria-hidden="true" size={19} />
              <span>{label}</span>
            </button>
          );
        })}
      </ScrollableNav>
      <main>
        <header>
          <button
            className="mobile-menu"
            onClick={() => setOpen((current) => !current)}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="primary-navigation"
          >
            <Menu size={19} />
          </button>
          <div>
            <small>{roles[role].toUpperCase()}</small>
            <h1>{current[1]}</h1>
          </div>
          <span className="account">{account.email}</span>
        </header>
        <div className="content">
          <div className="demo-note">
            <b>
              {connectionState === "online"
                ? "Online"
                : connectionState === "offline-ready"
                  ? "Offline ready"
                  : "Offline"}
            </b>{" "}
            {pendingSync
              ? `${pendingSync} attendance pending`
              : connectionState === "online"
                ? "Connected"
                : "Download an assigned session to work offline"}
          </div>
          {notice && (
            <div className="toast">
              {notice}
              <button onClick={() => setNotice("")} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}
          {page === "overview" && (
            <Overview
              role={role}
              data={data}
              go={go}
              openProgram={openProgram}
            />
          )}
          {page === "registration" && registrationProgramId && (
            <RegistrationExperience programId={registrationProgramId} />
          )}
          {role === "admin" &&
            page === "admin-program" &&
            data.programs.length > 0 && (
              <select
                className="mobile-program-picker"
                aria-label="Program"
                value={selectedProgram?.id ?? ""}
                onChange={(e) => navigateProgram(e.target.value)}
              >
                {!selectedProgram && (
                  <option disabled value="">
                    Select program
                  </option>
                )}
                {data.programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          {role === "admin" && page === "admin-program" && (
            <Programs
              data={data}
              set={set}
              notice={setNotice}
              selected={selectedProgram}
              group={group}
              tab={group ? section : "menu"}
              navigate={navigateProgram}
              missing={!!programRoute && !selectedProgram}
              newProgramRequested={newProgramRequested}
              clearNewProgramRequest={() => setNewProgramRequested(false)}
            />
          )}
          {page === "applications" && (
            <Applications
              data={data}
              set={set}
              notice={setNotice}
              apiOnline={apiOnline}
              role={role}
            />
          )}
          {page === "sessions" &&
            (role === "trainer" ? (
              <TrainerWorkspace initialScreen={trainerScreen} />
            ) : (
              <Sessions data={data} notice={setNotice} />
            ))}
          {role === "staff" && page.startsWith("staff-") && (
            <StaffWorkspace screen={page.replace("staff-", "")} />
          )}
          {page === "admin-trainees" && (
            <People role="trainee" notice={setNotice} />
          )}
          {page === "reports" && <Reports data={data} />}
          {page === "settings" && (
            <AdminSettings account={account} notice={setNotice} />
          )}
          {page === "materials" && (
            <Simple
              title="Files"
              text="Program files."
              button="Upload"
              notice={setNotice}
            />
          )}
          {page === "feedback" && (
            <Empty title="Feedback" text="No feedback yet." />
          )}
          {page === "browse" && (
            <Browse
              data={data}
              set={set}
              account={account}
              notice={setNotice}
              go={go}
              openProgram={openProgram}
            />
          )}
          {page === "my-programs" && (
            <MyPrograms
              data={data}
              initialId={openProgramId}
              notice={setNotice}
            />
          )}
          {page === "profile" && <Profile account={account} role={role} />}
        </div>
      </main>
    </div>
  );
}
function Login({ onLogin }) {
  const [signup, setSignup] = useState(false);
  const [qrMode, setQrMode] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    phone: "",
    organization: "",
    city: "",
  });
  const [error, setError] = useState("");
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const response = await fetch(`/api/auth/${signup ? "signup" : "login"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const raw = await response.text();
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return setError(
        response.status === 404
          ? "Server unavailable. Start npm run server."
          : "Server returned an invalid response.",
      );
    }
    if (!response.ok) return setError(body.error || "Could not continue");
    if (signup) {
      setSignup(false);
      setForm({ ...form, name: "", phone: "", organization: "" });
      return setError("Account created. Sign in.");
    }
    onLogin(body.account);
  };
  if (qrMode)
    return <QrLogin onLogin={onLogin} onBack={() => setQrMode(false)} />;
  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <h1>{signup ? "Create account" : "Sign in"}</h1>
        {signup && (
          <>
            <label>
              Name
              <input name="name" required value={form.name} onChange={update} />
            </label>
            <label>
              Phone
              <input
                name="phone"
                required
                value={form.phone}
                onChange={update}
              />
            </label>
            <label>
              Organization
              <input
                name="organization"
                required
                value={form.organization}
                onChange={update}
              />
            </label>
          </>
        )}
        <label>
          Email
          <input
            name="email"
            type="email"
            required
            value={form.email}
            onChange={update}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            value={form.password}
            onChange={update}
          />
        </label>
        {error && <p className="login-error">{error}</p>}
        <button className="button primary">
          {signup ? "Create" : "Sign in"}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setSignup(!signup);
            setError("");
          }}
        >
          {signup ? "Sign in" : "Create trainee account"}
        </button>
        {!signup && (
          <button
            type="button"
            className="button"
            onClick={() => setQrMode(true)}
          >
            Login with QR
          </button>
        )}
      </form>
    </div>
  );
}
function Intro({ title, action }) {
  return (
    <div className="intro">
      <div>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}
function Overview({ role, data, go, openProgram }) {
  const stats =
    role === "admin"
      ? [
          ["Programs", data.programs.length],
          [
            "Pending",
            data.applications.filter((x) => x.status === "Pending").length,
          ],
          ["Sessions", data.sessions.length],
        ]
      : role === "trainer"
        ? [
            ["Sessions", data.sessions.length],
            ["Programs", 2],
            ["Files", 0],
            ["Feedback", 0],
          ]
        : [
            ["Applications", 1],
            ["Enrolled", 1],
            ["Next session", "03 Dec"],
            ["Tests", 0],
          ];
  return (
    <>
      <div className="welcome">
        <div>
          <small>
            {role === "admin" ? "ADMIN" : roles[role].toUpperCase()}
          </small>
          <h2>
            {role === "admin"
              ? "Training overview."
              : role === "trainer"
                ? "Your schedule."
                : "Your training."}
          </h2>
        </div>
        <button
          className="button primary"
          onClick={() =>
            go(
              role === "admin"
                ? "programs"
                : role === "trainer"
                  ? "materials"
                  : "browse",
            )
          }
        >
          {role === "admin"
            ? "New program"
            : role === "trainer"
              ? "Upload"
              : "Browse"}
        </button>
      </div>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <span>{label}</span>
            <b>{value}</b>
            <small>Now</small>
          </div>
        ))}
      </div>
      <section>
        <div className="section-title">
          <div>
            <h3>{role === "admin" ? "To do" : "Sessions"}</h3>
          </div>
          <button
            className="link"
            onClick={() => go(role === "admin" ? "applications" : "schedule")}
          >
            All
          </button>
        </div>
        {role === "admin" ? (
          <>
            <div className="list">
              {data.applications.slice(0, 5).map((item) => (
                <button key={item.id} onClick={() => go("applications")}>
                  <i />{" "}
                  <span>
                    <b>
                      {item.status === "Pending"
                        ? "New application"
                        : `Application ${item.status?.toLowerCase()}`}
                    </b>
                    <small>
                      {item.name} · {item.program}
                    </small>
                  </span>
                  ›
                </button>
              ))}
              {!data.applications.length && (
                <Empty title="No recent activity" />
              )}
            </div>
            <div className="section-title">
              <h3>Frequently visited programs</h3>
            </div>
            <div className="list">
              {[...data.programs]
                .sort((a, b) => {
                  const visits = JSON.parse(
                    localStorage.getItem("myanseed-admin-program-visits") ||
                      "{}",
                  );
                  return (visits[b.id] || 0) - (visits[a.id] || 0);
                })
                .slice(0, 5)
                .map((program) => (
                  <button key={program.id} onClick={() => openProgram(program)}>
                    <i className="outline" />
                    <span>
                      <b>{program.title}</b>
                      <small>{program.status}</small>
                    </span>
                    ›
                  </button>
                ))}
              {!data.programs.length && <Empty title="No programs" />}
            </div>
          </>
        ) : (
          <div className="table">
            {data.sessions.length ? (
              <SessionRows rows={data.sessions.slice(0, 2)} />
            ) : (
              <Empty
                title="No sessions yet"
                text="Your upcoming sessions will appear here once they are assigned."
              />
            )}
          </div>
        )}
      </section>
    </>
  );
}
function Programs({
  data,
  set,
  notice,
  selected,
  group,
  tab,
  navigate,
  missing,
  newProgramRequested,
  clearNewProgramRequest,
}) {
  const [editing, setEditing] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [cover, setCover] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    status: "published",
  });
  const open = (program) => {
    setEditing(program || { id: null });
    setCover(null);
    setForm({
      title: program?.title || "",
      description: program?.description || "",
      status: (program?.status || "Draft").toLowerCase(),
    });
  };
  useEffect(() => {
    if (newProgramRequested) {
      open();
      clearNewProgramRequest();
    }
  }, [newProgramRequested]);
  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const payload = form;
    const response = await fetch(
      editing.id ? `/api/programs/${editing.id}` : "/api/programs",
      {
        method: editing.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const body = await response.json();
    if (!response.ok) {
      setSaving(false);
      return notice(body.error || "Could not save");
    }
    let view = {
      ...body,
      meta: body.seat_limit ? `${body.seat_limit} seats` : "No limit",
      status: body.status[0].toUpperCase() + body.status.slice(1),
    };
    if (cover && view.id) {
      const upload = await fetch(`/api/programs/${view.id}/cover`, {
        method: "POST",
        headers: { "Content-Type": cover.type },
        body: cover,
      });
      if (upload.ok)
        view = {
          ...view,
          cover_file_key: (await upload.json()).cover_file_key,
        };
    }
    set({
      ...data,
      programs: editing.id
        ? data.programs.map((item) => (item.id === editing.id ? view : item))
        : [view, ...data.programs],
    });
    setEditing(null);
    setSaving(false);
    notice("Saved");
  };
  const remove = async (removeRelated = false) => {
    const response = await fetch(
      `/api/programs/${editing.id}${removeRelated ? "?removeRelated=true" : ""}`,
      {
        method: "DELETE",
      },
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 409)
        return setDeleteError(body.error || "Could not delete program");
      return notice(body.error || "Could not delete program");
    }
    set({
      ...data,
      programs: data.programs.filter((item) => item.id !== editing.id),
    });
    setEditing(null);
    setDeleteConfirm(false);
    navigate();
    notice("Program deleted");
  };
  return (
    <>
      {tab === "menu" && (
        <div
          className="program-heading"
          style={
            selected?.cover_file_key
              ? {
                  backgroundImage: `linear-gradient(90deg, rgba(250, 255, 250, 0.98) 0%, rgba(250, 255, 250, 0.9) 42%, rgba(250, 255, 250, 0.64) 76%, rgba(250, 255, 250, 0.52) 100%), url("/api/programs/${selected.id}/cover")`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          <h2>
            {selected?.title || (missing ? "Program unavailable" : "Programs")}
          </h2>
          <div>
            {selected && (
              <button className="button" onClick={() => open(selected)}>
                Edit program
              </button>
            )}
          </div>
        </div>
      )}
      {selected && (
        <ProgramAdmin
          key={selected.id}
          program={selected}
          data={data}
          set={set}
          notice={notice}
          tab={tab}
          group={group}
          setTab={(task) => navigate(selected.id, task)}
        />
      )}
      {!selected && !missing && tab === "menu" && !data.programs.length && (
        <Empty
          title="No programs yet"
          text="Create your first program to start organizing applications, sessions, and learning materials."
          actionLabel="Create program"
          onAction={() => open()}
        />
      )}
      {!selected && missing && tab === "menu" && (
        <Empty
          title="Program unavailable"
          text="This program may have been removed or is no longer available to your account."
          actionLabel="View programs"
          onAction={() => navigate()}
        />
      )}

      {editing && (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={save}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setEditing(null)}
              aria-label="Close"
            >
              <X size={16} />
            </button>
            <h3>{editing.id ? "Edit program" : "New program"}</h3>
            <label>
              Title
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label>
              Description
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <label>
              Preview image
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setCover(e.target.files?.[0] || null)}
              />
            </label>
            <fieldset className="program-status-lever">
              <legend>Program stage</legend>
              <div role="radiogroup" aria-label="Program stage">
                {["archived", "draft", "published"].map((status) => (
                  <button
                    type="button"
                    key={status}
                    role="radio"
                    aria-checked={form.status === status}
                    className={form.status === status ? "active" : ""}
                    onClick={() => setForm({ ...form, status })}
                  >
                    {status[0].toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="modal-actions">
              <button className="button primary" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
              {editing.id && (
                <button
                  type="button"
                  className="button danger-button"
                  onClick={() => {
                    setDeleteError("");
                    setDeleteConfirm(true);
                  }}
                >
                  Delete program
                </button>
              )}
            </div>
          </form>
          {deleteConfirm && (
            <div className="modal-backdrop modal-backdrop-nested">
              <div className="modal-card confirm-delete">
                <h3>Delete program?</h3>
                <p>This permanently removes {editing.title} and its records.</p>
                {deleteError && <p className="delete-warning">{deleteError}</p>}
                <div className="modal-actions">
                  <button
                    className="button danger-button"
                    onClick={() => remove()}
                  >
                    Delete
                  </button>
                  {deleteError && (
                    <button
                      className="button danger-button"
                      onClick={() => remove(true)}
                    >
                      Delete related records and program
                    </button>
                  )}
                  <button
                    className="button"
                    onClick={() => setDeleteConfirm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
function AdminTrainerCreateCard({ notice }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    organization: "",
  });
  const submit = async (event) => {
    event.preventDefault();
    const response = await fetch("/api/admin/trainers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return notice(body.error || "Could not create trainer.");
    setForm({ name: "", email: "", password: "", phone: "", organization: "" });
    setOpen(false);
    notice("Trainer created.");
  };
  return (
    <section className="admin-action-card">
      <div>
        <h3>Add a trainer</h3>
        <p>Create a trainer account for program assignments.</p>
      </div>
      <button
        className="button primary"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Close" : "New trainer"}
      </button>
      {open && (
        <form className="admin-action-form" onSubmit={submit}>
          {[
            ["name", "Name"],
            ["email", "Email"],
            ["password", "Temporary password"],
            ["phone", "Phone"],
            ["organization", "Organization"],
          ].map(([name, label]) => (
            <label key={name}>
              {label}
              <input
                required
                type={name === "email" ? "email" : "text"}
                value={form[name]}
                onChange={(event) =>
                  setForm({ ...form, [name]: event.target.value })
                }
              />
            </label>
          ))}
          <button className="button primary">Create trainer</button>
        </form>
      )}
    </section>
  );
}
function Applications({ data, set, notice, apiOnline, role }) {
  const remove = async (application) => {
    if (!window.confirm(`Remove ${application.name} from this program?`))
      return;
    const response = await fetch(`/api/applications/${application.id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return notice(body.error || "Could not remove application.");
    }
    set({
      ...data,
      applications: data.applications.filter(
        (item) => item.id !== application.id,
      ),
    });
    notice("Removed from program.");
  };
  const decide = async (id, status) => {
    if (!apiOnline) return notice("Reconnect before accepting applications.");
    const response = await fetch(`/api/applications/${id}/decision`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status:
          status === "Approved"
            ? "approved"
            : status === "Rejected"
              ? "rejected"
              : "needs_changes",
        reason:
          status === "Approved"
            ? null
            : "Please review and update your application.",
      }),
    });
    if (!response.ok)
      return notice(
        (await response.json()).error || "Could not update application.",
      );
    set({
      ...data,
      applications: data.applications.map((a) =>
        a.id === id ? { ...a, status } : a,
      ),
    });
    notice(
      status === "Approved"
        ? "Trainee accepted."
        : status === "Rejected"
          ? "Trainee rejected."
          : "Changes requested.",
    );
  };
  return (
    <>
      <Intro title={role === "trainer" ? "Requests" : "Applications"} />
      <div className="table">
        {data.applications.length ? (
          <table>
            <thead>
              <tr>
                <th>Trainee</th>
                <th>Program</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.applications.map((a) => (
                <tr key={a.id}>
                  <td>
                    {a.name}
                    <small>{a.email}</small>
                  </td>
                  <td>{a.program}</td>
                  <td>
                    <span className="status">{a.status}</span>
                  </td>
                  <td>
                    {a.status === "Pending" && role === "admin" && (
                      <>
                        <button
                          className="button small primary"
                          onClick={() => decide(a.id, "Approved")}
                        >
                          Accept
                        </button>
                        <button
                          className="button small danger-button"
                          onClick={() => decide(a.id, "Rejected")}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      className="button small danger-button"
                      onClick={() => remove(a)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty
            title={
              role === "trainer" ? "No requests yet" : "No applications yet"
            }
            text="Applications will appear here when trainees apply to a program."
          />
        )}
      </div>
    </>
  );
}
function TraineeQrCard({ trainee, program, close }) {
  const [image, setImage] = useState("");
  const code = program.title
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 6);
  useEffect(() => {
    QRCode.toDataURL(`myanseed:trainee:${trainee.trainee_id}`, {
      width: 300,
      margin: 2,
    }).then(setImage);
  }, [trainee.trainee_id]);
  const download = () => {
    const qr = new Image();
    qr.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 760;
      canvas.height = 980;
      const context = canvas.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#111111";
      context.font = "700 34px Arial";
      context.fillText("Training Management System", 48, 62);
      context.drawImage(qr, 180, 115, 400, 400);
      context.font = "700 30px Arial";
      context.fillText(trainee.name, 48, 590);
      context.font = "22px Arial";
      context.fillText(`ID: ${trainee.public_id || "ID unavailable"}`, 48, 640);
      context.fillText(`Program code: ${code}`, 48, 690);
      context.fillText(`Program: ${program.title}`, 48, 740);
      context.strokeStyle = "#dddddd";
      context.strokeRect(24, 24, 712, 900);
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${trainee.name}-${code}-attendance-card.png`;
      link.click();
    };
    qr.src = image;
  };
  return (
    <div className="qr-overlay" onClick={close}>
      <div
        className="qr-overlay-card application-qr-card"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={close}>
          <X size={16} />
        </button>
        <h3>{trainee.name}</h3>
        {image && <img src={image} alt={`${trainee.name} attendance QR`} />}
        <p>
          {trainee.name}
          <br />
          ID: {trainee.public_id || "ID unavailable"}
          <br />
          Program code: {code}
          <br />
          Program: {program.title}
        </p>
        <button className="button primary" onClick={download}>
          Download QR
        </button>
      </div>
    </div>
  );
}
function AdminMaterials({
  program,
  assessments,
  setAssessments,
  notice,
  initialTab = "resources",
  back,
}) {
  const [tab] = useState(initialTab);
  const [review, setReview] = useState(null);
  const [responses, setResponses] = useState([]);
  const [create, setCreate] = useState(false);
  const [kind, setKind] = useState("test");
  const [menu, setMenu] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reviewTab, setReviewTab] = useState("all");
  const [reviewQuestions, setReviewQuestions] = useState([]);
  const [manualMarks, setManualMarks] = useState({});
  const [exportOpen, setExportOpen] = useState(false);
  const forms = assessments;
  const answerCounts = responses.reduce((all, row) => {
    Object.values(row.responses || {}).forEach((value) => {
      const key = String(value);
      all[key] = (all[key] || 0) + 1;
    });
    return all;
  }, {});
  const maxAnswer = Math.max(1, ...Object.values(answerCounts));
  const openReview = async (item) => {
    setReview(item);
    setReviewTab(item.kind === "exercise" ? "individual" : "all");
    const [submissionResponse, questionResponse] = await Promise.all([
      fetch(`/api/assessments/${item.id}/submissions`),
      fetch(`/api/assessments/${item.id}/questions`),
    ]);
    setResponses(submissionResponse.ok ? await submissionResponse.json() : []);
    setManualMarks({});
    setReviewQuestions(
      questionResponse.ok ? await questionResponse.json() : [],
    );
  };
  const saveMarks = async (submission) => {
    const unmarked = reviewQuestions.some(
      (question) =>
        question.type === "short_text" &&
        (manualMarks[`${submission.id}:${question.id}`] === undefined ||
          String(manualMarks[`${submission.id}:${question.id}`]).trim() ===
            "") &&
        submission.grades?.[question.id] === undefined,
    );
    if (unmarked) return notice("Mark each text answer first");
    const manualScores = Object.fromEntries(
      reviewQuestions
        .filter((question) => question.type === "short_text")
        .map((question) => [
          question.id,
          Number(
            manualMarks[`${submission.id}:${question.id}`] ??
              submission.grades?.[question.id] ??
              0,
          ),
        ]),
    );
    const response = await fetch(
      `/api/assessments/${review.id}/submissions/${submission.id}/grade`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manualScores }),
      },
    );
    const body = await response.json();
    if (!response.ok) return notice(body.error || "Could not save marks");
    setResponses((current) =>
      current.map((row) =>
        row.id === submission.id ? { ...row, ...body } : row,
      ),
    );
    notice("Marks saved");
  };
  const remove = async (item) => {
    const r = await fetch(`/api/assessments/${item.id}`, { method: "DELETE" });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) return notice(body.error || "Could not delete assessment");
    setAssessments(assessments.filter((row) => row.id !== item.id));
    setDeleteTarget(null);
    setMenu(null);
    notice("Deleted");
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    const r = await fetch(`/api/assessments/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editing.title,
        instructions: editing.instructions,
      }),
    });
    const body = await r.json();
    if (!r.ok) return notice(body.error || "Could not update assessment");
    setAssessments(assessments.map((row) => (row.id === body.id ? body : row)));
    setEditing(null);
    notice("Updated");
  };
  const changeAssessmentState = async (item, action) => {
    const response = await fetch(`/api/assessments/${item.id}/${action}`, {
      method: "POST",
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok)
      return notice(body.error || "Could not update assessment");
    setAssessments((current) =>
      current.map((row) => (row.id === item.id ? { ...row, ...body } : row)),
    );
    notice(
      action === "publish"
        ? "Assessment published"
        : action === "close"
          ? "Assessment closed"
          : "Results published",
    );
  };
  const exportRows = () => {
    const rows = [
      ["Trainee", "ID", "Responses"],
      ...responses.map((row) => [
        row.trainee,
        row.public_id,
        JSON.stringify(row.responses),
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((value) => `\"${String(value).replaceAll('\"', '\"\"')}\"`)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${review.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-responses.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    setExportOpen(false);
  };
  if (review)
    return (
      <>
        <button className="back-button" onClick={() => setReview(null)}>
          <ArrowLeft size={16} /> Back
        </button>
        <section className="assessment-review">
          <h2>{review.title}</h2>
          <div className="between">
            <p>{responses.length} responses</p>
            <button className="button" onClick={() => setExportOpen(true)}>
              Export
            </button>
          </div>
          {exportOpen && (
            <div className="modal-backdrop">
              <div className="modal-card export-card">
                <h3>Export responses</h3>
                <button className="button" onClick={exportRows}>
                  CSV
                </button>
                <button className="button" onClick={exportRows}>
                  Excel
                </button>
                <button className="button" onClick={() => setExportOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          <div className="tabs">
            <button
              className={reviewTab === "all" ? "active" : ""}
              onClick={() => setReviewTab("all")}
            >
              All
            </button>
            <button
              className={reviewTab === "individual" ? "active" : ""}
              onClick={() => setReviewTab("individual")}
            >
              Individual
            </button>
          </div>
          {reviewTab === "all" && (
            <>
              <div className="review-summary">
                <div>
                  <b>{responses.length}</b>
                  <span>Submitted</span>
                </div>
                <div>
                  <b>
                    {
                      new Set(
                        responses.map((row) => JSON.stringify(row.responses)),
                      ).size
                    }
                  </b>
                  <span>Answer patterns</span>
                </div>
              </div>
              <h3>Response summary</h3>
              <div className="question-insights">
                {reviewQuestions.map((question) => {
                  const counts = responses.reduce((all, row) => {
                    const value = String(
                      (row.responses || {})[question.id] ?? "No answer",
                    );
                    all[value] = (all[value] || 0) + 1;
                    return all;
                  }, {});
                  const max = Math.max(1, ...Object.values(counts));
                  return (
                    <article className="insight-card" key={question.id}>
                      <h4>{question.prompt}</h4>
                      {Object.entries(counts).map(([answer, count]) => (
                        <div className="response-bar" key={answer}>
                          <span>{answer}</span>
                          <i style={{ width: `${(count / max) * 100}%` }}></i>
                          <b>{count}</b>
                        </div>
                      ))}
                    </article>
                  );
                })}
              </div>
            </>
          )}
          {reviewTab === "individual" && (
            <>
              <h3>Individual responses</h3>
              {responses.length ? (
                responses.map((row) => (
                  <article className="response-row" key={row.id}>
                    <b>{row.trainee}</b>
                    <small>{row.public_id}</small>
                    {row.responses?.fileName && (
                      <a
                        className="button small"
                        href={`/api/assessments/${review.id}/submissions/${row.id}/file`}
                      >
                        Download {row.responses.fileName}
                      </a>
                    )}
                    <div className="individual-answers">
                      {reviewQuestions.map((question) => (
                        <div key={question.id}>
                          <span>{question.prompt}</span>
                          <b>
                            {String(
                              (row.responses || {})[question.id] ?? "No answer",
                            )}
                          </b>
                          {question.type === "single_choice" && (
                            <small>
                              Correct answer:{" "}
                              {question.correct_answer || "Not set"} ·{" "}
                              {question.points} marks
                            </small>
                          )}
                          {question.type === "short_text" && (
                            <label className="mark-input">
                              Mark / {question.points}
                              <input
                                type="number"
                                min="0"
                                max={question.points}
                                step="0.5"
                                value={
                                  manualMarks[`${row.id}:${question.id}`] ??
                                  row.grades?.[question.id] ??
                                  ""
                                }
                                onChange={(event) =>
                                  setManualMarks({
                                    ...manualMarks,
                                    [`${row.id}:${question.id}`]:
                                      event.target.value,
                                  })
                                }
                              />
                            </label>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="between">
                      <small>
                        {row.graded_at
                          ? `Total ${row.score} / ${row.max_score}`
                          : "Not marked"}
                      </small>
                      <button
                        className="button primary"
                        onClick={() => saveMarks(row)}
                      >
                        {row.graded_at ? "Update marks" : "Save marks"}
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <Empty title="No responses" />
              )}
            </>
          )}
          {reviewTab === "all" && responses.length === 0 && (
            <Empty title="No responses" />
          )}
        </section>
      </>
    );
  return (
    <div className="materials-workspace">
      {tab === "assessments" && back && (
        <button className="back-button" onClick={back}>
          <ArrowLeft size={16} /> Back
        </button>
      )}
      {tab === "resources" && (
        <section className="resource-panel">
          <ProgramMaterials program={program} notice={notice} />
        </section>
      )}
      {tab === "assessments" && (
        <section className="material-component">
          <div className="between">
            <h2>Assessments</h2>
            <button
              className="button primary"
              onClick={() => setCreate(!create)}
            >
              {create ? "Close" : "Create"}
            </button>
          </div>
          {create && (
            <div className="assessment-create-choice">
              <button
                onClick={() => {
                  setKind("test");
                  setCreate("form");
                }}
              >
                Test
              </button>
              <button
                onClick={() => {
                  setKind("exercise");
                  setCreate("exercise");
                }}
              >
                Exercise file
              </button>
              <button
                onClick={() => {
                  setKind("evaluation");
                  setCreate("form");
                }}
              >
                Evaluation
              </button>
              <button
                onClick={() => {
                  setKind("feedback");
                  setCreate("form");
                }}
              >
                Feedback
              </button>
            </div>
          )}
          {create === "form" && (
            <FormBuilder
              programId={program.id}
              assessments={forms.filter((item) => item.kind === kind)}
              setAssessments={setAssessments}
              notice={notice}
            />
          )}{" "}
          {create === "exercise" && (
            <FormBuilder
              programId={program.id}
              assessments={forms}
              setAssessments={setAssessments}
              notice={notice}
              initialKind="exercise"
            />
          )}{" "}
          {!create && (
            <div className="material-list">
              {forms.length ? (
                forms.map((item) => (
                  <div className="material-row" key={item.id}>
                    <span>
                      <b>{item.title}</b>
                      <small>{item.kind}</small>
                    </span>
                    <span className="row-actions">
                      <button
                        className="button small"
                        onClick={() => openReview(item)}
                      >
                        View assessment
                      </button>
                      {!item.is_published && (
                        <button
                          className="button small"
                          onClick={() => changeAssessmentState(item, "publish")}
                        >
                          Publish
                        </button>
                      )}
                      {item.is_published && !item.is_finalized && (
                        <button
                          className="button small"
                          onClick={() => changeAssessmentState(item, "close")}
                        >
                          Close
                        </button>
                      )}
                      {item.is_published && !item.results_published && (
                        <button
                          className="button small"
                          onClick={() =>
                            changeAssessmentState(item, "publish-results")
                          }
                        >
                          Publish results
                        </button>
                      )}
                      <button
                        className="dots-button"
                        aria-label={`Actions for ${item.title}`}
                        onClick={() =>
                          setMenu(menu === item.id ? null : item.id)
                        }
                      >
                        ⋯
                      </button>
                      {menu === item.id && (
                        <span className="row-menu">
                          <button
                            onClick={() => {
                              setEditing({ ...item });
                              setMenu(null);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            className="danger"
                            onClick={() => {
                              setDeleteTarget(item);
                              setMenu(null);
                            }}
                          >
                            Delete
                          </button>
                        </span>
                      )}
                    </span>
                  </div>
                ))
              ) : (
                <Empty title="No assessments" />
              )}
            </div>
          )}
          {deleteTarget && (
            <div className="modal-backdrop">
              <div className="modal-card confirm-delete">
                <h3>Delete assessment?</h3>
                <p>{deleteTarget.title} will be permanently removed.</p>
                <div className="confirm-actions">
                  <button
                    className="button"
                    onClick={() => setDeleteTarget(null)}
                  >
                    Cancel
                  </button>
                  <button
                    className="button danger-button"
                    onClick={() => remove(deleteTarget)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}
          {editing && (
            <FormBuilder
              programId={program.id}
              assessments={forms}
              setAssessments={setAssessments}
              notice={notice}
              editing={editing}
              closeEdit={() => setEditing(null)}
            />
          )}{" "}
          {editing && false && (
            <div className="modal-backdrop">
              <form className="modal-card" onSubmit={saveEdit}>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setEditing(null)}
                >
                  <X size={16} />
                </button>
                <h3>Edit assessment</h3>
                <label>
                  Title
                  <input
                    required
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({ ...editing, title: e.target.value })
                    }
                  />
                </label>
                <label>
                  Instructions
                  <textarea
                    rows="4"
                    value={editing.instructions || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, instructions: e.target.value })
                    }
                  />
                </label>
                <button className="button primary">Save</button>
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
function RegistrationReview({ item, decide, notice }) {
  const [answers, setAnswers] = useState(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    fetch(`/api/applications/${item.id}/registration-answers`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((rows) => {
        if (!controller.signal.aborted) setAnswers(rows);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [item.id, attempt]);
  async function submit(status) {
    if (status !== "Approved" && !reason.trim())
      return notice("Enter a reason for this decision.");
    setSaving(true);
    try {
      await decide(item, status, reason.trim());
    } catch {
      notice("Could not save decision. Try again.");
    } finally {
      setSaving(false);
    }
  }
  if (failed)
    return (
      <button className="button" onClick={() => retry(attempt + 1)}>
        Retry loading answers
      </button>
    );
  if (!answers) return <p role="status">Loading answers…</p>;
  return (
    <section className="registration-review">
      <h3>{item.name} · Registration</h3>
      {item.phone && <p>{item.phone}</p>}
      {item.reason && (
        <p>
          <b>Reason for joining</b>
          {item.reason}
        </p>
      )}
      {answers.length === 0 && <p>No custom answers</p>}
      {answers.map((answer, index) => (
        <React.Fragment
          key={answer.revision_number + "-" + (answer.question_id ?? index)}
        >
          {answer.revision_number !== answers[index - 1]?.revision_number && (
            <h4>Submission {answer.revision_number}</h4>
          )}
          <p>
            <b>{answer.prompt_snapshot}</b>
            {Array.isArray(answer.answer)
              ? answer.answer.join(", ")
              : String(answer.answer ?? "—")}
          </p>
        </React.Fragment>
      ))}
      {item.status === "Pending" && (
        <fieldset disabled={saving}>
          <label>
            Reason for changes or rejection
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <button className="button primary" onClick={() => submit("Approved")}>
            Accept
          </button>
          <button className="button" onClick={() => submit("Needs changes")}>
            Request changes
          </button>
          <button
            className="button danger-button"
            onClick={() => submit("Rejected")}
          >
            Reject
          </button>
        </fieldset>
      )}
    </section>
  );
}

function ApplicationWorkspace({
  program,
  applications,
  data,
  set,
  notice,
  decide,
  setQrTrainee,
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [reviewId, setReviewId] = useState(null);
  const rows = applications.filter((item) => {
    const haystack =
      `${item.name || ""} ${item.email || ""} ${item.public_id || ""} ${item.phone || ""}`.toLowerCase();
    return (
      haystack.includes(query.toLowerCase()) &&
      (status === "all" || String(item.status).toLowerCase() === status)
    );
  });
  return (
    <section className="applicant-review">
      <div className="between">
        <div className="filter-row">
          <input
            placeholder="Search name, phone or ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label="Application status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="withdrawn">Withdrawn</option>
            <option value="needs changes">Changes requested</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <a
          className="button"
          href={`/api/programs/${program.id}/applications/export.csv`}
        >
          Export CSV
        </a>
      </div>
      <div className="table">
        <table>
          <thead>
            <tr>
              <th>Participant</th>
              <th>Organization</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((item) => (
                <React.Fragment key={item.id}>
                  <tr>
                    <td>
                      {item.name}
                      <small>
                        {item.email} · {item.public_id || ""}
                      </small>
                    </td>
                    <td>{item.organization}</td>
                    <td>
                      <span className="status">{item.status}</span>
                    </td>
                    <td>
                      <button
                        className="button small"
                        aria-expanded={reviewId === item.id}
                        onClick={() =>
                          setReviewId(reviewId === item.id ? null : item.id)
                        }
                      >
                        {reviewId === item.id ? "Close review" : "Review"}
                      </button>{" "}
                      <button
                        className="button small"
                        onClick={() => setQrTrainee(item)}
                      >
                        QR
                      </button>{" "}
                      {item.enrollment_status === "enrolled" ? (
                        <span className="status">Enrolled</span>
                      ) : (
                        item.status === "Approved" && (
                          <button
                            className="button small primary"
                            onClick={async () => {
                              const response = await fetch(
                                `/api/applications/${item.id}/enroll`,
                                { method: "POST" },
                              );
                              const body = await response.json();
                              if (response.ok)
                                set({
                                  ...data,
                                  applications: data.applications.map((a) =>
                                    a.id === item.id
                                      ? { ...a, enrollment_status: "enrolled" }
                                      : a,
                                  ),
                                });
                              notice(
                                response.ok
                                  ? "Enrolled"
                                  : body.error || "Could not enroll",
                              );
                            }}
                          >
                            Enroll
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                  {reviewId === item.id && (
                    <tr>
                      <td colSpan="4">
                        <RegistrationReview
                          key={item.submitted}
                          item={item}
                          decide={decide}
                          notice={notice}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="4">
                  <Empty
                    compact
                    title="No applications yet"
                    text="Applications for this program will appear here."
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RegistrationExperience({ programId }) {
  const [payload, setPayload] = useState(null);
  const [profile, setProfile] = useState(null);
  const [answers, setAnswers] = useState({});
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    fetch(`/api/programs/${programId}/register`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.error || "Registration unavailable");
        setPayload(body);
      })
      .catch((error) => setNotice(error.message));
    fetch("/api/profile")
      .then((response) => (response.ok ? response.json() : null))
      .then(setProfile)
      .catch(() => {});
  }, [programId]);
  const submit = async (event) => {
    event.preventDefault();
    const response = await fetch(`/api/programs/${programId}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, answers }),
    });
    const body = await response.json();
    setNotice(
      response.ok
        ? "Application submitted"
        : body.error || "Could not submit application",
    );
  };
  if (notice === "Application submitted")
    return (
      <section>
        <Intro title="Application submitted" />
        <div className="detail-card">
          Your application has been sent to the coordinator.
        </div>
      </section>
    );
  if (!payload)
    return (
      <section>
        <Intro title={notice || "Registration"} />
      </section>
    );
  return (
    <section className="registration-experience">
      <Intro title={payload.program.title} />
      <p>{payload.program.eligibility}</p>
      {payload.program.location && <small>{payload.program.location}</small>}
      <small>
        {payload.program.application_opens_at
          ? new Date(payload.program.application_opens_at).toLocaleDateString()
          : "Open"}{" "}
        –{" "}
        {payload.program.application_closes_at
          ? new Date(payload.program.application_closes_at).toLocaleDateString()
          : "No closing date"}
      </small>
      {notice && <div className="toast">{notice}</div>}
      <form onSubmit={submit}>
        {profile && (
          <div className="detail-card">
            <b>{profile.full_name}</b>
            <span>
              {profile.phone} · {profile.organization} ·{" "}
              {profile.township || ""}
            </span>
          </div>
        )}
        <h2>{payload.form.title}</h2>
        <p>{payload.form.description}</p>
        {payload.questions.map((question) => (
          <label key={question.id}>
            {question.prompt}
            {question.is_required ? " *" : ""}
            {["long_text"].includes(question.field_type) ? (
              <textarea
                required={question.is_required}
                value={answers[question.id] || ""}
                onChange={(e) =>
                  setAnswers({ ...answers, [question.id]: e.target.value })
                }
              />
            ) : ["single_choice", "dropdown"].includes(question.field_type) ? (
              <select
                required={question.is_required}
                value={answers[question.id] || ""}
                onChange={(e) =>
                  setAnswers({ ...answers, [question.id]: e.target.value })
                }
              >
                <option value="">Select</option>
                {question.options.map((option) => (
                  <option key={option.id} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : question.field_type === "multiple_choice" ? (
              <div>
                {question.options.map((option) => (
                  <label key={option.id}>
                    <input
                      type="checkbox"
                      checked={(answers[question.id] || []).includes(
                        option.value,
                      )}
                      onChange={(e) => {
                        const current = answers[question.id] || [];
                        setAnswers({
                          ...answers,
                          [question.id]: e.target.checked
                            ? [...current, option.value]
                            : current.filter((value) => value !== option.value),
                        });
                      }}
                    />{" "}
                    {option.label}
                  </label>
                ))}
              </div>
            ) : (
              <input
                type={
                  question.field_type === "number"
                    ? "number"
                    : question.field_type === "date"
                      ? "date"
                      : "text"
                }
                required={question.is_required}
                value={answers[question.id] || ""}
                onChange={(e) =>
                  setAnswers({ ...answers, [question.id]: e.target.value })
                }
              />
            )}
          </label>
        ))}
        <label>
          Reason for joining
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <button className="button primary">Submit application</button>
      </form>
    </section>
  );
}

function fieldLabel(type) {
  return type
    .replaceAll("_", " ")
    .replace(/^./, (letter) => letter.toUpperCase());
}
function RegistrationBuilder({ program, notice }) {
  const [form, setForm] = useState();
  const [startingDraft, setStartingDraft] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [title, setTitle] = useState("Registration");
  const [description, setDescription] = useState("");
  const [draft, setDraft] = useState(null);
  const [preview, setPreview] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [question, setQuestion] = useState({
    prompt: "",
    fieldType: "short_text",
    required: false,
    options: [],
  });
  const load = async () => {
    setLoadFailed(false);
    try {
      const response = await fetch(`/api/programs/${program.id}/registration`);
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error || "Could not load registration");
      setForm(body.form);
      setTitle(body.form?.title || "Registration");
      setDescription(body.form?.description || "");
      setDraft(body.version);
    } catch (error) {
      setLoadFailed(true);
      notice(error.message);
    }
  };
  useEffect(() => {
    load();
  }, [program.id]);
  const saveForm = async () => {
    const response = await fetch(`/api/programs/${program.id}/registration`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    });
    const body = await response.json();
    if (!response.ok)
      return notice(body.error || "Could not save registration");
    notice("Registration saved");
    load();
  };
  const editForm = async () => {
    setStartingDraft(true);
    try {
      const response = await fetch(
        `/api/programs/${program.id}/registration/versions`,
        { method: "POST" },
      );
      const body = await response.json();
      if (!response.ok) return notice(body.error || "Could not create draft");
      await load();
    } catch {
      notice("Could not open draft");
    } finally {
      setStartingDraft(false);
    }
  };
  const addQuestion = async (event) => {
    event.preventDefault();
    if (!draft) return notice("Save the registration first");
    const response = await fetch(
      editingQuestion
        ? `/api/registration-questions/${editingQuestion}`
        : `/api/registration-versions/${draft.id}/questions`,
      {
        method: editingQuestion ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...question,
          options: question.options
            .map((value) => value.trim())
            .filter(Boolean),
        }),
      },
    );
    const body = await response.json();
    if (!response.ok) return notice(body.error || "Could not add question");
    if (editingQuestion) load();
    else setDraft({ ...draft, questions: [...(draft.questions || []), body] });
    setEditingQuestion(null);
    setQuestion({
      prompt: "",
      fieldType: "short_text",
      required: false,
      options: [],
    });
  };
  const closeQuestionEditor = () => {
    setEditingQuestion(null);
    setQuestion({
      prompt: "",
      fieldType: "short_text",
      required: false,
      options: [],
    });
  };
  const duplicate = async (id) => {
    await fetch(`/api/registration-questions/${id}/duplicate`, {
      method: "POST",
    });
    load();
  };
  const editQuestion = (item) => {
    setEditingQuestion(item.id);
    setQuestion({
      prompt: item.prompt,
      fieldType: item.field_type,
      required: item.is_required,
      options: (item.options || []).map((option) => option.value),
    });
  };
  const remove = async (id) => {
    await fetch(`/api/registration-questions/${id}`, { method: "DELETE" });
    load();
  };
  const reorder = async (questionIds) => {
    if (!draft) return;
    await fetch(`/api/registration-versions/${draft.id}/reorder`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionIds }),
    });
    load();
  };
  const move = (index, delta) => {
    const ids = (draft?.questions || []).map((item) => item.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder(ids);
  };
  const drop = (event, targetIndex) => {
    event.preventDefault();
    const sourceId = event.dataTransfer.getData("text/plain");
    const ids = (draft?.questions || []).map((item) => item.id);
    const sourceIndex = ids.indexOf(sourceId);
    if (sourceIndex < 0 || sourceIndex === targetIndex) return;
    ids.splice(sourceIndex, 1);
    ids.splice(targetIndex, 0, sourceId);
    reorder(ids);
  };
  const publish = async () => {
    const response = await fetch(
      `/api/registration-versions/${draft.id}/publish`,
      { method: "POST" },
    );
    const body = await response.json();
    notice(
      response.ok
        ? "Registration published"
        : body.error || "Could not publish",
    );
    load();
  };
  const copyLink = async () => {
    await navigator.clipboard?.writeText(
      `${window.location.origin}/programs/${program.id}/register`,
    );
    notice("Registration link copied");
  };
  const renderQuestionEditor = () => (
    <form
      className="detail-card registration-question-editor"
      onSubmit={addQuestion}
    >
      <div className="registration-question-editor-heading">
        <div>
          <small>Registration questions</small>
          <h3>{editingQuestion ? "Edit question" : "Add a question"}</h3>
        </div>
        <span>Changes are saved to this draft.</span>
      </div>
      <label>
        Question
        <input
          required
          placeholder="Enter your question"
          value={question.prompt}
          onChange={(event) =>
            setQuestion({ ...question, prompt: event.target.value })
          }
        />
      </label>
      <label>
        Answer type
        <select
          value={question.fieldType}
          onChange={(event) =>
            setQuestion({ ...question, fieldType: event.target.value })
          }
        >
          {[
            "short_text",
            "long_text",
            "number",
            "single_choice",
            "multiple_choice",
            "dropdown",
            "date",
          ].map((type) => (
            <option key={type} value={type}>
              {fieldLabel(type)}
            </option>
          ))}
        </select>
      </label>
      {["single_choice", "multiple_choice", "dropdown"].includes(
        question.fieldType,
      ) && (
        <fieldset className="registration-option-editor">
          <legend>Answer options</legend>
          <p>Add each answer as a separate option.</p>
          {question.options.map((option, index) => (
            <div className="registration-option-row" key={index}>
              <span aria-hidden="true">{index + 1}</span>
              <input
                aria-label={`Option ${index + 1}`}
                value={option}
                placeholder={`Option ${index + 1}`}
                onChange={(event) =>
                  setQuestion({
                    ...question,
                    options: question.options.map((current, currentIndex) =>
                      currentIndex === index ? event.target.value : current,
                    ),
                  })
                }
              />
              <button
                type="button"
                className="registration-remove-option"
                aria-label={`Remove option ${index + 1}`}
                onClick={() =>
                  setQuestion({
                    ...question,
                    options: question.options.filter(
                      (_, currentIndex) => currentIndex !== index,
                    ),
                  })
                }
              >
                <X size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="button registration-add-option"
            onClick={() =>
              setQuestion({ ...question, options: [...question.options, ""] })
            }
          >
            + Add option
          </button>
        </fieldset>
      )}
      <label className="registration-required-toggle">
        <input
          type="checkbox"
          checked={question.required}
          onChange={(event) =>
            setQuestion({ ...question, required: event.target.checked })
          }
        />
        Required
      </label>
      <div className="registration-question-editor-actions">
        {editingQuestion && (
          <button
            className="button"
            type="button"
            onClick={closeQuestionEditor}
          >
            Cancel
          </button>
        )}
        <button className="button primary">
          {editingQuestion ? "Save question" : "Add question"}
        </button>
      </div>
    </form>
  );
  if (loadFailed)
    return (
      <button className="button" onClick={load}>
        Retry registration
      </button>
    );
  if (form === undefined) return <p role="status">Loading registration…</p>;
  const locked = draft && draft.status !== "draft";
  return (
    <section className="registration-builder">
      <div className="registration-tools">
        <strong>{draft ? fieldLabel(draft.status) : "Create form"}</strong>
        <div>
          {locked ? (
            <button
              className="button primary"
              disabled={startingDraft}
              onClick={editForm}
            >
              Edit form
            </button>
          ) : (
            <button className="button" onClick={() => setPreview(!preview)}>
              {preview ? "Edit" : "Preview"}
            </button>
          )}
          {form && (
            <>
              <button className="button" onClick={copyLink}>
                Copy link
              </button>
            </>
          )}
        </div>
      </div>
      {!locked && !preview && (
        <div className="registration-details">
          <label>
            Form title
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <button className="button primary" onClick={saveForm}>
            {form ? "Save details" : "Create form"}
          </button>
        </div>
      )}
      {draft && !preview && !locked && (
        <>
          <div className="registration-tools">
            <h3>Questions ({draft.questions?.length || 0})</h3>
          </div>
          <div className="list-stack">
            {(draft.questions || []).map((item, index) => (
              <React.Fragment key={item.id}>
                <article
                  className="detail-card"
                  draggable
                  onDragStart={(event) =>
                    event.dataTransfer.setData("text/plain", item.id)
                  }
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => drop(event, index)}
                >
                  <span className="drag-handle" aria-label="Drag question">
                    <MoreVertical aria-hidden="true" size={19} />
                  </span>
                  <div>
                    <b>{item.prompt}</b>
                    <small>
                      {fieldLabel(item.field_type)} ·{" "}
                      {item.is_required ? "Required" : "Optional"}
                    </small>
                  </div>
                  <div className="question-tools">
                    <button
                      className="button small"
                      onClick={() => editQuestion(item)}
                    >
                      Edit
                    </button>{" "}
                    <button
                      className="button small"
                      onClick={() => duplicate(item.id)}
                    >
                      Duplicate
                    </button>{" "}
                    <button
                      className="button small"
                      onClick={() => remove(item.id)}
                    >
                      Delete
                    </button>
                    {index > 0 && (
                      <button
                        className="button small"
                        aria-label="Move question up"
                        onClick={() => move(index, -1)}
                      >
                        ↑
                      </button>
                    )}
                    {index < draft.questions.length - 1 && (
                      <button
                        className="button small"
                        aria-label="Move question down"
                        onClick={() => move(index, 1)}
                      >
                        ↓
                      </button>
                    )}
                  </div>
                </article>
                {editingQuestion === item.id && renderQuestionEditor()}
              </React.Fragment>
            ))}
          </div>
          {!editingQuestion && renderQuestionEditor()}
          <div className="registration-publish-footer">
            <div>
              <b>Ready to publish?</b>
              <small>Publish this version when the questions are ready.</small>
            </div>
            <button
              className="button primary"
              onClick={publish}
              disabled={draft.status !== "draft"}
            >
              Publish form
            </button>
          </div>
        </>
      )}
      {(preview || locked) && (
        <div className="detail-card">
          <h3>{title}</h3>
          <p>{description}</p>
          {(draft?.questions || []).map((item) => (
            <label key={item.id}>
              {item.prompt}
              {item.is_required ? " *" : ""}
              <input disabled placeholder={fieldLabel(item.field_type)} />
            </label>
          ))}
        </div>
      )}
    </section>
  );
}

function ParticipantsWorkspace({ program, notice, onUnenroll }) {
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState("");
  const [qr, setQr] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = async () => {
    setFailed(false);
    try {
      const response = await fetch(`/api/programs/${program.id}/participants`);
      if (!response.ok) throw new Error();
      setRows(await response.json());
    } catch {
      setFailed(true);
    }
  };
  useEffect(() => {
    load();
  }, [program.id]);
  const unenroll = async (row) => {
    if (
      removing ||
      !window.confirm(
        `Unenroll ${row.name} from ${program.title}? This releases their seat and keeps their history.`,
      )
    )
      return;
    setRemoving(row.id);
    try {
      const response = await fetch(
        `/api/programs/${program.id}/participants/${row.id}`,
        { method: "DELETE" },
      );
      if (!response.ok)
        throw new Error(
          (await response.json()).error || "Could not unenroll participant",
        );
      setRows((current) => current.filter((item) => item.id !== row.id));
      onUnenroll(row.application_id);
      notice(`${row.name} unenrolled`);
    } catch (error) {
      notice(error.message);
    } finally {
      setRemoving(null);
    }
  };
  if (failed)
    return (
      <button className="button" onClick={load}>
        Retry loading roster
      </button>
    );
  if (!rows) return <p role="status">Loading roster…</p>;
  const filtered = rows.filter((row) =>
    `${row.name} ${row.public_id} ${row.phone} ${row.email} ${row.organization}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <section className="participant-roster">
      <div className="roster-tools">
        <strong>{rows.length} enrolled</strong>
        <input
          type="search"
          aria-label="Search participants"
          placeholder="Search participants"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div>
          <a
            className="button"
            href={`/api/programs/${program.id}/participants/export.csv`}
          >
            Export CSV
          </a>{" "}
          <button className="button" onClick={() => window.print()}>
            Print list
          </button>
        </div>
      </div>
      <div className="table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Participant ID</th>
              <th>Phone</th>
              <th>Organization</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length ? (
              filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    {row.name}
                    <small>{row.email}</small>
                  </td>
                  <td>{row.public_id}</td>
                  <td>{row.phone}</td>
                  <td>{row.organization || "—"}</td>
                  <td>
                    <div className="roster-actions">
                      <button
                        className="button small"
                        onClick={() => setQr({ ...row, trainee_id: row.id })}
                      >
                        Attendance QR
                      </button>
                      <button
                        className="button small"
                        disabled={!!removing}
                        onClick={() => unenroll(row)}
                      >
                        {removing === row.id ? "Removing…" : "Unenroll"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5">
                  <Empty
                    compact
                    title={
                      rows.length
                        ? "No matching participants"
                        : "No enrolled participants"
                    }
                    text={
                      rows.length
                        ? "Try another search."
                        : "Enrolled participants will appear here."
                    }
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {qr && (
        <TraineeQrCard
          trainee={qr}
          program={program}
          close={() => setQr(null)}
        />
      )}
    </section>
  );
}

function ProgramCompletion({ program, notice }) {
  const [criteria, setCriteria] = useState({
    minimum_attendance_percent: 0,
    require_pre_test: false,
    require_post_test: false,
    minimum_assessment_percent: "",
    require_evaluation: false,
    excused_counts_as_present: true,
  });
  const [participants, setParticipants] = useState([]);
  const load = async () => {
    const [criteriaResponse, completionResponse] = await Promise.all([
      fetch(`/api/programs/${program.id}/completion-criteria`),
      fetch(`/api/programs/${program.id}/completion`),
    ]);
    if (criteriaResponse.ok) setCriteria(await criteriaResponse.json());
    if (completionResponse.ok)
      setParticipants((await completionResponse.json()).participants || []);
  };
  useEffect(() => {
    load().catch(() => notice("Could not load completion"));
  }, [program.id]);
  const saveCriteria = async (event) => {
    event.preventDefault();
    const response = await fetch(
      `/api/programs/${program.id}/completion-criteria`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minimumAttendancePercent: criteria.minimum_attendance_percent,
          requirePreTest: criteria.require_pre_test,
          requirePostTest: criteria.require_post_test,
          minimumAssessmentPercent:
            criteria.minimum_assessment_percent === ""
              ? null
              : criteria.minimum_assessment_percent,
          requireEvaluation: criteria.require_evaluation,
          excusedCountsAsPresent: criteria.excused_counts_as_present,
        }),
      },
    );
    const body = await response.json();
    if (!response.ok) return notice(body.error || "Could not save criteria");
    setCriteria(body);
    notice("Completion criteria saved");
    load();
  };
  const decide = async (traineeId, state) => {
    const reason = window.prompt(
      state === "completed"
        ? "Record the completion reason"
        : "Record the incomplete reason",
    );
    if (!reason) return;
    const response = await fetch(
      `/api/programs/${program.id}/completion/${traineeId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, reason }),
      },
    );
    if (!response.ok)
      return notice(
        (await response.json()).error || "Could not update completion",
      );
    load();
  };
  const publish = async () => {
    const response = await fetch(
      `/api/programs/${program.id}/completion/publish`,
      { method: "POST" },
    );
    if (!response.ok) return notice("Could not publish completion");
    const { published } = await response.json();
    notice(
      published ? "Completion results published" : "No new results to publish",
    );
    await load();
  };
  return (
    <section className="completion-panel">
      <form className="completion-settings" onSubmit={saveCriteria}>
        <h3>Completion criteria</h3>
        <label>
          Minimum attendance %
          <input
            type="number"
            min="0"
            max="100"
            value={criteria.minimum_attendance_percent ?? 0}
            onChange={(e) =>
              setCriteria({
                ...criteria,
                minimum_attendance_percent: e.target.value,
              })
            }
          />
        </label>
        <label>
          Minimum assessment %
          <input
            type="number"
            min="0"
            max="100"
            value={criteria.minimum_assessment_percent ?? ""}
            onChange={(e) =>
              setCriteria({
                ...criteria,
                minimum_assessment_percent: e.target.value,
              })
            }
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={Boolean(criteria.require_pre_test)}
            onChange={(e) =>
              setCriteria({ ...criteria, require_pre_test: e.target.checked })
            }
          />{" "}
          Required pre-test
        </label>
        <label>
          <input
            type="checkbox"
            checked={Boolean(criteria.require_post_test)}
            onChange={(e) =>
              setCriteria({ ...criteria, require_post_test: e.target.checked })
            }
          />{" "}
          Required post-test
        </label>
        <label>
          <input
            type="checkbox"
            checked={Boolean(criteria.require_evaluation)}
            onChange={(e) =>
              setCriteria({ ...criteria, require_evaluation: e.target.checked })
            }
          />{" "}
          Required evaluation
        </label>
        <label>
          <input
            type="checkbox"
            checked={criteria.excused_counts_as_present !== false}
            onChange={(e) =>
              setCriteria({
                ...criteria,
                excused_counts_as_present: e.target.checked,
              })
            }
          />{" "}
          Count excused as attended
        </label>
        <button className="button primary">Save criteria</button>
      </form>
      <div className="roster-tools">
        <h3>Results</h3>
        <button
          className="button"
          onClick={publish}
          disabled={
            !participants.some(
              (row) =>
                !row.published &&
                ["completed", "incomplete"].includes(row.state),
            )
          }
        >
          Publish results
        </button>
      </div>
      <div className="table">
        <table>
          <thead>
            <tr>
              <th>Participant</th>
              <th>Attendance</th>
              <th>Pre</th>
              <th>Post</th>
              <th>State</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {!participants.length && (
              <tr>
                <td colSpan={6}>
                  <Empty
                    compact
                    title="No enrolled participants"
                    text="Enrolled participants will appear here."
                  />
                </td>
              </tr>
            )}
            {participants.map((row) => (
              <tr key={row.trainee_id}>
                <td>
                  {row.full_name}
                  <small>{row.public_id}</small>
                </td>
                <td>{Number(row.attendance_percent || 0).toFixed(1)}%</td>
                <td>{row.pre_submitted ? "Submitted" : "Missing"}</td>
                <td>{row.post_submitted ? "Submitted" : "Missing"}</td>
                <td>
                  {fieldLabel(row.state)}
                  {row.published && <small>Published</small>}
                </td>
                <td>
                  <button
                    className="button small"
                    onClick={() => decide(row.trainee_id, "completed")}
                  >
                    Complete
                  </button>
                  <button
                    className="button small"
                    onClick={() => decide(row.trainee_id, "incomplete")}
                  >
                    Incomplete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ProgramAdmin({ program, data, set, notice, tab, group, setTab }) {
  const [assessments, setAssessments] = useState([]);
  const [qrTrainee, setQrTrainee] = useState(null);
  const applications = React.useMemo(
    () => data.applications.filter((item) => item.program_id === program.id),
    [data.applications, program.id],
  );
  const pending = applications.filter(
    (item) => item.status === "Pending",
  ).length;
  const decide = async (item, status, reason) => {
    const response = await fetch(`/api/applications/${item.id}/decision`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status:
          status === "Approved"
            ? "approved"
            : status === "Rejected"
              ? "rejected"
              : "needs_changes",
        reason: status === "Approved" ? null : reason,
      }),
    });
    const body = await response.json();
    if (!response.ok)
      return notice(body.error || "Could not update application.");
    set({
      ...data,
      applications: data.applications.map((application) =>
        application.id === item.id ? { ...application, status } : application,
      ),
    });
    notice(
      status === "Approved"
        ? "Trainee accepted."
        : status === "Rejected"
          ? "Trainee rejected."
          : "Changes requested.",
    );
  };
  useEffect(() => {
    if (tab !== "assessments") return;
    fetch(`/api/programs/${program.id}/assessments`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setAssessments)
      .catch(() => notice("Could not load assessments"));
  }, [program.id, tab]);
  if (tab === "menu")
    return (
      <div className="admin-program-menu">
        {programGroups.map(([name, Icon, items]) => (
          <section key={name}>
            <button
              className="workflow-open"
              onClick={() => setTab(items[0][0])}
            >
              <span className="workflow-art">
                <Icon size={58} strokeWidth={1.5} />
              </span>
              <span className="workflow-name">{name}</span>
              {name === "Applications" && <small>{pending} pending</small>}
            </button>
            <div>
              {items.map(([id, label]) => (
                <button key={id} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  return (
    <>
      <button className="back-button" onClick={() => setTab()}>
        <ArrowLeft size={16} /> Back
      </button>
      <h2 className="workflow-title">{group[0]}</h2>
      {group[2].length > 1 && (
        <nav className="workflow-tabs" aria-label={group[0]}>
          {group[2].map(([id, label]) => (
            <button
              key={id}
              aria-pressed={id === tab}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      {tab === "trainers" && <AdminTrainerCreateCard notice={notice} />}
      {tab === "applications" && (
        <ApplicationWorkspace
          program={program}
          applications={applications}
          data={data}
          set={set}
          notice={notice}
          decide={decide}
          setQrTrainee={setQrTrainee}
        />
      )}
      {tab === "registration" && (
        <RegistrationBuilder program={program} notice={notice} />
      )}
      {tab === "participants" && (
        <ParticipantsWorkspace
          program={program}
          notice={notice}
          onUnenroll={(id) =>
            set({
              ...data,
              applications: data.applications.map((a) =>
                a.id === id
                  ? {
                      ...a,
                      status: "Withdrawn",
                      enrollment_status: "cancelled",
                    }
                  : a,
              ),
            })
          }
        />
      )}
      {tab === "sessions" && (
        <ProgramSessions program={program} data={data} notice={notice} />
      )}{" "}
      {tab === "trainers" && (
        <ProgramTrainers program={program} notice={notice} />
      )}
      {tab === "resources" && (
        <AdminMaterials
          program={program}
          assessments={assessments}
          setAssessments={setAssessments}
          notice={notice}
          initialTab="resources"
        />
      )}{" "}
      {tab === "assessments" && (
        <AdminMaterials
          program={program}
          assessments={assessments}
          setAssessments={setAssessments}
          notice={notice}
          initialTab="assessments"
        />
      )}{" "}
      {tab === "attendance" && (
        <ProgramAttendance program={program} notice={notice} />
      )}{" "}
      {tab === "completion" && (
        <ProgramCompletion program={program} notice={notice} />
      )}{" "}
      {qrTrainee && (
        <TraineeQrCard
          trainee={qrTrainee}
          program={program}
          close={() => setQrTrainee(null)}
        />
      )}
    </>
  );
}
function ProgramTrainers({ program, notice }) {
  const [trainers, setTrainers] = useState([]);
  const [assigned, setAssigned] = useState([]);
  useEffect(() => {
    Promise.all([
      fetch("/api/admin/trainers").then((r) => r.json()),
      fetch(`/api/programs/${program.id}/trainers`).then((r) => r.json()),
    ])
      .then(([all, current]) => {
        setTrainers(Array.isArray(all) ? all : []);
        setAssigned(Array.isArray(current) ? current : []);
      })
      .catch(() => notice("Could not load trainers"));
  }, [program.id]);
  const assign = async (e) => {
    const response = await fetch(`/api/programs/${program.id}/trainers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trainerId: e.target.value }),
    });
    if (!response.ok) return notice("Could not assign trainer");
    const item = trainers.find(
      (trainer) => String(trainer.id) === e.target.value,
    );
    if (item) setAssigned([...assigned, item]);
    e.target.value = "";
    notice("Trainer assigned");
  };
  return (
    <>
      <select className="trainer-select" defaultValue="" onChange={assign}>
        <option value="">Assign trainer</option>
        {trainers
          .filter((trainer) => !assigned.some((item) => item.id === trainer.id))
          .map((trainer) => (
            <option value={trainer.id} key={trainer.id}>
              {trainer.name}
            </option>
          ))}
      </select>
      <div className="material-list">
        {assigned.length ? (
          assigned.map((trainer) => (
            <div className="material-row" key={trainer.id}>
              <span>{trainer.name}</span>
              <small>{trainer.email}</small>
            </div>
          ))
        ) : (
          <Empty title="No trainers assigned" />
        )}
      </div>
    </>
  );
}
function ProgramSessions({ program, data, notice }) {
  const [sessions, setSessions] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({
    title: "",
    startsAt: "",
    endsAt: "",
    location: "",
    description: "",
    trainerIds: [],
  });
  const load = async () => {
    const [sessionResponse, trainerResponse] = await Promise.all([
      fetch(`/api/programs/${program.id}/sessions`),
      fetch(`/api/programs/${program.id}/trainers`).catch(() => null),
    ]);
    if (!sessionResponse.ok) throw new Error("Could not load sessions");
    const sessionRows = await sessionResponse.json();
    setSessions(sessionRows);
    setTrainers(
      trainerResponse?.ok
        ? (await trainerResponse.json()).filter((trainer) => trainer.is_active)
        : [],
    );
  };
  useEffect(() => {
    load().catch(() =>
      setSessions(
        data.sessions.filter((item) => item.program === program.title),
      ),
    );
  }, [program.id]);
  const drop = async (target) => {
    if (!dragging || dragging === target) return;
    const next = [...sessions];
    const from = next.findIndex((item) => item.id === dragging);
    const to = next.findIndex((item) => item.id === target);
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setSessions(next);
    setDragging(null);
    const response = await fetch(`/api/programs/${program.id}/sessions/order`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionIds: next.map((item) => item.id) }),
    });
    if (!response.ok) notice("Could not save session order");
  };
  const create = async (event) => {
    event.preventDefault();
    const response = await fetch(`/api/programs/${program.id}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return notice(body.error || "Could not create session");
    setDraft({
      title: "",
      startsAt: "",
      endsAt: "",
      location: "",
      description: "",
      trainerIds: [],
    });
    setCreating(false);
    notice("Session created");
    load();
  };
  const localDateTime = (value) => {
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };
  const beginEdit = (session) => {
    setEditing({
      id: session.id,
      title: session.title || "",
      startsAt: localDateTime(session.starts_at),
      endsAt: localDateTime(session.ends_at),
      location: session.location || "",
      description: session.description || "",
      trainerIds: session.trainer_ids || [],
    });
  };
  const saveSession = async (event) => {
    event.preventDefault();
    if (!editing) return;
    const response = await fetch(`/api/sessions/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editing.title,
        startsAt: new Date(editing.startsAt).toISOString(),
        endsAt: new Date(editing.endsAt).toISOString(),
        location: editing.location,
        description: editing.description,
        trainerIds: editing.trainerIds,
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return notice(body.error || "Could not save session");
    setEditing(null);
    notice("Session updated");
    load().catch(() => notice("Session updated, but the list did not refresh"));
  };
  const trainerPicker = (value, onChange, label) => (
    <fieldset className="session-trainer-picker">
      <legend>{label}</legend>
      {trainers.length ? (
        trainers.map((trainer) => (
          <label key={trainer.id}>
            <input
              type="checkbox"
              checked={value.includes(trainer.id)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...value, trainer.id]
                    : value.filter((id) => id !== trainer.id),
                )
              }
            />
            {trainer.name}
          </label>
        ))
      ) : (
        <small>
          Assign trainers to this program before assigning them to sessions.
        </small>
      )}
    </fieldset>
  );
  const updateStatus = async (session, status) => {
    const response = await fetch(`/api/sessions/${session.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return notice(body.error || "Could not update session");
    notice("Session updated");
    load();
  };
  return (
    <>
      <div className="screen-actions">
        <button
          className="button primary"
          onClick={() => setCreating((value) => !value)}
        >
          {creating ? "Cancel" : "New session"}
        </button>
      </div>
      {creating && (
        <form className="detail-card profile-form" onSubmit={create}>
          <label>
            Session title
            <input
              required
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
            />
          </label>
          <label>
            Starts
            <input
              required
              type="datetime-local"
              value={draft.startsAt}
              onChange={(event) =>
                setDraft({ ...draft, startsAt: event.target.value })
              }
            />
          </label>
          <label>
            Ends
            <input
              required
              type="datetime-local"
              value={draft.endsAt}
              onChange={(event) =>
                setDraft({ ...draft, endsAt: event.target.value })
              }
            />
          </label>
          <label>
            Location
            <input
              required
              value={draft.location}
              onChange={(event) =>
                setDraft({ ...draft, location: event.target.value })
              }
            />
          </label>
          <label>
            Description
            <textarea
              value={draft.description}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value })
              }
            />
          </label>
          {trainerPicker(
            draft.trainerIds,
            (trainerIds) => setDraft({ ...draft, trainerIds }),
            "Assign trainers",
          )}
          <button className="button primary">Create session</button>
        </form>
      )}
      <div className="session-card-list">
        {sessions.length ? (
          sessions.map((session) => (
            <article
              className="session-card"
              draggable
              key={session.id}
              onDragStart={() => setDragging(session.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => drop(session.id)}
            >
              <span
                className="drag-handle session-drag-handle"
                aria-label="Drag to reorder"
              >
                ⋮
              </span>
              <div>
                <h3>{session.title}</h3>
                <p>
                  {new Date(session.starts_at).toLocaleString()} ·{" "}
                  {session.location}
                </p>
                <small>
                  {session.trainer_names?.length
                    ? `Trainers: ${session.trainer_names.join(", ")}`
                    : "No trainers assigned"}
                </small>
              </div>
              <button
                className="button small"
                onClick={() => beginEdit(session)}
              >
                Edit session
              </button>
              <select
                className="status"
                value={session.status || "scheduled"}
                onChange={(event) => updateStatus(session, event.target.value)}
                aria-label={`Status for ${session.title}`}
              >
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              {editing?.id === session.id && (
                <form
                  className="session-edit-form"
                  onSubmit={saveSession}
                  onClick={(event) => event.stopPropagation()}
                >
                  <label>
                    Session title
                    <input
                      required
                      value={editing.title}
                      onChange={(event) =>
                        setEditing({ ...editing, title: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Starts
                    <input
                      required
                      type="datetime-local"
                      value={editing.startsAt}
                      onChange={(event) =>
                        setEditing({ ...editing, startsAt: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Ends
                    <input
                      required
                      type="datetime-local"
                      value={editing.endsAt}
                      onChange={(event) =>
                        setEditing({ ...editing, endsAt: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Location
                    <input
                      value={editing.location}
                      onChange={(event) =>
                        setEditing({ ...editing, location: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      value={editing.description}
                      onChange={(event) =>
                        setEditing({
                          ...editing,
                          description: event.target.value,
                        })
                      }
                    />
                  </label>
                  {trainerPicker(
                    editing.trainerIds,
                    (trainerIds) => setEditing({ ...editing, trainerIds }),
                    "Assigned trainers",
                  )}
                  <div className="screen-actions">
                    <button className="button primary">Save session</button>
                    <button
                      className="button"
                      type="button"
                      onClick={() => setEditing(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))
        ) : (
          <Empty title="No sessions" />
        )}
      </div>
    </>
  );
}
function Sessions({ data, notice }) {
  return (
    <>
      <Intro
        title="Sessions"
        text="Coordinate dated sessions, trainers, locations, and attendance."
        action={
          <button
            className="button primary"
            onClick={() =>
              notice(
                "Session editor will connect to PostgreSQL in the next slice.",
              )
            }
          >
            New session
          </button>
        }
      />
      {data.sessions.length > 0 && (
        <div className="live">
          <div>
            <small>LIVE CHECK-IN</small>
            <h3>Introduction and goals</h3>
            <p>Community Seed Leadership · 03 Dec 2026 · Training room A</p>
          </div>
          <button
            className="button"
            onClick={() =>
              notice("QR display is planned for the local session service.")
            }
          >
            Display QR
          </button>
        </div>
      )}
      <div className="table">
        {data.sessions.length ? (
          <SessionRows rows={data.sessions} />
        ) : (
          <Empty
            title="No sessions yet"
            text="Create a session to add dates, trainers, and attendance details."
          />
        )}
      </div>
    </>
  );
}
function SessionRows({ rows }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Session</th>
          <th>Date and time</th>
          <th>Location</th>
          <th>Trainer(s)</th>
          <th>Attendance</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <tr key={s.id}>
            <td>
              <b>{s.title}</b>
              <small>{s.program}</small>
            </td>
            <td>
              {s.date}
              <small>{s.time}</small>
            </td>
            <td>{s.location}</td>
            <td>{s.trainers}</td>
            <td>
              <span className="status">{s.attendance}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
function Table({ title, description, rows }) {
  return (
    <>
      <Intro title={title} text={description} />
      <div className="table">
        <SessionRows rows={rows} />
      </div>
    </>
  );
}
function MyPrograms({ data, initialId, notice }) {
  const [selectedId, setSelectedId] = useState(initialId);
  const applied = data.programs
    .map((program) => ({
      program,
      application: data.applications.find(
        (application) => application.program_id === program.id,
      ),
    }))
    .filter(
      (item) =>
        item.application &&
        ["approved", "accepted", "enrolled"].includes(
          String(item.application.status || "").toLowerCase(),
        ),
    );
  const selected = applied.find(
    ({ program, application }) =>
      program.id === selectedId &&
      ["Approved", "Accepted", "Enrolled"].includes(application.status),
  )?.program;
  return (
    <>
      {selected ? (
        <ProgramTabs
          program={selected}
          data={data}
          notice={notice}
          back={() => setSelectedId(null)}
        />
      ) : (
        <>
          <Intro title="My programs" />
          {applied.length ? (
            <div className="cards">
              {applied.map(({ program, application }) => {
                const approved = ["approved", "accepted", "enrolled"].includes(
                  String(application.status || "").toLowerCase(),
                );
                const canOpen = approved;
                const label = application.status;
                return (
                  <article className="program-card" key={program.id}>
                    <div className="program-card-image">
                      {program.cover_file_key ? (
                        <img src={`/api/programs/${program.id}/cover`} alt="" />
                      ) : (
                        <span>{program.title[0]}</span>
                      )}
                      <span className="program-card-status">{label}</span>
                    </div>
                    <div>
                      <h3>{program.title}</h3>
                      <p>{program.description}</p>
                      {canOpen && (
                        <button
                          className="button"
                          onClick={() => setSelectedId(program.id)}
                        >
                          Open
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty title="No programs" />
          )}
        </>
      )}
    </>
  );
}
function TraineeResults({ program }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    fetch(`/api/my/programs/${program.id}/results`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setResult)
      .catch(() => setResult(null));
  }, [program.id]);
  if (!result) return <Empty title="Results are not available" />;
  const percentage = (row) =>
    row.max_score
      ? `${((Number(row.score) / Number(row.max_score)) * 100).toFixed(1)}%`
      : "—";
  return (
    <section>
      <h2>Results</h2>
      <div className="detail-card">
        <b>{result.program}</b>
        <span>
          Attendance: {result.attendance.attended || 0} /{" "}
          {result.attendance.sessions || 0} completed sessions
        </span>
        <span>Completion: {result.completion.state}</span>
        {result.completion.completed_at && (
          <span>
            Completed:{" "}
            {new Date(result.completion.completed_at).toLocaleDateString()}
          </span>
        )}
      </div>
      <div className="list-stack">
        {result.assessments.map((assessment) => (
          <article className="detail-card" key={assessment.id}>
            <b>{assessment.title}</b>
            <span>{assessment.purpose}</span>
            <strong>
              {assessment.score} / {assessment.max_score} (
              {percentage(assessment)})
            </strong>
          </article>
        ))}
      </div>
    </section>
  );
}

function ProgramTabs({ program, data, notice }) {
  const [tab, setTab] = useState("menu");
  const [sessions, setSessions] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [trainers, setTrainers] = useState([]);
  useEffect(() => {
    fetch(`/api/programs/${program.id}/trainers`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setTrainers)
      .catch(() => setTrainers([]));
    fetch(`/api/my/sessions?programId=${program.id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setSessions)
      .catch(() =>
        setSessions(
          data.sessions.filter((session) => session.program === program.title),
        ),
      );
    fetch(`/api/programs/${program.id}/materials`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setMaterials)
      .catch(() => setMaterials([]));
    fetch(`/api/programs/${program.id}/assessments`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setAssessments)
      .catch(() => setAssessments([]));
  }, [program.id]);
  const schedule = sessions.map((session) => ({
    ...session,
    date: new Date(session.starts_at).toLocaleDateString(),
    time: `${new Date(session.starts_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}–${new Date(session.ends_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
    trainers: "Assigned",
    attendance:
      session.attendance ||
      (session.status === "present" ? "Attended" : "Not recorded"),
  }));
  return (
    <>
      {tab === "menu" ? (
        <div className="program-menu">
          <button onClick={() => setTab("overview")}>Overview</button>
          <button onClick={() => setTab("sessions")}>Sessions</button>
          <button onClick={() => setTab("resources")}>Resources</button>
          <button onClick={() => setTab("assessments")}>Assessments</button>
          <button onClick={() => setTab("results")}>Results</button>
        </div>
      ) : (
        <>
          <button className="back-button" onClick={() => setTab("menu")}>
            <ArrowLeft size={16} /> Back
          </button>
          {tab === "overview" && (
            <div className="detail-card">
              <h3>{program.title}</h3>
              <p>{program.description}</p>
              <h4>Trainers</h4>
              {trainers.length ? (
                <p>{trainers.map((trainer) => trainer.name).join(", ")}</p>
              ) : (
                <p>No trainers assigned</p>
              )}
              <h4>Assessment results</h4>
              {assessments.some((assessment) => assessment.graded) ? (
                <p>
                  Total marks:{" "}
                  {assessments
                    .filter((assessment) => assessment.graded)
                    .reduce(
                      (sum, assessment) => sum + Number(assessment.score || 0),
                      0,
                    )}{" "}
                  /{" "}
                  {assessments
                    .filter((assessment) => assessment.graded)
                    .reduce(
                      (sum, assessment) =>
                        sum + Number(assessment.max_score || 0),
                      0,
                    )}
                </p>
              ) : (
                <p>No marked assessments</p>
              )}
            </div>
          )}
          {tab === "sessions" && (
            <div className="table">
              {schedule.length ? (
                <SessionRows rows={schedule} />
              ) : (
                <Empty title="No sessions" />
              )}
            </div>
          )}
          {tab === "resources" && (
            <MaterialsTabs
              program={program}
              materials={materials}
              assessments={assessments}
              mode="resources"
            />
          )}{" "}
          {tab === "assessments" && (
            <MaterialsTabs
              program={program}
              materials={materials}
              assessments={assessments}
              mode="assessments"
            />
          )}
          {tab === "results" && <TraineeResults program={program} />}
        </>
      )}
    </>
  );
}
const MYANMAR_LOCATIONS = {
  Yangon: ["Bahan", "Hlaing", "Kamayut", "Mayangone", "Sanchaung", "Tamwe"],
  Mandalay: [
    "Aungmyaythazan",
    "Chanayethazan",
    "Chanmyathazi",
    "Maha Aungmyay",
    "Pyigyidagun",
  ],
  Naypyidaw: ["Dekkhinathiri", "Ottarathiri", "Pobbathiri", "Zabuthiri"],
  Mawlamyine: ["Chanmyathazi", "Mawlamyine", "Myaingthayar"],
};

function Profile({ account, role }) {
  const [form, setForm] = useState({
    name: "",
    email: account.email,
    phone: "",
    organization: "",
    city: "",
    township: "",
  });
  const [notice, setNotice] = useState("");
  const [resetRequested, setResetRequested] = useState(false);
  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((profile) =>
        setForm({
          name: profile.full_name || "",
          email: profile.email || account.email,
          phone: profile.phone || "",
          organization: profile.organization || "",
          city: profile.city || "",
          township: profile.township || "",
        }),
      )
      .catch(() => setNotice("Profile unavailable"));
    fetch("/api/password-reset-requests/mine")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((body) => setResetRequested(Boolean(body.pending)))
      .catch(() => setResetRequested(false));
  }, [account.email]);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        phone: form.phone,
        organization: form.organization,
        city: form.city,
        township: form.township,
      }),
    });
    const body = await response.json();
    setNotice(response.ok ? "Saved" : body.error || "Could not save");
  };
  const requestReset = async () => {
    const response = await fetch("/api/password-reset-requests", {
      method: "POST",
    });
    const body = await response.json();
    if (response.ok || response.status === 409) {
      setResetRequested(true);
      setNotice("Password reset request sent to admin");
    } else setNotice(body.error || "Could not send request");
  };
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.reload();
  };
  return (
    <div className="profile-page">
      <Intro title="Profile" />
      <div className="detail-card account-id-card">
        <b>{account.public_id || "ID pending"}</b>
      </div>
      {role === "trainee" && <ProfileQrs account={account} />}
      {notice && <div className="toast profile-toast">{notice}</div>}
      <form className="profile-form" onSubmit={save}>
        <label>
          Name
          <input name="name" required value={form.name} onChange={update} />
        </label>
        <label>
          Email
          <input name="email" value={form.email} readOnly />
        </label>
        <label>
          Phone
          <input name="phone" required value={form.phone} onChange={update} />
        </label>
        <label>
          Organization
          <input
            name="organization"
            required
            value={form.organization}
            onChange={update}
          />
        </label>
        <div className="profile-location-grid">
          <label>
            City
            <select name="city" required value={form.city} onChange={update}>
              <option value="">Choose city</option>
              {Object.keys(MYANMAR_LOCATIONS).map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>
          <label>
            Township
            <select
              name="township"
              required
              value={form.township}
              onChange={update}
            >
              <option value="">Choose township</option>
              {(MYANMAR_LOCATIONS[form.city] || []).map((township) => (
                <option key={township} value={township}>
                  {township}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="button primary">Save</button>
        <button
          type="button"
          className={`button reset-request-button${resetRequested ? " requested" : ""}`}
          onClick={requestReset}
          disabled={resetRequested}
        >
          {resetRequested
            ? "Password reset requested"
            : "Request password reset"}
        </button>
        <button type="button" className="button" onClick={logout}>
          Log out
        </button>
      </form>
    </div>
  );
}
function AdminSettings({ notice }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const save = async (event) => {
    event.preventDefault();
    const response = await fetch("/api/admin/settings/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const body = await response.json();
    if (!response.ok) return notice(body.error || "Could not reset password");
    setCurrentPassword("");
    setNewPassword("");
    notice("Password updated");
  };
  return (
    <>
      <Intro title="Settings" />
      <form className="profile-form" onSubmit={save}>
        <h3>Reset password</h3>
        <label>
          Current password
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </label>
        <label>
          New password
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </label>
        <button className="button primary">Update password</button>
      </form>
    </>
  );
}
function Reports({ data }) {
  const [programId, setProgramId] = useState(data.programs[0]?.id || "");
  const [tab, setTab] = useState("activity");
  const [assessmentResults, setAssessmentResults] = useState({
    submissions: [],
    trainees: [],
    assessments: [],
  });
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState("");
  const program = data.programs.find(
    (item) => String(item.id) === String(programId),
  );
  useEffect(() => {
    if (!programId) {
      setAssessmentResults({
        submissions: [],
        trainees: [],
        assessments: [],
      });
      return;
    }
    let active = true;
    setResultsLoading(true);
    setResultsError("");
    fetch(`/api/admin/programs/${programId}/assessment-results`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.error || "Could not load results");
        if (active)
          setAssessmentResults({
            submissions: Array.isArray(body.submissions)
              ? body.submissions
              : [],
            trainees: Array.isArray(body.trainees) ? body.trainees : [],
            assessments: Array.isArray(body.assessments)
              ? body.assessments
              : [],
          });
      })
      .catch((error) => {
        if (active) {
          setAssessmentResults({
            submissions: [],
            trainees: [],
            assessments: [],
          });
          setResultsError(error.message || "Could not load results");
        }
      })
      .finally(() => {
        if (active) setResultsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [programId]);
  const trainees = data.applications.filter(
    (item) =>
      !program ||
      item.program === program.title ||
      String(item.program_id) === String(program.id),
  );
  if (!data.programs.length)
    return (
      <>
        <Intro title="Reports" />
        <Empty
          title="No programs to report on"
          text="Reports will appear after a program has been created."
        />
      </>
    );
  return (
    <>
      <Intro title="Reports" />
      <div className="report-toolbar">
        <label>
          Program
          <select
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
          >
            {data.programs.map((item) => (
              <option value={item.id} key={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <div className="report-export-actions">
          <a
            className="button"
            href={`/api/programs/${programId}/applications/export.csv`}
          >
            Download CSV
          </a>
          <a
            className="button primary"
            href={`/api/programs/${programId}/applications/export.xlsx`}
          >
            Download Excel
          </a>
        </div>
      </div>
      <div className="tabs">
        <button
          className={tab === "activity" ? "active" : ""}
          onClick={() => setTab("activity")}
        >
          Activity
        </button>
        <button
          className={tab === "trainees" ? "active" : ""}
          onClick={() => setTab("trainees")}
        >
          Trainees
        </button>
        <button
          className={tab === "results" ? "active" : ""}
          onClick={() => setTab("results")}
        >
          Results
        </button>
      </div>
      {tab === "activity" && (
        <ReportDashboard program={program} applications={trainees} />
      )}
      {tab === "trainees" && (
        <div className="table">
          {trainees.length ? (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Organization</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {trainees.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.organization}</td>
                    <td>
                      <span className="status">{item.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty
              title="No applicants yet"
              text="Trainee applications for this program will appear here."
            />
          )}
        </div>
      )}
      {tab === "results" &&
        (resultsLoading ? (
          <Empty title="Loading results" />
        ) : resultsError ? (
          <Empty title={resultsError} />
        ) : (
          <AssessmentResultsReport
            applications={trainees}
            report={assessmentResults}
          />
        ))}
    </>
  );
}
function AssessmentResultsReport({ applications, report }) {
  const { submissions: results, trainees, assessments } = report;
  const gradedResults = results.filter((row) => row.graded_at != null);
  const averagePercent = gradedResults.length
    ? Math.round(
        gradedResults.reduce((sum, row) => {
          const max = Number(row.max_score || 0);
          return sum + (max > 0 ? (Number(row.score || 0) / max) * 100 : 0);
        }, 0) / gradedResults.length,
      )
    : null;
  const traineeRows = new Map(
    trainees.map((trainee) => [
      trainee.id,
      {
        id: trainee.id,
        name: trainee.trainee_name,
        publicId: trainee.public_id,
        organization: trainee.organization,
        submitted: 0,
        graded: 0,
        score: 0,
        maxScore: 0,
      },
    ]),
  );
  for (const row of results) {
    if (!traineeRows.has(row.trainee_id)) {
      traineeRows.set(row.trainee_id, {
        id: row.trainee_id,
        name: row.trainee_name,
        publicId: row.public_id,
        organization: row.organization,
        submitted: 0,
        graded: 0,
        score: 0,
        maxScore: 0,
      });
    }
    const trainee = traineeRows.get(row.trainee_id);
    trainee.submitted += 1;
    if (row.graded_at) {
      trainee.graded += 1;
      trainee.score += Number(row.score || 0);
      trainee.maxScore += Number(row.max_score || 0);
    }
  }
  return (
    <div className="assessment-results-report">
      <div className="report-grid assessment-report-summary">
        <div>
          <span>Assessments</span>
          <b>{assessments.length}</b>
        </div>
        <div>
          <span>Program trainees</span>
          <b>{traineeRows.size}</b>
        </div>
        <div>
          <span>Submissions</span>
          <b>{results.length}</b>
        </div>
        <div>
          <span>Average graded score</span>
          <b>{averagePercent == null ? "—" : `${averagePercent}%`}</b>
        </div>
      </div>
      {!results.length ? (
        <Empty title="No assessment submissions" />
      ) : (
        <div className="table assessment-results-table">
          <table>
            <thead>
              <tr>
                <th>Trainee</th>
                <th>Organization</th>
                <th>Assessments submitted</th>
                <th>Graded</th>
                <th>Results</th>
              </tr>
            </thead>
            <tbody>
              {[...traineeRows.values()].map((trainee) => (
                <tr key={trainee.id}>
                  <td>
                    <b>{trainee.name}</b>
                    <small>{trainee.publicId}</small>
                  </td>
                  <td>{trainee.organization || "—"}</td>
                  <td>
                    {trainee.submitted} / {assessments.length}
                  </td>
                  <td>
                    {trainee.graded} / {trainee.submitted}
                  </td>
                  <td>
                    {trainee.maxScore > 0
                      ? `${trainee.score} / ${trainee.maxScore}`
                      : trainee.submitted
                        ? "Awaiting marks"
                        : "No submissions"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!!applications.length && !results.length && (
        <p className="report-note">No trainee assessment submissions yet.</p>
      )}
    </div>
  );
}
function AccountQrCard({ account, close }) {
  const [image, setImage] = useState("");
  useEffect(() => {
    QRCode.toDataURL(`myanseed:trainee:${account.id}`, {
      width: 300,
      margin: 2,
    }).then(setImage);
  }, [account.id]);
  const download = () => {
    const qr = new Image();
    qr.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 820;
      const context = canvas.getContext("2d");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#111";
      context.font = "700 32px Arial";
      context.fillText("Training Management System", 40, 58);
      context.drawImage(qr, 170, 100, 380, 380);
      context.font = "700 28px Arial";
      context.fillText(account.name, 40, 560);
      context.font = "22px Arial";
      context.fillText(`ID: ${account.public_id || account.id}`, 40, 610);
      canvas.toBlob((blob) => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${account.public_id || "trainee"}-QR.png`;
        link.click();
        URL.revokeObjectURL(link.href);
      });
    };
    qr.src = image;
  };
  return (
    <div className="modal-backdrop">
      <div className="application-qr-card modal-card">
        <button className="modal-close" onClick={close}>
          <X size={16} />
        </button>
        <h3>{account.name}</h3>
        {image && <img src={image} alt="Trainee QR" />}
        <p>{account.public_id || account.id}</p>
        <button className="button primary" onClick={download}>
          Download QR
        </button>
        <button className="button" onClick={close}>
          Close
        </button>
      </div>
    </div>
  );
}
function People({ role, notice }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [show, setShow] = useState(false);
  const [rows, setRows] = useState([]);
  const [qrTrainee, setQrTrainee] = useState(null);
  const [menuRow, setMenuRow] = useState(null);
  const [trainerPrograms, setTrainerPrograms] = useState([]);
  const [assignProgram, setAssignProgram] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    organization: "",
  });
  useEffect(() => {
    fetch(`/api/admin/${role === "trainer" ? "trainers" : "trainees"}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((value) => setRows(Array.isArray(value) ? value : []));
  }, [role]);
  useEffect(() => {
    if (role !== "trainer") return;
    fetch("/api/programs")
      .then((response) => (response.ok ? response.json() : []))
      .then((value) => setTrainerPrograms(Array.isArray(value) ? value : []));
  }, [role]);
  const filtered = rows.filter(
    (row) =>
      `${row.name} ${row.email} ${row.organization}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (group === "all" || group === row.organization),
  );
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const response = await fetch("/api/admin/trainers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await response.json();
    if (!response.ok) return notice(body.error || "Could not create trainer.");
    setShow(false);
    notice("Trainer created.");
    const refreshed = await fetch("/api/admin/trainers");
    setRows(refreshed.ok ? await refreshed.json() : rows);
  };
  const resetPassword = async (row) => {
    if (
      !window.confirm(
        `Reset ${row.name}'s password to the default temporary password?`,
      )
    )
      return;
    const response = await fetch(
      `/api/admin/accounts/${row.id}/reset-password`,
      {
        method: "POST",
      },
    );
    const body = await response.json();
    if (!response.ok)
      return notice(body.error || "Could not reset account password");
    notice(`Password reset for ${row.name}. Temporary password: myanseed1234!`);
  };
  return (
    <>
      <Intro
        title={role === "trainer" ? "Trainers" : "Trainees"}
        action={
          role === "trainer" && (
            <button className="button primary" onClick={() => setShow(!show)}>
              New trainer
            </button>
          )
        }
      />
      {show && (
        <form className="inline-form trainer-create-card" onSubmit={submit}>
          <input
            name="name"
            required
            placeholder="Name"
            value={form.name}
            onChange={update}
          />
          <input
            name="email"
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={update}
          />
          <input
            name="password"
            type="password"
            required
            placeholder="Password"
            value={form.password}
            onChange={update}
          />
          <input
            name="phone"
            required
            placeholder="Phone"
            value={form.phone}
            onChange={update}
          />
          <input
            name="organization"
            required
            placeholder="Organization"
            value={form.organization}
            onChange={update}
          />
          <button className="button primary">Create</button>
        </form>
      )}
      <div className="people-tools">
        <input
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="all">All groups</option>
          {[...new Set(rows.map((row) => row.organization))].map((value) => (
            <option value={value} key={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
      <div className="table">
        {filtered.length ? (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Organization</th>
                <th>Account</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    <b>{row.name}</b>
                    <small>{row.public_id || row.email}</small>
                  </td>
                  <td>{row.organization}</td>
                  <td>
                    {role === "trainee" && (
                      <button
                        className="button small"
                        onClick={() => setQrTrainee(row)}
                      >
                        QR
                      </button>
                    )}{" "}
                    {role === "trainer" ? (
                      <span className="row-actions">
                        <span
                          className={`status ${row.is_active ? "dark" : ""}`}
                        >
                          {row.is_active ? "Active" : "Frozen"}
                        </span>
                        <button
                          className="button small"
                          onClick={() =>
                            setMenuRow(menuRow === row.id ? null : row.id)
                          }
                          aria-label={`Actions for ${row.name}`}
                        >
                          <MoreHorizontal size={17} />
                        </button>
                        {menuRow === row.id && (
                          <span className="row-action-menu trainer-profile-menu">
                            <strong>{row.name}</strong>
                            <small>{row.email}</small>
                            <small>
                              {row.organization || "No organization"}
                            </small>
                            <button
                              className="button small"
                              onClick={() => resetPassword(row)}
                            >
                              Reset password
                            </button>
                            <select
                              value={assignProgram}
                              onChange={(e) => setAssignProgram(e.target.value)}
                            >
                              <option value="">Assign to program</option>
                              {trainerPrograms.map((program) => (
                                <option key={program.id} value={program.id}>
                                  {program.title}
                                </option>
                              ))}
                            </select>
                            <button
                              className="button small"
                              disabled={!assignProgram}
                              onClick={async () => {
                                const response = await fetch(
                                  `/api/programs/${assignProgram}/trainers`,
                                  {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({ trainerId: row.id }),
                                  },
                                );
                                const body = await response
                                  .json()
                                  .catch(() => ({}));
                                notice(
                                  response.ok
                                    ? "Trainer assigned"
                                    : body.error || "Could not assign trainer",
                                );
                              }}
                            >
                              Assign
                            </button>
                            <button
                              className="button small"
                              onClick={async () => {
                                const response = await fetch(
                                  `/api/admin/trainers/${row.id}/status`,
                                  {
                                    method: "PATCH",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      active: !row.is_active,
                                    }),
                                  },
                                );
                                if (!response.ok) {
                                  const body = await response
                                    .json()
                                    .catch(() => ({}));
                                  return notice(
                                    body.error ||
                                      "Could not update trainer status",
                                  );
                                }
                                setRows(
                                  rows.map((item) =>
                                    item.id === row.id
                                      ? { ...item, is_active: !row.is_active }
                                      : item,
                                  ),
                                );
                              }}
                            >
                              {row.is_active ? "Freeze" : "Restore"}
                            </button>
                            <button
                              className="button small danger-button"
                              onClick={async () => {
                                if (!window.confirm(`Remove ${row.name}?`))
                                  return;
                                const response = await fetch(
                                  `/api/admin/trainers/${row.id}`,
                                  { method: "DELETE" },
                                );
                                if (!response.ok)
                                  return notice("Could not remove trainer");
                                setRows(
                                  rows.filter((item) => item.id !== row.id),
                                );
                              }}
                            >
                              Remove
                            </button>
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="row-actions">
                        <span className="status dark">Active</span>
                        <button
                          className="button small"
                          onClick={() =>
                            setMenuRow(menuRow === row.id ? null : row.id)
                          }
                          aria-label={`Actions for ${row.name}`}
                        >
                          <MoreHorizontal size={17} />
                        </button>
                        {menuRow === row.id && (
                          <span className="row-action-menu">
                            <button
                              className="button small"
                              onClick={() => resetPassword(row)}
                            >
                              Reset password
                            </button>
                          </span>
                        )}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty
            title={
              rows.length
                ? "No matching people"
                : `No ${role === "trainer" ? "trainers" : "trainees"} yet`
            }
            text={
              rows.length
                ? "Try another search or group."
                : "People will appear here when accounts are created."
            }
          />
        )}
      </div>
      {qrTrainee && (
        <AccountQrCard account={qrTrainee} close={() => setQrTrainee(null)} />
      )}
    </>
  );
}
function RegistrationQuestionField({ question, value, onChange }) {
  const prompt = question.prompt + (question.is_required ? " *" : "");
  if (question.field_type === "long_text") {
    return (
      <label>
        {prompt}
        <textarea
          required={question.is_required}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }
  if (["single_choice", "dropdown"].includes(question.field_type)) {
    return (
      <label>
        {prompt}
        <select
          required={question.is_required}
          value={value || ""}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Select</option>
          {(question.options || []).map((option) => (
            <option key={option.id} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (question.field_type === "multiple_choice") {
    const selectedValues = Array.isArray(value) ? value : [];
    return (
      <fieldset className="registration-checkbox-field">
        <legend>{prompt}</legend>
        {(question.options || []).map((option, index) => (
          <label key={option.id}>
            <input
              type="checkbox"
              required={
                question.is_required && index === 0 && !selectedValues.length
              }
              checked={selectedValues.includes(option.value)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selectedValues, option.value]
                    : selectedValues.filter((item) => item !== option.value),
                )
              }
            />
            {option.label}
          </label>
        ))}
      </fieldset>
    );
  }
  return (
    <label>
      {prompt}
      <input
        type={
          question.field_type === "number"
            ? "number"
            : question.field_type === "date"
              ? "date"
              : "text"
        }
        required={question.is_required}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Browse({ data, set, account, notice, go, openProgram }) {
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState("");
  const [registration, setRegistration] = useState(null);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [answers, setAnswers] = useState({});
  const [applyError, setApplyError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState(null);
  const withdraw = async (application) => {
    if (
      !window.confirm(
        "Withdraw this pending application? You can apply again later if registration is open.",
      )
    )
      return;
    setWithdrawingId(application.id);
    try {
      const response = await fetch(
        `/api/my/applications/${application.id}/withdraw`,
        { method: "POST" },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        notice(body.error || "Could not withdraw application.");
        return;
      }
      set({
        ...data,
        applications: [
          ...data.applications.filter((item) => item.id !== application.id),
          { ...application, status: "Withdrawn" },
        ],
      });
      notice("Application withdrawn.");
    } catch {
      notice(
        "Could not withdraw application. Check your connection and retry.",
      );
    } finally {
      setWithdrawingId(null);
    }
  };
  const startApplication = async (program) => {
    setSelected(program);
    setReason("");
    setAnswers({});
    setRegistration(null);
    setApplyError("");
    setRegistrationLoading(true);
    try {
      const response = await fetch(`/api/programs/${program.id}/register`);
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Could not load form");
      setRegistration(body);
    } catch (error) {
      setApplyError(error.message || "Could not load registration form.");
    } finally {
      setRegistrationLoading(false);
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!selected || !registration) return;
    setSubmitting(true);
    const response = await fetch(`/api/programs/${selected.id}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, answers }),
    });
    const body = await response.json().catch(() => ({}));
    setSubmitting(false);
    if (!response.ok) return setApplyError(body.error || "Could not apply.");
    setSelected(null);
    setReason("");
    setRegistration(null);
    setAnswers({});
    notice("Application sent.");
    window.location.reload();
  };
  return (
    <>
      <div className="explore-heading">
        <Intro title="Explore" />
      </div>
      <div className="cards">
        {data.programs
          .filter((p) => p.status === "Published")
          .map((p) => {
            const applied = data.applications.find(
              (a) => a.program_id === p.id,
            );
            const approved =
              applied &&
              ["approved", "accepted", "enrolled"].includes(
                String(applied.status || "").toLowerCase(),
              );
            const rejected = [
              "Rejected",
              "Withdrawn",
              "Needs changes",
            ].includes(applied?.status);
            const canOpen = approved;
            const label = applied?.status || p.status;
            return (
              <article className="program-card" key={p.id}>
                <div className="program-card-image">
                  {p.cover_file_key ? (
                    <img src={`/api/programs/${p.id}/cover`} alt="" />
                  ) : (
                    <span>{p.title[0]}</span>
                  )}
                  <span className="program-card-status">{label}</span>
                </div>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                  {canOpen ? (
                    <button
                      className="button"
                      onClick={() =>
                        openProgram(
                          data.programs.find(
                            (program) =>
                              String(program.id) === String(applied.program_id),
                          ) || p,
                        )
                      }
                    >
                      Open
                    </button>
                  ) : applied && !rejected ? (
                    <div className="application-pending-actions">
                      <span className="status">Pending review</span>
                      <button
                        className="button small"
                        disabled={withdrawingId === applied.id}
                        onClick={() => withdraw(applied)}
                      >
                        {withdrawingId === applied.id
                          ? "Withdrawing…"
                          : "Withdraw"}
                      </button>
                    </div>
                  ) : (
                    <button
                      className="button primary"
                      onClick={() => startApplication(p)}
                    >
                      Apply
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        {!data.programs.some((program) => program.status === "Published") && (
          <Empty
            title="No programs available"
            text="Published programs will appear here when they are open for browsing."
          />
        )}
      </div>
      {selected && (
        <div className="modal-backdrop">
          <form className="modal-card apply-modal" onSubmit={submit}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              <X size={16} />
            </button>
            <h3>Apply</h3>
            <strong>{selected.title}</strong>
            {registrationLoading ? (
              <p role="status">Loading registration form…</p>
            ) : registration ? (
              <>
                {registration.questions.map((question) => (
                  <RegistrationQuestionField
                    key={question.id}
                    question={question}
                    value={answers[question.id]}
                    onChange={(value) =>
                      setAnswers((current) => ({
                        ...current,
                        [question.id]: value,
                      }))
                    }
                  />
                ))}
                <label>
                  Reason for joining
                  <textarea
                    rows="3"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </label>
                {applyError && (
                  <p className="apply-error" role="alert">
                    {applyError}
                  </p>
                )}
                <button className="button primary" disabled={submitting}>
                  {submitting ? "Sending…" : "Send application"}
                </button>
              </>
            ) : (
              <>
                <p className="apply-error" role="alert">
                  {applyError || "Registration form could not be loaded."}
                </p>
                <button
                  type="button"
                  className="button"
                  onClick={() => startApplication(selected)}
                >
                  Retry
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
function ExerciseUpload({ assessment, onDone }) {
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setSaving(true);
    const r = await fetch(`/api/assessments/${assessment.id}/file-submission`, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": file.name,
      },
      body: file,
    });
    const body = await r.json();
    setSaving(false);
    if (!r.ok) return setMessage(body.error || "Upload failed");
    setMessage("Submitted");
    onDone?.();
  };
  if (assessment.submitted)
    return (
      <section className="exercise-upload">
        <h3>{assessment.title}</h3>
        <b className="submitted-status">Submitted</b>
      </section>
    );
  return (
    <form className="exercise-upload" onSubmit={upload}>
      <h3>{assessment.title}</h3>
      <p>{assessment.instructions}</p>
      <label>
        Choose file
        <input
          type="file"
          required
          accept=".ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.zip"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </label>
      {file && <small>Selected: {file.name}</small>}
      {message && <b className="submitted-status">{message}</b>}
      <button className="button primary" disabled={saving}>
        {saving ? "Uploading" : "Submit file"}
      </button>
    </form>
  );
}
function MaterialsTabs({ program, materials, assessments, mode = "all" }) {
  const [subtab, setSubtab] = useState(
    mode === "resources" ? "files" : mode === "assessments" ? "tests" : "files",
  );
  const [selected, setSelected] = useState(null);
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [responses, setResponses] = useState({});
  const [saving, setSaving] = useState(false);
  const [questionPage, setQuestionPage] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [result, setResult] = useState(null);
  const [completed, setCompleted] = useState([]);
  const open = async (form) => {
    setSelected(form);
    setResponses({});
    setQuestionPage(0);
    setConfirmSubmit(false);
    setResult(null);
    const response = await fetch(`/api/assessments/${form.id}/questions`);
    setQuestions(response.ok ? await response.json() : []);
  };
  const saveSubmit = async () => {
    setSaving(true);
    const response = await fetch(
      `/api/assessments/${selected.id}/submissions`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responses }),
      },
    );
    setSaving(false);
    if (!response.ok) return;
    setConfirmSubmit(false);
    setCompleted((current) => [...current, selected.id]);
    setSelected(null);
  };
  const submit = (e) => {
    e.preventDefault();
    setConfirmSubmit(true);
  };
  const forms = assessments.filter((item) =>
    subtab === "tests"
      ? ["test", "exercise"].includes(item.kind)
      : subtab === "evaluations"
        ? item.kind === "evaluation"
        : item.kind === "feedback",
  );
  const pageQuestions = questions.slice(questionPage * 3, questionPage * 3 + 3);
  const lastPage = (questionPage + 1) * 3 >= questions.length;
  return (
    <>
      {mode === "all" && (
        <div className="subtabs">
          {[
            ["files", "Files"],
            ["tests", "Tests"],
            ["evaluations", "Evaluations"],
            ["feedback", "Feedback"],
          ].map(([id, label]) => (
            <button
              className={subtab === id ? "active" : ""}
              onClick={() => setSubtab(id)}
              key={id}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {result && (
        <section className="assessment-fill-screen assessment-results">
          <button className="back-button" onClick={() => setResult(null)}>
            <ArrowLeft size={16} /> Back
          </button>
          <h2>{result.title}</h2>
          <article className="detail-card result-total">
            <span>Total marks</span>
            <strong>
              {result.score} / {result.maxScore}
            </strong>
          </article>
          {result.answers.map((answer, index) => (
            <article className="question-card result-answer" key={answer.id}>
              <small>
                Question {index + 1} · {answer.awarded} / {answer.points}
              </small>
              <h3>{answer.prompt}</h3>
              <p>
                Your answer: <b>{answer.answer || "No answer"}</b>
              </p>
              {answer.type !== "rating" && (
                <p>
                  Correct answer: <b>{answer.correctAnswer || "Not set"}</b>
                </p>
              )}
            </article>
          ))}
        </section>
      )}
      {subtab === "files" && !result && (
        <div className="material-list">
          {materials.length ? (
            materials.map((material) => (
              <div className="material-row" key={material.id}>
                <span>
                  {material.original_name}
                  <small>
                    {Math.ceil(material.size_bytes / 1024)} KB · Uploaded by{" "}
                    {material.uploaded_by || "Unknown"}
                  </small>
                </span>
                <div className="material-actions">
                  <button
                    className="button small"
                    onClick={() => setPreviewMaterial(material)}
                  >
                    Preview
                  </button>
                  <a
                    className="button small"
                    href={`/api/materials/${material.id}/download`}
                    download
                  >
                    Download
                  </a>
                </div>
              </div>
            ))
          ) : (
            <Empty title="No files" />
          )}
        </div>
      )}
      {previewMaterial && (
        <ResourcePreview
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}
      {["tests", "evaluations", "feedback"].includes(subtab) &&
        !selected &&
        !result && (
          <div className="material-list">
            {forms.length ? (
              forms.map((form) => (
                <div className="material-row" key={form.id}>
                  <span>{form.title}</span>
                  {form.graded ? (
                    <button
                      className="button small"
                      onClick={async () => {
                        const response = await fetch(
                          `/api/assessments/${form.id}/results`,
                        );
                        const body = await response.json();
                        if (response.ok)
                          setResult({ ...body, title: form.title });
                      }}
                    >
                      View results
                    </button>
                  ) : form.submitted || completed.includes(form.id) ? (
                    <small className="submitted-status">Submitted</small>
                  ) : (
                    <button className="button small" onClick={() => open(form)}>
                      {form.kind}
                    </button>
                  )}
                </div>
              ))
            ) : (
              <Empty title={`No ${subtab}`} />
            )}
          </div>
        )}
      {selected && selected.kind === "exercise" && (
        <section className="assessment-fill-screen">
          <button
            type="button"
            className="back-button"
            onClick={() => setSelected(null)}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <ExerciseUpload
            assessment={selected}
            onDone={() => {
              setCompleted((current) => [...current, selected.id]);
              setSelected({ ...selected, submitted: true });
            }}
          />
        </section>
      )}
      {selected && selected.kind !== "exercise" && (
        <section className="assessment-fill-screen">
          <button
            type="button"
            className="back-button"
            onClick={() => setSelected(null)}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <form className="assessment-fill-form" onSubmit={submit}>
            <h2>{selected.title}</h2>
            <p>{selected.instructions}</p>
            <div className="one-time-warning">
              <b>!</b>
              <span>
                This is a one-time submission. You cannot change your answers
                after completing.
              </span>
            </div>
            {questions.length ? (
              pageQuestions.map((question) => (
                <label key={question.id}>
                  {question.prompt}
                  {question.type === "single_choice" ? (
                    <select
                      required={question.is_required}
                      value={responses[question.id] || ""}
                      onChange={(e) =>
                        setResponses({
                          ...responses,
                          [question.id]: e.target.value,
                        })
                      }
                    >
                      <option value="">Select</option>
                      {(question.options || []).map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : question.type === "rating" ? (
                    <div className="rating-options">
                      {(question.options || ["1", "2", "3", "4", "5"]).map(
                        (option) => (
                          <label key={option}>
                            <input
                              type="radio"
                              name={question.id}
                              required={question.is_required}
                              value={option}
                              checked={responses[question.id] === option}
                              onChange={(e) =>
                                setResponses({
                                  ...responses,
                                  [question.id]: e.target.value,
                                })
                              }
                            />
                            {option}
                          </label>
                        ),
                      )}
                    </div>
                  ) : (
                    <textarea
                      required={question.is_required}
                      rows="3"
                      value={responses[question.id] || ""}
                      onChange={(e) =>
                        setResponses({
                          ...responses,
                          [question.id]: e.target.value,
                        })
                      }
                    />
                  )}
                </label>
              ))
            ) : (
              <p>No questions yet.</p>
            )}
            <div className="assessment-page-actions">
              {questionPage > 0 && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setQuestionPage(questionPage - 1)}
                >
                  <ArrowLeft size={16} /> Previous
                </button>
              )}
              {!lastPage && (
                <button
                  type="button"
                  className="button"
                  onClick={() => setQuestionPage(questionPage + 1)}
                >
                  Next <span aria-hidden="true">→</span>
                </button>
              )}
              {lastPage && (
                <button className="button primary" disabled={saving}>
                  {saving ? "Saving" : "Completed"}
                </button>
              )}
            </div>
          </form>
          {confirmSubmit && (
            <div className="modal-backdrop">
              <div className="modal-card">
                <h3>Submit assessment?</h3>
                <p>You cannot change your answers after submitting.</p>
                <div className="confirm-actions">
                  <button
                    className="button"
                    onClick={() => setConfirmSubmit(false)}
                  >
                    Review
                  </button>
                  <button className="button primary" onClick={saveSubmit}>
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
function ResourcePreview({ material, onClose }) {
  const filename =
    material.display_name || material.original_name || "Resource";
  const ext = filename.split(".").pop()?.toLowerCase();
  const browserPreviewable = [
    "pdf",
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
    "txt",
  ].includes(ext);
  return (
    <div className="resource-preview-backdrop" onMouseDown={onClose}>
      <section
        aria-label={`Preview ${filename}`}
        aria-modal="true"
        className="resource-preview"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="resource-preview-header">
          <div>
            <h2>{filename}</h2>
            <small>
              {material.author_name ||
                material.uploaded_by ||
                "Resource preview"}
            </small>
          </div>
          <div className="material-actions">
            <a
              className="button small"
              download
              href={`/api/materials/${material.id}/download`}
            >
              Download
            </a>
            <button
              aria-label="Close preview"
              className="button small"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </header>
        {browserPreviewable ? (
          <iframe
            className="resource-preview-frame"
            src={`/api/materials/${material.id}/preview`}
            title={`Preview of ${filename}`}
          />
        ) : (
          <div className="resource-preview-unavailable">
            <h3>Preview unavailable</h3>
            <p>This file type may need to be downloaded to view.</p>
            <a
              className="button primary"
              download
              href={`/api/materials/${material.id}/download`}
            >
              Download resource
            </a>
          </div>
        )}
      </section>
    </div>
  );
}
function ProgramMaterials({ program, notice }) {
  const [materials, setMaterials] = useState([]);
  const [file, setFile] = useState(null);
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const load = async () => {
    try {
      const response = await fetch(`/api/programs/${program.id}/materials`);
      if (!response.ok) {
        notice("Could not refresh the resource list.");
        return false;
      }
      const rows = await response.json();
      if (!Array.isArray(rows)) {
        notice("Could not refresh the resource list.");
        return false;
      }
      setMaterials(rows);
      return true;
    } catch {
      notice("Could not refresh the resource list.");
      return false;
    }
  };
  useEffect(() => {
    load();
  }, [program.id]);
  const upload = async (e) => {
    e.preventDefault();
    if (!file) return notice("Choose a file");
    const response = await fetch(`/api/programs/${program.id}/materials`, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": file.name,
      },
      body: file,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return notice(body.error || "Upload failed");
    e.target.reset();
    setFile(null);
    if (body.id)
      setMaterials((current) => [
        body,
        ...current.filter((item) => item.id !== body.id),
      ]);
    const refreshed = await load();
    if (body.id)
      setMaterials((current) =>
        current.some((item) => item.id === body.id)
          ? current
          : [body, ...current],
      );
    notice(
      refreshed
        ? "Uploaded"
        : "Uploaded, but the resource list could not refresh. Try reloading.",
    );
  };
  const remove = async (id) => {
    const response = await fetch(`/api/materials/${id}`, { method: "DELETE" });
    if (!response.ok) return notice("Could not remove file");
    notice(
      (await load()) ? "Removed" : "Removed, but the list could not refresh.",
    );
  };
  return (
    <>
      <form className="resource-upload" onSubmit={upload}>
        <label>
          Upload resource
          <input
            type="file"
            required
            accept=".ppt,.pptx,.pdf,.doc,.docx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>
        <button className="button primary">Upload file</button>
      </form>
      <div className="material-list resource-card-grid">
        {materials.length ? (
          materials.map((item) => (
            <article className="material-row resource-card" key={item.id}>
              <span>
                {item.original_name}
                <small>
                  {item.session_title || "Program files"} · Uploaded by{" "}
                  {item.uploaded_by || item.author_name || "You"}
                </small>
              </span>
              <div className="material-actions">
                <button
                  className="button small"
                  aria-label={`Preview ${item.original_name}`}
                  onClick={() => setPreviewMaterial(item)}
                >
                  <Eye aria-hidden="true" size={16} />
                  Preview
                </button>
                <a
                  className="button small"
                  download
                  href={`/api/materials/${item.id}/download`}
                  aria-label={`Download ${item.original_name}`}
                >
                  <Download aria-hidden="true" size={16} />
                  Download
                </a>
                <button className="link" onClick={() => remove(item.id)}>
                  Remove
                </button>
              </div>
            </article>
          ))
        ) : (
          <Empty title="No files" />
        )}
      </div>
      {previewMaterial && (
        <ResourcePreview
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}
    </>
  );
}
function TrainerSessions() {
  const [programs, setPrograms] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [programId, setProgramId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [file, setFile] = useState(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    Promise.all([
      fetch("/api/programs").then((r) => r.json()),
      fetch("/api/trainer/sessions").then((r) => r.json()),
    ])
      .then(([p, s]) => {
        setPrograms(Array.isArray(p) ? p : []);
        setSessions(Array.isArray(s) ? s : []);
        setProgramId(p[0]?.id || "");
      })
      .catch(() => setNotice("Could not load sessions"));
  }, []);
  const options = sessions.filter(
    (session) => String(session.program_id) === String(programId),
  );
  const selected = options.find(
    (session) => String(session.id) === String(sessionId),
  );
  useEffect(() => {
    if (!options.some((session) => String(session.id) === String(sessionId)))
      setSessionId(options[0]?.id || "");
  }, [programId, sessions]);
  useEffect(() => {
    if (!selected) return;
    setStartsAt(new Date(selected.starts_at).toISOString().slice(0, 16));
    setEndsAt(new Date(selected.ends_at).toISOString().slice(0, 16));
  }, [sessionId]);
  const save = async (e) => {
    e.preventDefault();
    if (!selected) return setNotice("Select a session");
    const response = await fetch(`/api/trainer/sessions/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
      }),
    });
    const body = await response.json();
    if (!response.ok) return setNotice(body.error || "Could not save");
    setSessions(
      sessions.map((session) =>
        session.id === selected.id ? { ...session, ...body } : session,
      ),
    );
    setNotice("Saved");
  };
  const upload = async (e) => {
    e.preventDefault();
    if (!programId || !file) return setNotice("Select a program and file");
    const response = await fetch(`/api/programs/${programId}/materials`, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": file.name,
        "X-Session-Id": sessionId,
      },
      body: file,
    });
    const body = await response.json();
    setNotice(response.ok ? "File uploaded" : body.error || "Upload failed");
    if (response.ok) setFile(null);
  };
  return (
    <>
      <Intro title="Sessions" />
      {notice && <div className="toast profile-toast">{notice}</div>}
      <form
        className="profile-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const response = await fetch("/api/trainer/sessions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              programId: f.get("programId"),
              title: f.get("title"),
              startsAt: new Date(f.get("startsAt")).toISOString(),
              endsAt: new Date(f.get("endsAt")).toISOString(),
              location: f.get("location"),
            }),
          });
          const body = await response.json();
          if (!response.ok)
            return setNotice(body.error || "Could not create session");
          setSessions([...sessions, body]);
          e.currentTarget.reset();
          setNotice("Session created");
        }}
      >
        <label>
          Program
          <select name="programId" required>
            {programs.map((program) => (
              <option value={program.id} key={program.id}>
                {program.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Title
          <input name="title" required />
        </label>
        <label>
          Start
          <input name="startsAt" type="datetime-local" required />
        </label>
        <label>
          End
          <input name="endsAt" type="datetime-local" required />
        </label>
        <label>
          Location
          <input name="location" />
        </label>
        <button className="button primary">New session</button>
      </form>
      <form className="profile-form" onSubmit={save}>
        <label>
          Program
          <select
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
          >
            {programs.map((program) => (
              <option value={program.id} key={program.id}>
                {program.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Session
          <select
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
          >
            <option value="">Select</option>
            {options.map((session) => (
              <option value={session.id} key={session.id}>
                {session.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Start
          <input
            type="datetime-local"
            required
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </label>
        <label>
          End
          <input
            type="datetime-local"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
          />
        </label>
        <button className="button primary">Save date</button>
      </form>
      <form className="profile-form" onSubmit={upload}>
        <label>
          File
          <input
            type="file"
            accept=".ppt,.pptx,.pdf,.doc,.docx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>
        <button className="button">Upload file</button>
      </form>
    </>
  );
}
function TrainerMaterials() {
  const [programs, setPrograms] = useState([]);
  const [programId, setProgramId] = useState("");
  const [file, setFile] = useState(null);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    fetch("/api/programs")
      .then((r) => r.json())
      .then(setPrograms)
      .catch(() => setNotice("Could not load programs"));
  }, []);
  const upload = async (e) => {
    e.preventDefault();
    if (!programId || !file) return setNotice("Choose a program and file");
    const response = await fetch(`/api/programs/${programId}/materials`, {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": file.name,
      },
      body: file,
    });
    const body = await response.json();
    setNotice(response.ok ? "Uploaded" : body.error || "Upload failed");
    if (response.ok) setFile(null);
  };
  return (
    <>
      <Intro title="Files" />
      <form className="profile-form" onSubmit={upload}>
        <label>
          Program
          <select
            required
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
          >
            <option value="">Select</option>
            {programs.map((program) => (
              <option value={program.id} key={program.id}>
                {program.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          File
          <input
            type="file"
            accept=".ppt,.pptx,.pdf,.doc,.docx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>
        {notice && <small>{notice}</small>}
        <button className="button primary">Upload</button>
      </form>
    </>
  );
}
function StaffSyncWorkspace() {
  const [sessions, setSessions] = useState([]);
  const [offlineSessions, setOfflineSessions] = useState([]);
  const [pending, setPending] = useState([]);
  const [message, setMessage] = useState("");
  const deviceId = getDeviceId();
  const refresh = async () => {
    setOfflineSessions(await listOfflineSessions().catch(() => []));
    setPending(await listPendingAttendanceEvents().catch(() => []));
    try {
      const response = await fetch("/api/staff/sessions");
      if (response.ok) setSessions(await response.json());
    } catch {}
  };
  useEffect(() => {
    clearExpiredOfflineData().finally(refresh);
  }, []);
  const download = async (session) => {
    const response = await fetch(
      `/api/staff/sessions/${session.id}/offline/prepare`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      },
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok)
      return setMessage(body.error || "Could not download session");
    await cacheOfflineSession(body);
    setMessage("Session downloaded for offline attendance");
    refresh();
  };
  const syncNow = async () => {
    const events = await listPendingAttendanceEvents();
    const grouped = events
      .filter((event) => event.syncState !== "synced")
      .reduce((all, event) => {
        (all[event.sessionId] ||= []).push(event);
        return all;
      }, {});
    let acknowledged = 0;
    for (const [sessionId, batch] of Object.entries(grouped)) {
      try {
        const response = await fetch(
          `/api/staff/sessions/${sessionId}/offline/sync`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ deviceId, events: batch }),
          },
        );
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Sync failed");
        for (const ack of body.acknowledgements || []) {
          await markAttendanceEvent(
            ack.eventId,
            ack.state === "synced" || ack.state === "duplicate"
              ? "synced"
              : "failed",
            ack.error,
          );
          if (ack.state === "synced" || ack.state === "duplicate")
            acknowledged += 1;
        }
      } catch (error) {
        for (const event of batch)
          await markAttendanceEvent(event.eventId, "failed", error.message);
      }
    }
    setMessage(
      `${acknowledged} attendance record${acknowledged === 1 ? "" : "s"} synchronized`,
    );
    refresh();
  };
  return (
    <section>
      <Intro title="Sync" />
      <div className="detail-card">
        <b>{navigator.onLine ? "Online" : "Offline"}</b>
        <span>
          {pending.length} attendance records pending or needing recovery.
        </span>
        <button
          className="button primary"
          onClick={syncNow}
          disabled={!navigator.onLine || !pending.length}
        >
          Sync now
        </button>
        {message && <small>{message}</small>}
      </div>
      <h3>Downloaded sessions</h3>
      <div className="list-stack">
        {offlineSessions.map((session) => (
          <article className="detail-card" key={session.id}>
            <b>
              {session.program} · {session.title}
            </b>
            <span>
              {session.roster?.length || 0} participants · roster revision{" "}
              {session.roster_revision}
            </span>
            <small>
              Last downloaded {new Date(session.cachedAt).toLocaleString()}
            </small>
          </article>
        ))}
      </div>
      <h3>Available sessions</h3>
      <div className="list-stack">
        {sessions.map((session) => (
          <article className="detail-card" key={session.id}>
            <b>
              {session.program} · {session.title}
            </b>
            <span>
              {new Date(session.starts_at).toLocaleString()} ·{" "}
              {session.location}
            </span>
            <button className="button" onClick={() => download(session)}>
              Download for offline use
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function StaffWorkspace({ screen }) {
  const [sessions, setSessions] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [staffId, setStaffId] = useState("");
  const deviceId = getDeviceId();
  const loadSessions = () => {
    fetch("/api/staff/sessions")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.error || "Could not load assigned sessions");
        setSessions(body);
        setSelectedId((current) => current || body[0]?.id || "");
      })
      .catch(async (reason) => {
        const cached = await listOfflineSessions().catch(() => []);
        setSessions(cached);
        setSelectedId((current) => current || cached[0]?.id || "");
        setError(
          cached.length
            ? "Offline: using the downloaded roster"
            : reason.message,
        );
      });
  };
  const loadRoster = () =>
    selectedId &&
    fetch(`/api/staff/sessions/${selectedId}/attendance`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.error || "Could not load attendance");
        setRows(body);
      })
      .catch(async (reason) => {
        const cached = await getOfflineSession(selectedId).catch(() => null);
        if (cached?.roster)
          setRows(
            cached.roster.map((row) => ({
              ...row,
              attendance_state:
                row.status === "unmarked"
                  ? "Unmarked"
                  : String(row.status).replace(/^./, (value) =>
                      value.toUpperCase(),
                    ),
            })),
          );
        else setError(reason.message);
      });
  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => setStaffId(body?.account?.id || ""))
      .catch(() => {});
  }, []);
  useEffect(() => {
    loadSessions();
  }, []);
  useEffect(() => {
    loadRoster();
  }, [selectedId]);
  const selected = sessions.find((session) => session.id === selectedId);
  const openAttendance = async () => {
    const response = await fetch(`/api/sessions/${selectedId}/check-in/open`, {
      method: "POST",
    });
    const body = await response.json();
    if (!response.ok)
      return setError(body.error || "Could not open attendance");
    setError("Attendance open");
    loadSessions();
    loadRoster();
  };
  const record = async (traineeId, status = "present") => {
    const event = makeAttendanceEvent({
      programId: selected?.program_id,
      sessionId: selectedId,
      traineeId,
      staffId,
      deviceId,
      status,
      source: status === "excused" ? "excused" : "staff_manual",
      baseRevision:
        rows.find((row) => row.trainee_id === traineeId)?.revision || null,
    });
    if (!navigator.onLine) {
      await queueAttendanceEvent(event);
      setRows((current) =>
        current.map((row) =>
          row.trainee_id === traineeId
            ? {
                ...row,
                status,
                attendance_state: status[0].toUpperCase() + status.slice(1),
                source: "Saved on this device",
              }
            : row,
        ),
      );
      return setError("Saved on this device; sync when online");
    }
    const response = await fetch(
      `/api/staff/sessions/${selectedId}/attendance`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traineeId, status }),
      },
    );
    const body = await response.json();
    if (!response.ok) {
      await queueAttendanceEvent(event);
      return setError("Network unavailable; saved on this device");
    }
    setError("Attendance updated");
    loadRoster();
  };
  const closeAttendance = async () => {
    const pending = (
      await listPendingAttendanceEvents().catch(() => [])
    ).filter(
      (event) => event.sessionId === selectedId && event.syncState !== "synced",
    );
    if (pending.length)
      return setError("Sync pending attendance before closing this session");
    const response = await fetch(
      `/api/staff/sessions/${selectedId}/attendance/close`,
      { method: "POST" },
    );
    const body = await response.json();
    if (!response.ok)
      return setError(body.error || "Could not close attendance");
    await fetch(`/api/staff/sessions/${selectedId}/attendance/submit`, {
      method: "POST",
    });
    setError("Attendance submitted");
    loadSessions();
    loadRoster();
  };
  const visibleRows = rows.filter((row) =>
    `${row.name} ${row.public_id} ${row.phone}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const attendanceRows = visibleRows.filter((row) => {
    if (
      screen === "missing" &&
      ["Present", "Excused"].includes(row.attendance_state)
    )
      return false;
    if (attendanceFilter === "all") return true;
    if (attendanceFilter === "not-arrived")
      return ["Upcoming", "Unmarked"].includes(row.attendance_state);
    return row.attendance_state.toLowerCase() === attendanceFilter;
  });
  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Yangon",
  }).format(new Date());
  const todaySessions = sessions.filter(
    (session) =>
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yangon" }).format(
        new Date(session.starts_at),
      ) === todayKey,
  );
  if (screen === "sync") return <StaffSyncWorkspace />;
  return (
    <section>
      <Intro
        title={
          screen === "today"
            ? "Today"
            : screen[0].toUpperCase() + screen.slice(1)
        }
      />
      {error && <div className="toast">{error}</div>}
      <div className="staff-session-picker">
        <select
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          <option value="">Select session</option>
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.program} · {session.title}
            </option>
          ))}
        </select>
        {selected && (
          <button className="button primary" onClick={openAttendance}>
            {selected.check_in_is_open ? "Attendance open" : "Open attendance"}
          </button>
        )}
      </div>
      {screen === "today" && (
        <div className="list-stack">
          {(todaySessions.length ? todaySessions : sessions).map((session) => (
            <article
              className="detail-card"
              key={session.id}
              onClick={() => setSelectedId(session.id)}
            >
              <b>{session.program}</b>
              <span>
                {session.title} · {session.location}
              </span>
              <small>
                {new Intl.DateTimeFormat("en-GB", {
                  timeZone: "Asia/Yangon",
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(session.starts_at))}{" "}
                · {session.present_participants || 0}/
                {session.expected_participants || 0} present
              </small>
            </article>
          ))}
        </div>
      )}
      {screen !== "today" && selected && (
        <>
          <div className="between">
            <input
              placeholder="Search name, participant ID or phone"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <span>
              {selected.present_participants || 0}/
              {selected.expected_participants || 0} present
            </span>
          </div>
          <div className="staff-filter-row">
            {[
              ["all", "All"],
              ["present", "Present"],
              ["not-arrived", "Not arrived"],
              ["excused", "Excused"],
              ["absent", "Absent"],
            ].map(([value, label]) => (
              <button
                key={value}
                className={attendanceFilter === value ? "active" : ""}
                onClick={() => setAttendanceFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <AttendanceScanner
            sessionId={selectedId}
            endpoint="/api/staff/sessions"
            close={loadRoster}
            offlineSubmit={async (traineeId) => {
              const event = makeAttendanceEvent({
                programId: selected?.program_id,
                sessionId: selectedId,
                traineeId,
                staffId,
                deviceId,
                status: "present",
                source: "staff_qr",
                baseRevision:
                  rows.find((row) => row.trainee_id === traineeId)?.revision ||
                  null,
              });
              await queueAttendanceEvent(event);
              setRows((current) =>
                current.map((row) =>
                  row.trainee_id === traineeId
                    ? {
                        ...row,
                        status: "present",
                        attendance_state: "Present",
                        source: "Saved on this device",
                      }
                    : row,
                ),
              );
              setError("QR attendance saved on this device");
            }}
            embedded
          />
          <div className="list-stack">
            {attendanceRows.map((row) => (
              <article
                className="detail-card staff-participant-row"
                key={row.trainee_id}
              >
                <b>{row.name}</b>
                <span>
                  {row.public_id} · {row.phone}
                </span>
                <small>
                  {row.attendance_state}
                  {row.checked_in_at
                    ? ` · ${new Date(row.checked_in_at).toLocaleTimeString()}`
                    : ""}{" "}
                  {row.source ? `· ${row.source}` : ""}
                </small>
                <div>
                  <button
                    className="button small"
                    onClick={() => record(row.trainee_id)}
                  >
                    Present
                  </button>
                  {row.attendance_state !== "Excused" && (
                    <button
                      className="button small"
                      onClick={() => record(row.trainee_id, "excused")}
                    >
                      Excused
                    </button>
                  )}
                </div>
              </article>
            ))}
            {selected && rows.length > 0 && attendanceRows.length === 0 && (
              <Empty
                title="No matching participants"
                text="No participants match the current search and attendance filter."
              />
            )}
          </div>
          <button className="button primary" onClick={closeAttendance}>
            Close and submit attendance
          </button>
        </>
      )}
      {!sessions.length && <Empty title="No assigned sessions" />}
    </section>
  );
}

function Simple({ title, text, button, notice }) {
  if (title === "Files") return <TrainerMaterials />;
  return (
    <>
      <Intro
        title={title}
        text={text}
        action={
          <button
            className="button primary"
            onClick={() =>
              notice(
                `${button} will connect to the local service in the next slice.`,
              )
            }
          >
            {button}
          </button>
        }
      />
      <Empty
        title={`No ${title.toLowerCase()} yet`}
        text="This space will show live records once the local database service is connected."
      />
    </>
  );
}
function Empty({ title, text, actionLabel, onAction, compact = false }) {
  return (
    <div
      className={`empty-state${compact ? " empty-state-compact" : ""}`}
      role="status"
    >
      <span className="empty-state-icon" aria-hidden="true">
        <Inbox size={30} strokeWidth={1.7} />
      </span>
      <h3>{title}</h3>
      <p>
        {text ||
          "There’s nothing here yet. New items will appear here when available."}
      </p>
      {actionLabel && onAction && (
        <button className="button primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
function FormBuilder({
  programId,
  assessments,
  setAssessments,
  notice,
  editing,
  closeEdit,
  initialKind = "test",
}) {
  const [form, setForm] = useState(
    editing || {
      title: "",
      kind: initialKind,
      purpose: "legacy",
      instructions: "",
    },
  );
  const [selected, setSelected] = useState(editing || null);
  const [questions, setQuestions] = useState([]);
  const [draft, setDraft] = useState({
    prompt: "",
    type: "single_choice",
    options: ["", ""],
    correctAnswer: "",
    points: 1,
    required: true,
    editingId: null,
  });
  useEffect(() => {
    if (editing) {
      fetch(`/api/assessments/${editing.id}/questions`)
        .then((r) => (r.ok ? r.json() : []))
        .then(setQuestions);
    }
  }, [editing?.id]);
  const create = async (e) => {
    e.preventDefault();
    const response = await fetch(
      editing
        ? `/api/assessments/${editing.id}`
        : `/api/programs/${programId}/assessments`,
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      },
    );
    const body = await response.json();
    if (!response.ok) return notice(body.error || "Could not save form");
    setAssessments(
      editing
        ? assessments.map((item) => (item.id === body.id ? body : item))
        : [body, ...assessments],
    );
    setSelected(body);
    setForm(body);
    notice(editing ? "Form updated" : "Form created");
  };
  const open = async (item) => {
    setSelected(item);
    const response = await fetch(`/api/assessments/${item.id}/questions`);
    setQuestions(response.ok ? await response.json() : []);
  };
  const add = async (e) => {
    e.preventDefault();
    const options =
      draft.type === "short_text"
        ? []
        : draft.options.map((x) => x.trim()).filter(Boolean);
    const response = await fetch(
      `/api/assessments/${selected.id}/questions${draft.editingId ? `/${draft.editingId}` : ""}`,
      {
        method: draft.editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: draft.prompt,
          type: draft.type,
          options,
          correctAnswer: draft.correctAnswer,
          points: draft.points,
          required: draft.required,
        }),
      },
    );
    const body = await response.json();
    if (!response.ok) return notice(body.error || "Could not add question");
    setQuestions(
      draft.editingId
        ? questions.map((item) => (item.id === body.id ? body : item))
        : [...questions, body],
    );
    setDraft({
      prompt: "",
      type: "single_choice",
      options: ["", ""],
      correctAnswer: "",
      points: 1,
      required: true,
      editingId: null,
    });
  };
  const setOption = (index, value) =>
    setDraft({
      ...draft,
      options: draft.options.map((option, i) => (i === index ? value : option)),
    });
  return !selected ? (
    <>
      <form className="form-header-editor" onSubmit={create}>
        <input
          className="form-title-input"
          required
          placeholder="Untitled form"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <select
          value={form.kind}
          onChange={(e) => setForm({ ...form, kind: e.target.value })}
        >
          <option value="test">Test</option>
          <option value="evaluation">Evaluation</option>
          <option value="feedback">Feedback</option>
        </select>
        <select
          value={form.purpose || "legacy"}
          onChange={(e) => setForm({ ...form, purpose: e.target.value })}
        >
          <option value="legacy">Legacy assessment</option>
          <option value="pre_test">Pre-test</option>
          <option value="post_test">Post-test</option>
          <option value="final_evaluation">Final evaluation</option>
        </select>
        <textarea
          rows="2"
          placeholder="Form description"
          value={form.instructions}
          onChange={(e) => setForm({ ...form, instructions: e.target.value })}
        />
        <button className="button primary">
          {editing ? "Save form" : "Create form"}
        </button>
      </form>
      <div className="material-list">
        {assessments.length ? (
          assessments.map((item) => (
            <button
              className="material-row material-button"
              key={item.id}
              onClick={() => open(item)}
            >
              <span>{item.title}</span>
              <small>
                {item.purpose || item.kind} ·{" "}
                {item.is_published ? "Published" : "Draft"}
              </small>
            </button>
          ))
        ) : (
          <Empty title="No forms" />
        )}
      </div>
    </>
  ) : (
    <>
      <button
        className="back-button"
        onClick={() => (editing ? closeEdit?.() : setSelected(null))}
      >
        <ArrowLeft size={16} /> Back
      </button>
      <div className="form-editor">
        <div className="form-editor-header">
          <h2>{selected.title}</h2>
          <p>{selected.instructions || selected.kind}</p>
        </div>
        {questions.map((item, index) => (
          <article className="question-card" key={item.id}>
            <span className="question-number">{index + 1}</span>
            <div>
              <h3>{item.prompt}</h3>
              <small>
                {item.type === "single_choice"
                  ? (item.options || []).join(" · ")
                  : item.type === "rating"
                    ? "Rating scale"
                    : "Short text response"}
              </small>
            </div>
            <button
              type="button"
              className="button small question-edit-button"
              onClick={() =>
                setDraft({
                  prompt: item.prompt,
                  type: item.type,
                  options: item.options?.length ? item.options : ["", ""],
                  correctAnswer: item.correct_answer || "",
                  points: item.points ?? 1,
                  required: item.is_required,
                  editingId: item.id,
                })
              }
            >
              Edit
            </button>
          </article>
        ))}
        <form className="question-card question-draft" onSubmit={add}>
          <input
            required
            placeholder="Question"
            value={draft.prompt}
            onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
          />
          <select
            value={draft.type}
            onChange={(e) => setDraft({ ...draft, type: e.target.value })}
          >
            <option value="single_choice">Multiple choice</option>
            <option value="short_text">Short answer</option>
            <option value="rating">Rating</option>
          </select>
          {draft.type !== "short_text" && (
            <div className="option-list">
              {draft.options.map((option, index) => (
                <div className="option-row" key={index}>
                  <input
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={(e) => setOption(index, e.target.value)}
                  />
                  {index === draft.options.length - 1 && (
                    <button
                      type="button"
                      className="link"
                      onClick={() =>
                        setDraft({ ...draft, options: [...draft.options, ""] })
                      }
                    >
                      + Add option
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {draft.type === "single_choice" && (
            <label>
              Correct answer
              <select
                required
                value={draft.correctAnswer}
                onChange={(event) =>
                  setDraft({ ...draft, correctAnswer: event.target.value })
                }
              >
                <option value="">Select correct answer</option>
                {draft.options.filter(Boolean).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          )}
          {draft.type === "short_text" && (
            <label>
              Expected answer
              <textarea
                rows="2"
                value={draft.correctAnswer}
                onChange={(event) =>
                  setDraft({ ...draft, correctAnswer: event.target.value })
                }
              />
              <small>Admin marks each submitted text answer manually.</small>
            </label>
          )}
          {draft.type !== "rating" && (
            <label>
              Marks
              <input
                type="number"
                min="0"
                step="0.5"
                value={draft.points}
                onChange={(event) =>
                  setDraft({ ...draft, points: event.target.value })
                }
              />
            </label>
          )}
          <label className="required-toggle">
            <input
              type="checkbox"
              checked={draft.required}
              onChange={(e) =>
                setDraft({ ...draft, required: e.target.checked })
              }
            />{" "}
            Required
          </label>
          <button className="button primary">Add question</button>
        </form>
      </div>
    </>
  );
}
function ProgramAttendance({ program, notice }) {
  const [screen, setScreen] = useState("scan");
  const [signatureSheetsOpen, setSignatureSheetsOpen] = useState(false);
  const [rows, setRows] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState("");
  const load = async () => {
    const [attendance, sessionRows] = await Promise.all([
      fetch(`/api/programs/${program.id}/attendance`).then((r) =>
        r.ok ? r.json() : [],
      ),
      fetch(`/api/programs/${program.id}/sessions`).then((r) =>
        r.ok ? r.json() : [],
      ),
    ]);
    setRows(attendance);
    setSessions(sessionRows);
    setSessionId((current) => current || sessionRows[0]?.id || "");
  };
  useEffect(() => {
    load().catch(() => notice("Could not load attendance"));
  }, [program.id]);
  return screen === "scan" ? (
    <>
      <section className="attendance-workspace">
        <div className="attendance-workspace-heading">
          <div>
            <span>SESSION ATTENDANCE</span>
            <h2>Check-in</h2>
            <p>
              Choose a session to scan trainee QR codes or print its roster.
            </p>
          </div>
        </div>
        <div className="attendance-session-toolbar">
          <label className="attendance-session-select">
            <span>Session</span>
            <select
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              aria-label="Select attendance session"
            >
              <option value="">Select session</option>
              {sessions.map((session) => (
                <option value={session.id} key={session.id}>
                  {session.title}
                </option>
              ))}
            </select>
          </label>
          <div className="attendance-session-actions">
            <button className="button" onClick={() => setScreen("record")}>
              Attendance records
            </button>
            <button
              className="button primary"
              disabled={!sessionId}
              onClick={() => setSignatureSheetsOpen(true)}
            >
              Print session sheet
            </button>
          </div>
        </div>
      </section>
      {signatureSheetsOpen && (
        <SignatureSheets
          session={sessions.find(
            (item) => String(item.id) === String(sessionId),
          )}
          onClose={() => setSignatureSheetsOpen(false)}
        />
      )}
      <AttendanceScanner sessionId={sessionId} close={load} embedded />
    </>
  ) : (
    <>
      <button className="back-button" onClick={() => setScreen("scan")}>
        <ArrowLeft size={16} /> Back
      </button>
      <Intro
        title="Attendance records"
        action={
          <span className="screen-actions">
            <a
              className="button"
              href={`/api/programs/${program.id}/attendance.csv`}
            >
              Export CSV
            </a>
            <button className="button" onClick={() => window.print()}>
              Print attendance sheet
            </button>
          </span>
        }
      />
      <div className="table">
        <table>
          <thead>
            <tr>
              <th>Session</th>
              <th>Trainee</th>
              <th>Status</th>
              <th>Check-in time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.session_id}-${row.email}`}>
                <td>{row.session}</td>
                <td>{row.trainee}</td>
                <td>{row.status || "Absent"}</td>
                <td>
                  {row.checked_in_at
                    ? new Date(row.checked_in_at).toLocaleString()
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function TrainerAssessmentView({ assessments }) {
  const [selected, setSelected] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const openAssessment = async (assessment) => {
    setSelected(assessment);
    setQuestions([]);
    setSubmissions([]);
    setError("");
    setLoading(true);
    try {
      const [questionResponse, submissionResponse] = await Promise.all([
        fetch(`/api/assessments/${assessment.id}/questions`),
        fetch(`/api/assessments/${assessment.id}/submissions`),
      ]);
      const [questionBody, submissionBody] = await Promise.all([
        questionResponse.json(),
        submissionResponse.json(),
      ]);
      if (!questionResponse.ok)
        throw new Error(questionBody.error || "Could not load assessment");
      if (!submissionResponse.ok)
        throw new Error(submissionBody.error || "Could not load answers");
      setQuestions(Array.isArray(questionBody) ? questionBody : []);
      setSubmissions(Array.isArray(submissionBody) ? submissionBody : []);
    } catch (loadError) {
      setError(loadError.message || "Could not load assessment");
    } finally {
      setLoading(false);
    }
  };

  if (selected) {
    return (
      <section className="trainer-assessment-detail">
        <button className="back-button" onClick={() => setSelected(null)}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="detail-card">
          <small>{selected.kind}</small>
          <h2>{selected.title}</h2>
          {selected.instructions && <p>{selected.instructions}</p>}
        </div>
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <Empty title="Loading assessment" />
        ) : questions.length || selected.kind === "exercise" ? (
          <>
            {questions.length > 0 && (
              <div className="material-list">
                {questions.map((question, index) => (
                  <article className="question-card" key={question.id}>
                    <small>Question {index + 1}</small>
                    <h3>{question.prompt}</h3>
                    <p>
                      {question.type === "single_choice"
                        ? "Multiple choice"
                        : question.type === "rating"
                          ? "Rating"
                          : "Short answer"}
                    </p>
                    {question.options?.length > 0 && (
                      <ul>
                        {question.options.map((option) => (
                          <li key={option}>{option}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            )}
            <section className="trainer-submissions">
              <div className="between">
                <h3>Submissions</h3>
                <span>{submissions.length} submitted</span>
              </div>
              {submissions.length ? (
                submissions.map((submission) => (
                  <article className="response-row" key={submission.id}>
                    <b>{submission.trainee}</b>
                    <small>
                      {submission.public_id} ·{" "}
                      {new Date(submission.submitted_at).toLocaleString()}
                    </small>
                    <div className="individual-answers">
                      {questions.map((question) => (
                        <div key={question.id}>
                          <span>{question.prompt}</span>
                          <b>
                            {String(
                              submission.responses?.[question.id] ??
                                "No answer",
                            )}
                          </b>
                        </div>
                      ))}
                      {submission.responses?.fileName && (
                        <div>
                          <span>Submitted file</span>
                          <a
                            className="button small"
                            href={`/api/assessments/${selected.id}/submissions/${submission.id}/file`}
                          >
                            Download {submission.responses.fileName}
                          </a>
                        </div>
                      )}
                    </div>
                  </article>
                ))
              ) : (
                <Empty title="No submissions" />
              )}
            </section>
          </>
        ) : (
          <Empty title="No questions" />
        )}
      </section>
    );
  }

  return assessments.length ? (
    <div className="material-list">
      {assessments.map((assessment) => (
        <button
          className="material-row material-button"
          key={assessment.id}
          onClick={() => openAssessment(assessment)}
        >
          <span>{assessment.title}</span>
          <small>{assessment.kind}</small>
        </button>
      ))}
    </div>
  ) : (
    <Empty title="No tests" />
  );
}

function TrainerWorkspace({ initialScreen = "programs" }) {
  const [screen, setScreen] = useState(initialScreen);
  useEffect(() => setScreen(initialScreen), [initialScreen]);
  const [programs, setPrograms] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [assessmentDraft, setAssessmentDraft] = useState({
    title: "",
    purpose: "pre_test",
    instructions: "",
  });
  const [picker, setPicker] = useState(false);
  const [files, setFiles] = useState([]);
  const [meta, setMeta] = useState({
    displayName: "",
    author: "",
    license: "Not specified",
  });
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    title: "",
    startsAt: "",
    endsAt: "",
    location: "",
  });
  const load = async () => {
    const [p, ss] = await Promise.all([
      fetch("/api/trainer/programs").then((r) => r.json()),
      fetch("/api/trainer/sessions").then((r) => r.json()),
    ]);
    setPrograms(Array.isArray(p) ? p : []);
    setSessions(Array.isArray(ss) ? ss : []);
  };
  useEffect(() => {
    load().catch(() => setNotice("Could not load trainer workspace"));
  }, []);
  const openProgram = async (program) => {
    setSelected(program);
    const [resourceResponse, assessmentResponse] = await Promise.all([
      fetch(`/api/programs/${program.id}/materials`),
      fetch(`/api/programs/${program.id}/assessments`),
    ]);
    setMaterials(resourceResponse.ok ? await resourceResponse.json() : []);
    if (assessmentResponse.ok) {
      setAssessments(await assessmentResponse.json());
    } else {
      const body = await assessmentResponse.json().catch(() => ({}));
      setAssessments([]);
      setNotice(body.error || "Could not load assessments");
    }
  };
  const editSession = (session) => {
    setSelected(
      programs.find((p) => String(p.id) === String(session.program_id)) || null,
    );
    setForm({
      title: session.title,
      startsAt: new Date(session.starts_at).toISOString().slice(0, 16),
      endsAt: new Date(session.ends_at).toISOString().slice(0, 16),
      location: session.location || "",
    });
    setScreen(`edit:${session.id}`);
  };
  const saveSession = async (e) => {
    e.preventDefault();
    const id = screen.startsWith("edit:") ? screen.split(":")[1] : null;
    const response = await fetch(
      id ? `/api/trainer/sessions/${id}` : "/api/trainer/sessions",
      {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: selected.id,
          ...form,
          startsAt: new Date(form.startsAt).toISOString(),
          endsAt: new Date(form.endsAt).toISOString(),
        }),
      },
    );
    const body = await response.json();
    if (!response.ok) return setNotice(body.error || "Could not save session");
    await load();
    setScreen("sessions");
    setNotice("Session saved");
  };
  const showMaterials = async (program) => {
    await openProgram(program);
    setScreen("resources");
  };
  const upload = async (e) => {
    e.preventDefault();
    if (!selected || !files.length) return;
    for (const [index, file] of files.entries()) {
      const response = await fetch(`/api/programs/${selected.id}/materials`, {
        method: "POST",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "X-File-Name": file.name,
          "X-Display-Name":
            files.length === 1 && meta.displayName
              ? meta.displayName
              : file.name,
          "X-Author-Name": meta.author,
          "X-License": meta.license,
        },
        body: file,
      });
      if (!response.ok)
        return setNotice((await response.json()).error || "Upload failed");
    }
    setPicker(false);
    setFiles([]);
    await openProgram(selected);
    setNotice("Files uploaded");
  };
  const createTrainerAssessment = async (event) => {
    event.preventDefault();
    if (!selected) return;
    const response = await fetch(
      `/api/trainer/programs/${selected.id}/assessments`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assessmentDraft),
      },
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok)
      return setNotice(body.error || "Could not create assessment");
    setAssessments((current) => [body, ...current]);
    setAssessmentDraft({ title: "", purpose: "pre_test", instructions: "" });
    setNotice("Draft assessment created");
  };
  const tabs = null;
  return (
    <>
      {notice && <div className="toast">{notice}</div>}
      {screen === "programs" && (
        <>
          <Intro title="My programs" />
          {programs.length ? (
            <div className="program-card-grid">
              {programs.map((program) => (
                <article className="program-card" key={program.id}>
                  <div className="program-card-image">
                    {program.cover_file_key ? (
                      <img src={`/api/programs/${program.id}/cover`} alt="" />
                    ) : (
                      <span>{program.title[0]}</span>
                    )}
                  </div>
                  <div className="program-card-body">
                    <h3>{program.title}</h3>
                    <p>{program.description}</p>
                    <button
                      className="button primary"
                      onClick={() => {
                        setSelected(program);
                        setForm({
                          title: "",
                          startsAt: "",
                          endsAt: "",
                          location: "",
                        });
                        setScreen("create");
                      }}
                    >
                      Create session
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty
              title="No assigned programs"
              text="Programs assigned to you will appear here."
            />
          )}
        </>
      )}
      {screen === "sessions" && (
        <>
          <Intro title="My sessions" />
          <div className="session-card-list">
            {sessions.length ? (
              sessions.map((session) => (
                <button
                  className="session-card editable-session-card"
                  key={session.id}
                  onClick={() => editSession(session)}
                >
                  <div>
                    <h3>{session.title}</h3>
                    <p>
                      {session.program} ·{" "}
                      {new Date(session.starts_at).toLocaleString()}
                    </p>
                  </div>
                  <span>›</span>
                </button>
              ))
            ) : (
              <Empty
                title="No sessions yet"
                text="Sessions for your assigned programs will appear here."
              />
            )}
          </div>
        </>
      )}
      {(screen === "create" || screen.startsWith("edit:")) && (
        <>
          <button className="back-button" onClick={() => setScreen("sessions")}>
            <ArrowLeft size={16} /> Back
          </button>
          <Intro
            title={screen === "create" ? "Create session" : "Edit session"}
          />
          <form className="profile-form" onSubmit={saveSession}>
            <label>
              Program
              <input value={selected?.title || ""} readOnly />
            </label>
            <label>
              Title
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label>
              Start
              <input
                type="datetime-local"
                required
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              />
            </label>
            <label>
              End
              <input
                type="datetime-local"
                required
                value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
              />
            </label>
            <label>
              Location
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </label>
            <button className="button primary">Save</button>
          </form>
        </>
      )}
      {screen === "resources" && (
        <>
          <Intro
            title="Resources"
            action={
              selected && (
                <button
                  className="button primary"
                  onClick={() => setPicker(true)}
                >
                  Upload
                </button>
              )
            }
          />
          <div className="material-program-picker">
            {programs.map((program) => (
              <button
                className={selected?.id === program.id ? "active" : ""}
                onClick={() => showMaterials(program)}
                key={program.id}
              >
                {program.title}
              </button>
            ))}
          </div>
          {selected ? (
            <div className="material-list trainer-material-list">
              {materials.length ? (
                materials.map((item) => (
                  <div className="material-row material-card" key={item.id}>
                    <span>
                      {item.display_name || item.original_name}
                      <small>{item.author_name || item.license || ""}</small>
                    </span>
                    <div className="material-actions">
                      <button
                        className="button small"
                        onClick={() => setPreviewMaterial(item)}
                      >
                        Preview
                      </button>
                      <a
                        className="button small"
                        download
                        href={`/api/materials/${item.id}/download`}
                      >
                        Download
                      </a>
                    </div>
                  </div>
                ))
              ) : (
                <Empty title="No materials" />
              )}
            </div>
          ) : (
            <Empty
              title={
                programs.length ? "Select a program" : "No assigned programs"
              }
              text={
                programs.length
                  ? "Choose a program to view its resources."
                  : "Resources will appear here when a program is assigned to you."
              }
            />
          )}
        </>
      )}
      {previewMaterial && (
        <ResourcePreview
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}
      {screen === "assessments" && (
        <>
          <Intro title="Assessments" />
          <div className="material-program-picker">
            {programs.map((program) => (
              <button
                className={selected?.id === program.id ? "active" : ""}
                onClick={() => {
                  openProgram(program);
                  setScreen("assessments");
                }}
                key={program.id}
              >
                {program.title}
              </button>
            ))}
          </div>
          {selected ? (
            <>
              <form
                className="detail-card profile-form"
                onSubmit={createTrainerAssessment}
              >
                <h3>Create draft</h3>
                <label>
                  Title
                  <input
                    required
                    value={assessmentDraft.title}
                    onChange={(event) =>
                      setAssessmentDraft({
                        ...assessmentDraft,
                        title: event.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Purpose
                  <select
                    value={assessmentDraft.purpose}
                    onChange={(event) =>
                      setAssessmentDraft({
                        ...assessmentDraft,
                        purpose: event.target.value,
                      })
                    }
                  >
                    <option value="pre_test">Pre-test</option>
                    <option value="post_test">Post-test</option>
                    <option value="final_evaluation">Final evaluation</option>
                  </select>
                </label>
                <label>
                  Instructions
                  <textarea
                    value={assessmentDraft.instructions}
                    onChange={(event) =>
                      setAssessmentDraft({
                        ...assessmentDraft,
                        instructions: event.target.value,
                      })
                    }
                  />
                </label>
                <button className="button primary">Create draft</button>
              </form>
              <TrainerAssessmentView assessments={assessments} />
            </>
          ) : (
            <Empty
              title={
                programs.length ? "Select a program" : "No assigned programs"
              }
              text={
                programs.length
                  ? "Choose a program to view its assessments."
                  : "Assessments will appear here when a program is assigned to you."
              }
            />
          )}
        </>
      )}
      {picker && (
        <div className="modal-backdrop">
          <form className="file-picker" onSubmit={upload}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setPicker(false)}
            >
              <X size={20} />
            </button>
            <h2>File picker</h2>
            <p>Maximum file size: 100 MB, maximum number of files: 20</p>
            <label>
              Files
              <input
                type="file"
                multiple
                required
                accept=".ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.zip"
                onChange={(e) => setFiles([...e.target.files].slice(0, 20))}
              />
            </label>
            <small>PDF, Word, PowerPoint, Excel, CSV, text, images, ZIP</small>
            <label>
              Save as
              <input
                value={meta.displayName}
                onChange={(e) =>
                  setMeta({ ...meta, displayName: e.target.value })
                }
              />
            </label>
            <label>
              Author
              <input
                value={meta.author}
                onChange={(e) => setMeta({ ...meta, author: e.target.value })}
              />
            </label>
            <label>
              License
              <select
                value={meta.license}
                onChange={(e) => setMeta({ ...meta, license: e.target.value })}
              >
                <option>Not specified</option>
                <option>Internal use</option>
                <option>Creative Commons</option>
              </select>
            </label>
            <button className="button primary">
              Upload {files.length || ""} file{files.length === 1 ? "" : "s"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
