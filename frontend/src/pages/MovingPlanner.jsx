import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, ClipboardCheck, CircleDollarSign, MapPin, Pencil, Plus, Trash2, Truck, Wallet } from "lucide-react";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import { apiRequest } from "../services/apiClient.js";

const currency = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

const DEFAULT_TASKS = [
  "Confirm moving date and transport",
  "Pack and label essential belongings",
  "Arrange utility disconnection and setup",
  "Update address with important services",
];

function blankPlan() {
  return {
    title: "",
    movingDate: "",
    origin: "",
    destination: "",
    estimatedExpenses: { packing: "0", transport: "0", utilities: "0", other: "0" },
    checklist: DEFAULT_TASKS.map((title) => ({ title, completed: false })),
    notes: "",
  };
}

function planForm(plan) {
  return {
    title: plan.title,
    movingDate: plan.movingDate,
    origin: plan.origin,
    destination: plan.destination,
    estimatedExpenses: Object.fromEntries(
      ["packing", "transport", "utilities", "other"].map((key) => [key, String(plan.estimatedExpenses?.[key] || 0)]),
    ),
    checklist: (plan.checklist || []).map((task) => ({ _id: task._id, title: task.title, completed: task.completed })),
    notes: plan.notes || "",
  };
}

function totalBudget(expenses = {}) {
  return ["packing", "transport", "utilities", "other"].reduce((total, key) => total + Number(expenses[key] || 0), 0);
}

