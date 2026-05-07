import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api.js";
import { calculateFinal, EmptyState, Modal, PersonCell, Rating, RatingSelect, STATUSES, StatusBadge, Workflow } from "../components/ui.jsx";
import { EmployeeDashboard } from "./EmployeeDashboard.jsx";

const emptyRating = {
  kraRating: null,
  behavioralRating: null,
  managerOverallRating: null,
  managerComments: ""
};

export function ManagerDashboard() {
  const [team, setTeam] = useState([]);
  const [tab, setTab] = useState("team");
  const [selected, setSelected] = useState(null);
  const [rating, setRating] = useState(emptyRating);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const data = await api.managerTeam();
    setTeam(data.team);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  const finalPreview = useMemo(
    () => calculateFinal(rating.kraRating, rating.behavioralRating, rating.managerOverallRating),
    [rating]
  );

  function openRating(member) {
    setSelected(member);
    setRating(emptyRating);
    setError("");
    setMessage("");
  }

  async function submitRating() {
    try {
      await api.managerRate(selected.employee.id, rating);
      setMessage("Manager review submitted");
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="title-row">
        <h1 className="page-title">Manager Workspace</h1>
        <div className="segmented">
          <button className={tab === "team" ? "active" : ""} onClick={() => setTab("team")}>Team</button>
          <button className={tab === "mine" ? "active" : ""} onClick={() => setTab("mine")}>My Review</button>
        </div>
      </div>

      {message && <div className="alert success">{message}</div>}
      {error && <div className="alert error">{error}</div>}

      {tab === "mine" ? (
        <EmployeeDashboard embedded />
      ) : team.length ? (
        <div className="panel table-panel">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Status</th>
                <th>Rating</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {team.map((member) => (
                <tr key={member.employee.id}>
                  <td><PersonCell person={member.employee} /></td>
                  <td>{member.employee.department}</td>
                  <td><StatusBadge status={member.review?.status} /></td>
                  <td><Rating value={member.review?.finalRating} /></td>
                  <td>
                    {member.review?.status === STATUSES.SELF_SUBMITTED ? (
                      <button className="btn small" onClick={() => openRating(member)}>Rate</button>
                    ) : (
                      <span className="muted">No action</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No Direct Reports" detail="Your team will appear here once reporting lines are seeded." />
      )}

      {selected && (
        <Modal
          title={`Rate ${selected.employee.name}`}
          onClose={() => setSelected(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setSelected(null)}>Cancel</button>
              <button className="btn primary" onClick={submitRating} disabled={!finalPreview || !rating.managerComments.trim()}>Submit</button>
            </>
          }
        >
          <Workflow status={selected.review.status} />
          <div className="quote">{selected.review.selfReviewText}</div>
          {error && <div className="alert error">{error}</div>}
          <RatingRows rating={rating} setRating={setRating} finalPreview={finalPreview} />
          <label>
            Comments
            <textarea className="textarea compact" value={rating.managerComments} onChange={(event) => setRating((prev) => ({ ...prev, managerComments: event.target.value }))} />
          </label>
        </Modal>
      )}
    </section>
  );
}

function RatingRows({ rating, setRating, finalPreview }) {
  return (
    <div className="rating-grid">
      <label>
        KRA Performance <small>50%</small>
        <RatingSelect value={rating.kraRating} onChange={(value) => setRating((prev) => ({ ...prev, kraRating: value }))} />
      </label>
      <label>
        Behavioral <small>30%</small>
        <RatingSelect value={rating.behavioralRating} onChange={(value) => setRating((prev) => ({ ...prev, behavioralRating: value }))} />
      </label>
      <label>
        Overall <small>20%</small>
        <RatingSelect value={rating.managerOverallRating} onChange={(value) => setRating((prev) => ({ ...prev, managerOverallRating: value }))} />
      </label>
      <div className="score-box">
        <small>Final</small>
        <Rating value={finalPreview} />
      </div>
    </div>
  );
}
