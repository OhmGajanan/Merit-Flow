import { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { EmptyState, STATUSES, StatusBadge, Workflow } from "../components/ui.jsx";

export function EmployeeDashboard({ embedded = false }) {
  const [record, setRecord] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const data = await api.myReview();
      setRecord(data);
      setText(data.review?.selfReviewText || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submitReview(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.submitSelfReview(text);
      setMessage("Self-review submitted");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="panel">Loading review...</div>;
  if (!record?.review) return <EmptyState title="No Review Cycle" detail="No active review row exists for this user." />;

  const status = record.review.status || STATUSES.NOT_STARTED;
  const canSubmit = status === STATUSES.NOT_STARTED;

  return (
    <section className={embedded ? "stack" : ""}>
      {!embedded && <h1 className="page-title">My Review</h1>}
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>{record.employee.name}</h2>
            <p>
              {record.employee.employeeNumber} · {record.employee.jobTitle} · {record.employee.department}
            </p>
          </div>
          <StatusBadge status={status} />
        </div>
        <Workflow status={status} />
      </div>

      <form className="panel" onSubmit={submitReview}>
        <div className="panel-head">
          <div>
            <h2>Self Review</h2>
            <p>Your submission is locked once sent.</p>
          </div>
        </div>
        {error && <div className="alert error">{error}</div>}
        {message && <div className="alert success">{message}</div>}
        <textarea
          className="textarea"
          value={text}
          disabled={!canSubmit}
          onChange={(event) => setText(event.target.value)}
          placeholder="Write your achievements, outcomes, strengths, and growth areas..."
        />
        {canSubmit && (
          <button className="btn primary" disabled={text.trim().length < 20}>
            Submit Self Review
          </button>
        )}
      </form>
    </section>
  );
}