export default function MovingPlanner() {
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState(blankPlan);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPlans(await apiRequest("/moving-plans"));
    } catch (requestError) {
      setError(requestError.message || "Moving plans could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const taskStats = useMemo(() => plans.reduce((stats, plan) => {
    const tasks = plan.checklist || [];
    stats.total += tasks.length;
    stats.completed += tasks.filter((task) => task.completed).length;
    return stats;
  }, { total: 0, completed: 0 }), [plans]);

  function updateField(event) {
    const { name, value } = event.target;
    if (name.startsWith("expense.")) {
      const category = name.slice("expense.".length);
      setForm((current) => ({
        ...current,
        estimatedExpenses: { ...current.estimatedExpenses, [category]: value },
      }));
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateTask(index, changes) {
    setForm((current) => ({
      ...current,
      checklist: current.checklist.map((task, taskIndex) => taskIndex === index ? { ...task, ...changes } : task),
    }));
  }

  async function submitPlan(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await apiRequest(editingId ? `/moving-plans/${editingId}` : "/moving-plans", {
        method: editingId ? "PATCH" : "POST",
        body: form,
      });
      setPlans((current) => editingId
        ? current.map((plan) => plan._id === editingId ? result.plan : plan)
        : [result.plan, ...current]);
      setForm(blankPlan());
      setEditingId("");
      setNotice(editingId ? "Your moving plan was updated." : "Your moving plan was saved.");
    } catch (requestError) {
      setError(requestError.message || "The moving plan could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function saveChecklist(plan, checklist) {
    setError("");
    try {
      const result = await apiRequest(`/moving-plans/${plan._id}`, {
        method: "PATCH",
        body: { ...planForm(plan), checklist },
      });
      setPlans((current) => current.map((item) => item._id === plan._id ? result.plan : item));
    } catch (requestError) {
      setError(requestError.message || "The checklist could not be updated.");
    }
  }

  async function deletePlan(plan) {
    if (!window.confirm(`Delete "${plan.title}" and its checklist?`)) return;
    setError("");
    try {
      await apiRequest(`/moving-plans/${plan._id}`, { method: "DELETE" });
      setPlans((current) => current.filter((item) => item._id !== plan._id));
      if (editingId === plan._id) {
        setEditingId("");
        setForm(blankPlan());
      }
      setNotice("Moving plan deleted.");
    } catch (requestError) {
      setError(requestError.message || "The moving plan could not be deleted.");
    }
  }

  return (
    <main className="moving-page">
      <section className="moving-hero">
        <div className="content-width moving-hero-layout">
          <div className="moving-hero-copy">
            <span className="eyebrow"><Truck size={15} /> MOVE WITH A PLAN</span>
            <h1>A smoother move, <span>step by step.</span></h1>
            <p>Keep dates, destinations, moving tasks, and your estimated costs together in one private workspace.</p>
            <div className="moving-hero-stats">
              <span><ClipboardCheck size={16} /> {taskStats.completed} of {taskStats.total} tasks complete</span>
              <span><CircleDollarSign size={16} /> Budget in PKR</span>
            </div>
          </div>
          <figure className="moving-hero-image">
            <ImageWithFallback
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85"
              alt="Bright living room ready for a new beginning"
              loading="lazy"
            />
            <figcaption><Truck size={17} /><span><strong>Make room for what’s next</strong><small>One move, thoughtfully organized</small></span></figcaption>
          </figure>
        </div>
      </section>

      <section className="content-width moving-content">
        <div className="moving-heading">
          <div><span className="eyebrow">YOUR RELOCATION WORKSPACE</span><h2>{editingId ? "Update your moving plan" : "Create a moving plan"}</h2><p>Save a plan and come back to update tasks or revise your budget.</p></div>
        </div>
        {error && <p className="moving-alert" role="alert">{error}</p>}
        {notice && <p className="moving-notice" role="status">{notice}</p>}

        <form className="moving-form" onSubmit={submitPlan}>
          <div className="moving-form-grid">
            <label className="moving-wide">Plan name<input name="title" value={form.title} onChange={updateField} required minLength="3" maxLength="120" placeholder="e.g. Our move to Lahore" /></label>
            <label>Moving date<input name="movingDate" type="date" value={form.movingDate} onChange={updateField} required /></label>
            <label>Moving from<input name="origin" value={form.origin} onChange={updateField} required minLength="2" maxLength="160" placeholder="Area, city" /></label>
            <label>Moving to<input name="destination" value={form.destination} onChange={updateField} required minLength="2" maxLength="160" placeholder="Area, city" /></label>
          </div>
          <div className="moving-costs">
            <h3><Wallet size={17} /> Estimated expenses <span>PKR</span></h3>
            <div className="moving-form-grid">
              {[
                ["packing", "Packing supplies"],
                ["transport", "Transport & movers"],
                ["utilities", "Utility setup"],
                ["other", "Other expenses"],
              ].map(([key, label]) => (
                <label key={key}>{label}<input name={`expense.${key}`} type="number" min="0" max="2000000000" step="1" value={form.estimatedExpenses[key]} onChange={updateField} /></label>
              ))}
            </div>
            <p className="moving-budget-total">Estimated total <strong>{currency.format(totalBudget(form.estimatedExpenses))}</strong></p>
          </div>
          <div className="moving-checklist-editor">
            <div className="moving-subheading"><h3><ClipboardCheck size={17} /> Moving checklist</h3><button className="button button-outline" type="button" onClick={() => setForm((current) => ({ ...current, checklist: [...current.checklist, { title: "", completed: false }] }))} disabled={form.checklist.length >= 50}><Plus size={15} /> Add task</button></div>
            {form.checklist.map((task, index) => (
              <div className="moving-task-edit" key={task._id || `new-${index}`}>
                <input aria-label={`Checklist task ${index + 1}`} value={task.title} onChange={(event) => updateTask(index, { title: event.target.value })} required maxLength="160" placeholder="Add a moving task" />
                <label className="moving-task-check"><input type="checkbox" checked={task.completed} onChange={(event) => updateTask(index, { completed: event.target.checked })} /><span>Done</span></label>
                <button className="moving-remove-task" type="button" aria-label={`Remove task ${index + 1}`} onClick={() => setForm((current) => ({ ...current, checklist: current.checklist.filter((_, taskIndex) => taskIndex !== index) }))}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <label className="moving-notes-label">Notes (optional)<textarea name="notes" value={form.notes} onChange={updateField} maxLength="2000" rows="3" placeholder="Add reminders, access details, or anything else to remember." /></label>
          <div className="moving-form-actions">
            {editingId && <button className="button button-outline" type="button" onClick={() => { setEditingId(""); setForm(blankPlan()); }}>Cancel edit</button>}
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving plan…" : editingId ? "Save changes" : "Save moving plan"}</button>
          </div>
        </form>

        <div className="moving-plans-heading"><div><span className="eyebrow">SAVED PLANS</span><h2>Your moving plans</h2></div><span>{plans.length} {plans.length === 1 ? "plan" : "plans"}</span></div>
        {loading ? <p className="moving-loading" role="status">Loading your saved plans…</p> : plans.length ? (
          <div className="moving-plan-grid">
            {plans.map((plan) => {
              const totalTasks = plan.checklist?.length || 0;
              const doneTasks = plan.checklist?.filter((task) => task.completed).length || 0;
              return (
                <article className="moving-plan-card" key={plan._id}>
                  <div className="moving-plan-top">
                    <span className="moving-plan-date"><CalendarDays size={15} />{new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${plan.movingDate}T00:00:00.000Z`))}</span>
                    <div className="moving-card-actions">
                      <button type="button" aria-label={`Edit ${plan.title}`} onClick={() => { setEditingId(plan._id); setForm(planForm(plan)); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil size={15} /></button>
                      <button type="button" aria-label={`Delete ${plan.title}`} onClick={() => deletePlan(plan)}><Trash2 size={15} /></button>
                    </div>
                  </div>
                  <h3>{plan.title}</h3>
                  <p className="moving-route"><span><MapPin size={14} />{plan.origin}</span><b>→</b><span><MapPin size={14} />{plan.destination}</span></p>
                  <div className="moving-card-budget"><span>Estimated moving budget</span><strong>{currency.format(totalBudget(plan.estimatedExpenses))}</strong></div>
                  <div className="moving-progress-label"><span>Checklist progress</span><strong>{doneTasks}/{totalTasks}</strong></div>
                  <div className="moving-progress"><span style={{ width: `${totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0}%` }} /></div>
                  <div className="moving-plan-tasks">
                    {plan.checklist?.length ? plan.checklist.map((task) => (
                      <label className={`moving-plan-task ${task.completed ? "task-done" : ""}`} key={task._id}>
                        <input type="checkbox" checked={task.completed} onChange={(event) => saveChecklist(plan, plan.checklist.map((item) => item._id === task._id ? { ...item, completed: event.target.checked } : item))} />
                        <span>{task.completed && <Check size={13} />}</span><span>{task.title}</span>
                      </label>
                    )) : <p className="moving-no-tasks">No checklist tasks yet. Edit this plan to add some.</p>}
                  </div>
                  {plan.notes && <details className="moving-plan-notes"><summary>View notes</summary><p>{plan.notes}</p></details>}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="moving-empty"><span><Truck size={22} /></span><h3>No plans saved yet</h3><p>Create a plan above to keep your moving date, destination, checklist, and expense estimate together.</p></div>
        )}
      </section>
    </main>
  );
}
