import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api.js";
import { calculateFinal, Modal, PersonCell, Rating, RatingSelect, STATUSES, StatusBadge, Workflow } from "../components/ui.jsx";

const emptyOverride = {
  founderKraRating: null,
  founderBehavioralRating: null,
  founderOverallRating: null,
  founderComments: ""
};

export function AdminDashboard() {
  const [employees, setEmployees] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [selected, setSelected] = useState(null);
  const [override, setOverride] = useState(emptyOverride);
  const [tab, setTab] = useState("employees");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [employeeData, dashboardData] = await Promise.all([api.adminEmployees(), api.adminDashboard()]);
    setEmployees(employeeData.employees);
    setDashboard(dashboardData.dashboard);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  function openOverride(member) {
    setSelected(member);
    setOverride(emptyOverride);
    setError("");
    setMessage("");
  }

  const preview = useMemo(() => {
    if (!selected?.review) return null;
    return calculateFinal(
      override.founderKraRating ?? selected.review.kraRating,
      override.founderBehavioralRating ?? selected.review.behavioralRating,
      override.founderOverallRating ?? selected.review.managerOverallRating
    );
  }, [override, selected]);

  async function submitOverride() {
    try {
      await api.founderOverride(selected.review.id, override);
      setMessage("Founder validation submitted");
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function finalize(member) {
    try {
      await api.finalizeReview(member.review.id);
      setMessage("Review finalized");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="title-row">
        <h1 className="page-title">Founder Dashboard</h1>
        <div className="segmented">
          <button className={tab === "employees" ? "active" : ""} onClick={() => setTab("employees")}>Employees</button>
          <button className={tab === "analytics" ? "active" : ""} onClick={() => setTab("analytics")}>Analytics</button>
        </div>
      </div>

      {message && <div className="alert success">{message}</div>}
      {error && <div className="alert error">{error}</div>}

      {dashboard && <Stats dashboard={dashboard} />}

      {tab === "employees" ? (
        <div className="panel table-panel">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Manager</th>
                <th>Status</th>
                <th>Rating</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((member) => (
                <tr key={member.employee.id}>
                  <td><PersonCell person={member.employee} /></td>
                  <td>{member.employee.managerName || "Unassigned"}</td>
                  <td><StatusBadge status={member.review?.status} /></td>
                  <td><Rating value={member.review?.finalRating} /></td>
                  <td className="actions">
                    {member.review?.status === STATUSES.MANAGER_REVIEWED && (
                      <button className="btn small" onClick={() => openOverride(member)}>Validate</button>
                    )}
                    {member.review?.status === STATUSES.FOUNDER_REVIEWED && (
                      <button className="btn small primary" onClick={() => finalize(member)}>Finalize</button>
                    )}
                    {member.review?.status !== STATUSES.MANAGER_REVIEWED && member.review?.status !== STATUSES.FOUNDER_REVIEWED && (
                      <span className="muted">No action</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        dashboard && <Analytics dashboard={dashboard} />
      )}

      {selected && (
        <Modal
          title={`Validate ${selected.employee.name}`}
          onClose={() => setSelected(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setSelected(null)}>Cancel</button>
              <button className="btn primary" onClick={submitOverride}>Submit Validation</button>
            </>
          }
        >
          <Workflow status={selected.review.status} />
          <div className="rating-grid">
            <RatingOverride label="KRA" value={override.founderKraRating} base={selected.review.kraRating} onChange={(value) => setOverride((prev) => ({ ...prev, founderKraRating: value }))} />
            <RatingOverride label="Behavioral" value={override.founderBehavioralRating} base={selected.review.behavioralRating} onChange={(value) => setOverride((prev) => ({ ...prev, founderBehavioralRating: value }))} />
            <RatingOverride label="Overall" value={override.founderOverallRating} base={selected.review.managerOverallRating} onChange={(value) => setOverride((prev) => ({ ...prev, founderOverallRating: value }))} />
            <div className="score-box"><small>Final</small><Rating value={preview} /></div>
          </div>
          <label>
            Comments
            <textarea className="textarea compact" value={override.founderComments} onChange={(event) => setOverride((prev) => ({ ...prev, founderComments: event.target.value }))} />
          </label>
        </Modal>
      )}
    </section>
  );
}

function Stats({ dashboard }) {
  return (
    <div className="stats">
      <div className="stat"><span>Total</span><strong>{dashboard.totalReviewSubjects}</strong></div>
      <div className="stat"><span>Rated</span><strong>{dashboard.ratedReviews}</strong></div>
      <div className="stat"><span>Average</span><strong>{dashboard.averageRating || "-"}</strong></div>
      <div className="stat"><span>Finalized</span><strong>{dashboard.statusCounts.FINALIZED || 0}</strong></div>
    </div>
  );
}

function Analytics({ dashboard }) {
  const max = Math.max(...Object.values(dashboard.ratingDistribution), 1);
  return (
    <div className="analytics-grid">
      <div className="panel">
        <h2>Rating Distribution</h2>
        <div className="bars">
          {[1, 2, 3, 4, 5].map((rating) => (
            <div className="bar-col" key={rating}>
              <span>{dashboard.ratingDistribution[rating]}</span>
              <div className="bar" style={{ height: `${(dashboard.ratingDistribution[rating] / max) * 160}px` }} />
              <small>{rating}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <h2>Manager Averages</h2>
        <div className="list">
          {dashboard.managerStats.map((manager) => (
            <div className="list-row" key={manager.id}>
              <span>{manager.name}<small>{manager.teamSize} reports</small></span>
              <Rating value={manager.averageRating} />
            </div>
          ))}
        </div>
      </div>
      <div className="panel span-two">
        <h2>Flags</h2>
        {dashboard.flags.length ? dashboard.flags.map((flag) => <div className="alert warn" key={flag.type}>{flag.label}: {flag.detail}</div>) : <p className="muted">No rating concentration flags yet.</p>}
      </div>
    </div>
  );
}

function RatingOverride({ label, value, base, onChange }) {
  return (
    <label>
      {label} <small>Manager: {base}</small>
      <RatingSelect value={value} onChange={onChange} />
    </label>
  );
}
