import React, { useEffect, useMemo, useState } from "react";

const chartColors = ["#176b4a", "#53a77a", "#88bd9b", "#b7d6bf", "#d9e9dc"];

function aggregate(items, prompt) {
  const totals = new Map();
  for (const item of items) {
    const label = String(item.value || "").trim();
    if (!label) continue;
    totals.set(label, (totals.get(label) || 0) + Number(item.responses || 0));
  }
  return [...totals.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function DonutChart({ items, total }) {
  if (!total)
    return <p className="report-chart-empty">No gender responses yet.</p>;
  let angle = -90;
  const arcs = items.map((item, index) => {
    const start = angle;
    angle += (item.count / total) * 360;
    if (item.count === total)
      return {
        ...item,
        color: chartColors[index % chartColors.length],
        full: true,
      };
    const point = (degrees) => {
      const radians = (degrees * Math.PI) / 180;
      return [60 + 48 * Math.cos(radians), 60 + 48 * Math.sin(radians)];
    };
    const [x1, y1] = point(start);
    const [x2, y2] = point(angle);
    return {
      ...item,
      color: chartColors[index % chartColors.length],
      path: `M 60 60 L ${x1} ${y1} A 48 48 0 ${angle - start > 180 ? 1 : 0} 1 ${x2} ${y2} Z`,
    };
  });
  return (
    <div className="report-donut-layout">
      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-label={`Gender responses, ${total} total`}
      >
        <circle cx="60" cy="60" r="48" fill="#edf3ee" />
        {arcs.map((arc) =>
          arc.full ? (
            <circle key={arc.label} cx="60" cy="60" r="48" fill={arc.color} />
          ) : (
            <path key={arc.label} d={arc.path} fill={arc.color} />
          ),
        )}
        <circle cx="60" cy="60" r="29" fill="white" />
        <text x="60" y="57" textAnchor="middle" className="report-donut-total">
          {total}
        </text>
        <text
          x="60"
          y="70"
          textAnchor="middle"
          className="report-donut-caption"
        >
          responses
        </text>
      </svg>
      <ul className="report-chart-legend">
        {items.map((item, index) => (
          <li key={item.label}>
            <i
              style={{ background: chartColors[index % chartColors.length] }}
            />
            <span>{item.label}</span>
            <b>{item.count}</b>
            <small>{Math.round((item.count / total) * 100)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HorizontalBars({ items, title }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <figure className="report-chart-card">
      <figcaption>{title}</figcaption>
      {items.length ? (
        <div
          className="report-horizontal-bars"
          role="img"
          aria-label={`${title}: ${items.map((item) => `${item.label} ${item.count}`).join(", ")}`}
        >
          {items.slice(0, 8).map((item) => (
            <div className="report-horizontal-bar" key={item.label}>
              <span title={item.label}>{item.label}</span>
              <i>
                <i style={{ width: `${(item.count / max) * 100}%` }} />
              </i>
              <b>{item.count}</b>
            </div>
          ))}
        </div>
      ) : (
        <p className="report-chart-empty">No responses yet.</p>
      )}
    </figure>
  );
}

export default function ReportDashboard({ program, applications }) {
  const [answers, setAnswers] = useState([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!program?.id) {
      setAnswers([]);
      return undefined;
    }
    const controller = new AbortController();
    fetch(`/api/programs/${program.id}/registration-insights`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error("Could not load registration insights");
        return response.json();
      })
      .then((rows) => {
        if (!controller.signal.aborted) {
          setAnswers(Array.isArray(rows) ? rows : []);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [program?.id]);

  const charts = useMemo(() => {
    const questions = new Map();
    for (const answer of answers) {
      if (!questions.has(answer.question_id))
        questions.set(answer.question_id, {
          prompt: answer.prompt_snapshot,
          items: [],
        });
      questions.get(answer.question_id).items.push(answer);
    }
    const groups = [...questions.values()].map((question) => ({
      prompt: question.prompt,
      items: aggregate(question.items),
    }));
    const find = (term) =>
      groups.find((group) => group.prompt.toLowerCase().includes(term));
    return {
      gender: find("gender")?.items || [],
      organization: find("organization")?.items || [],
      position: find("position")?.items || [],
      other: groups.filter(
        (group) => !/gender|organization|position/i.test(group.prompt),
      ),
    };
  }, [answers]);
  const genderTotal = charts.gender.reduce((sum, item) => sum + item.count, 0);
  const pending = applications.filter(
    (item) => String(item.status).toLowerCase() === "pending",
  ).length;
  const approved = applications.filter((item) =>
    ["approved", "accepted", "enrolled"].includes(
      String(item.status).toLowerCase(),
    ),
  ).length;
  const withdrawn = applications.filter(
    (item) => String(item.status).toLowerCase() === "withdrawn",
  ).length;
  const profileOrganizations = aggregate(
    applications
      .filter((item) => String(item.status).toLowerCase() !== "withdrawn")
      .map((item) => ({ value: item.organization, responses: 1 })),
  );
  const organizationItems = charts.organization.length
    ? charts.organization
    : profileOrganizations;

  return (
    <section className="reports-dashboard" aria-label="Program data dashboard">
      <div className="report-kpis">
        <article>
          <span>Applications</span>
          <b>{applications.length}</b>
          <small>All submitted applications</small>
        </article>
        <article>
          <span>Pending review</span>
          <b>{pending}</b>
          <small>Awaiting a decision</small>
        </article>
        <article>
          <span>Approved / enrolled</span>
          <b>{approved}</b>
          <small>Accepted into the program</small>
        </article>
        <article>
          <span>Withdrawn</span>
          <b>{withdrawn}</b>
          <small>Withdrawn by applicants</small>
        </article>
      </div>
      {failed && (
        <p className="report-dashboard-error" role="status">
          Registration response charts could not be loaded.
        </p>
      )}
      <div className="report-chart-grid">
        <figure className="report-chart-card report-gender-card">
          <figcaption>Gender distribution</figcaption>
          <DonutChart items={charts.gender} total={genderTotal} />
        </figure>
        <HorizontalBars
          items={organizationItems}
          title="Applicants by organization"
        />
        <HorizontalBars
          items={charts.position}
          title="Applicants by position"
        />
        {charts.other.map((group) => (
          <HorizontalBars
            key={group.prompt}
            items={group.items}
            title={`Applicants by ${group.prompt.toLowerCase()}`}
          />
        ))}
      </div>
      {!answers.length && !failed && (
        <p className="report-data-note">
          Charts will fill in as applicants submit registration answers.
        </p>
      )}
    </section>
  );
}
