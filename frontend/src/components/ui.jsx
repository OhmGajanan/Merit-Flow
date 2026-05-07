import { CheckCircle2, Circle, LogOut, ShieldCheck, Star, X } from "lucide-react";

export const STATUSES = {
  NOT_STARTED: "NOT_STARTED",
  SELF_SUBMITTED: "SELF_SUBMITTED",
  MANAGER_REVIEWED: "MANAGER_REVIEWED",
  FOUNDER_REVIEWED: "FOUNDER_REVIEWED",
  FINALIZED: "FINALIZED"
};

export const STATUS_LABELS = {
  NOT_STARTED: "Not Started",
  SELF_SUBMITTED: "Self Submitted",
  MANAGER_REVIEWED: "Manager Reviewed",
  FOUNDER_REVIEWED: "Founder Reviewed",
  FINALIZED: "Finalized"
};

export const RATING_LABELS = {
  1: "Unsatisfactory",
  2: "Needs Improvement",
  3: "Meets Expectations",
  4: "Exceeds Expectations",
  5: "Outstanding"
};

export function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function calculateFinal(kra, behavioral, overall) {
  if (!kra || !behavioral || !overall) return null;
  return Math.round((0.5 * kra + 0.3 * behavioral + 0.2 * overall) * 10) / 10;
}

export function StatusBadge({ status = STATUSES.NOT_STARTED }) {
  return <span className={`badge badge-${status.toLowerCase().replaceAll("_", "-")}`}>{STATUS_LABELS[status]}</span>;
}

export function Rating({ value }) {
  if (!value) return <span className="muted">Pending</span>;
  return (
    <span className="rating">
      <Star size={15} fill="currentColor" />
      {Number(value).toFixed(1)}
    </span>
  );
}

export function RatingSelect({ value, onChange }) {
  return (
    <select className="input rating-select" value={value || ""} onChange={(event) => onChange(Number(event.target.value) || null)}>
      <option value="">Select</option>
      {[1, 2, 3, 4, 5].map((rating) => (
        <option key={rating} value={rating}>
          {rating} - {RATING_LABELS[rating]}
        </option>
      ))}
    </select>
  );
}

export function EmptyState({ title, detail }) {
  return (
    <div className="empty">
      <Circle size={28} />
      <h3>{title}</h3>
      <p>{detail}</p>
    </div>
  );
}

export function Header({ user, onLogout }) {
  return (
    <header className="app-header">
      <div className="brand">
        <ShieldCheck size={22} />
        <span>MeritFlow</span>
      </div>
      <div className="header-actions">
        <span className={`role role-${user.role}`}>{user.role}</span>
        <div className="user-chip">
          <span className="avatar">{initials(user.name)}</span>
          <span>{user.name}</span>
        </div>
        <button className="icon-btn" onClick={onLogout} title="Sign out" aria-label="Sign out">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}

export function Modal({ title, children, footer, onClose }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function PersonCell({ person }) {
  return (
    <div className="person">
      <span className="avatar">{initials(person.name)}</span>
      <span>
        <strong>{person.name}</strong>
        <small>
          {person.employeeNumber} · {person.jobTitle}
        </small>
      </span>
    </div>
  );
}

export function Workflow({ status }) {
  const stages = Object.values(STATUSES);
  const current = stages.indexOf(status || STATUSES.NOT_STARTED);
  return (
    <div className="workflow">
      {stages.map((stage, index) => (
        <div className={`workflow-step ${index <= current ? "done" : ""}`} key={stage}>
          {index <= current ? <CheckCircle2 size={16} /> : <Circle size={16} />}
          <span>{STATUS_LABELS[stage]}</span>
        </div>
      ))}
    </div>
  );
}
