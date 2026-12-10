import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  ClipboardList,
  MapPin,
  ShieldCheck,
  Wrench
} from "lucide-react";
import { apiRequest, downloadPrivateFile } from "../services/apiClient.js";
import { formatPkr } from "../services/propertyTools.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { useEstate } from "../contexts/EstateContext.jsx";

const BASE_TABS = [
  { id: "maintenance", label: "Maintenance", icon: Wrench },
  { id: "visits", label: "Visits & bookings", icon: CalendarDays },
  { id: "locations", label: "Location intelligence", icon: MapPin },
];
const OWNER_TABS = [
  { id: "properties", label: "Properties", icon: Building2 },
  { id: "verification", label: "Verification", icon: ShieldCheck },
];
const ADMIN_TABS = [
  { id: "analytics", label: "Analytics & audit", icon: Activity },
];
const TIME_SLOTS = ["Morning", "Afternoon", "Evening"];

function todayDate() {
  return new Date(Date.now() + 24 * 60 * 60 * 1000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function propertyName(property) {
  return property?.name || property?.title || "Property";
}

function dateLabel(date) {
  if (!date) return "Date not set";
  return new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(new Date(`${date}T00:00:00`));
}

function statusLabel(status = "pending") {
  return status.replaceAll("_", " ");
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function EmptyTable({ text }) {
  return <p className="management-empty">{text}</p>;
}

export default function ManagementCenter() {
  const { user } = useAuth();
  const { refreshServerProperties } = useEstate();
  const isAdmin = user.role === "admin";
  const isOwner = ["admin", "agent"].includes(user.role);
  const isMaintenance = user.role === "maintenance";
  const tabs = useMemo(() => [
    ...(isOwner ? OWNER_TABS : []),
    ...BASE_TABS,
    ...(isAdmin ? ADMIN_TABS : []),
  ], [isAdmin, isOwner]);
  const [activeTab, setActiveTab] = useState(isOwner ? "properties" : "maintenance");
  const [data, setData] = useState({
    properties: [],
    publicProperties: [],
    verifications: [],
    maintenance: [],
    visits: [],
    locations: [],
    analytics: null,
    audit: [],
    staff: [],
    customers: [],
  });
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [availableVisitSlots, setAvailableVisitSlots] = useState([]);
  const [availabilityError, setAvailabilityError] = useState("");
  const [propertyForm, setPropertyForm] = useState({
    name: "", address: "", location: "", type: "House", transactionType: "Buy",
    amount: "", monthlyRent: "", bedrooms: "3", bathrooms: "2", area: "", description: "",
  });
  const [verificationForm, setVerificationForm] = useState({ propertyId: "", document: null });
  const [maintenanceForm, setMaintenanceForm] = useState({
    propertyId: "", category: "General Maintenance", description: "", images: [],
  });
  const [visitForm, setVisitForm] = useState({
    propertyId: "", visitDate: "", timeSlot: "", contactName: user.name, contactPhone: user.phone || "",
  });
  const [availabilityForm, setAvailabilityForm] = useState({
    propertyId: "", date: "", slots: ["Morning", "Afternoon", "Evening"],
  });
  const [tenantForm, setTenantForm] = useState({ propertyId: "", email: "" });
  const [reviewForms, setReviewForms] = useState({});
  const [maintenanceEdits, setMaintenanceEdits] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    const calls = [
      ["publicProperties", "/properties", false],
      ["visits", "/visits", true],
      ["maintenance", "/maintenance", true],
      ["locations", "/insights/locations", true],
    ];
    if (isOwner) {
      calls.push(["properties", "/properties/mine", true]);
      calls.push(["verifications", isAdmin ? "/verifications" : "/verifications/mine", true]);
    }
    if (isAdmin) {
      calls.push(["analytics", "/insights/dashboard", true]);
      calls.push(["audit", "/insights/audit?limit=50", true]);
      calls.push(["staff", "/auth/users?role=maintenance", true]);
      calls.push(["customers", "/auth/users?role=customer", true]);
    }
    const results = await Promise.all(calls.map(async ([key, path, authenticated]) => {
      try {
        return { key, value: await apiRequest(path, { authenticated }) };
      } catch (error) {
        return { key, error: `${key}: ${error.message}` };
      }
    }));
    setData((current) => results.reduce((updated, result) => (
      result.error ? updated : { ...updated, [result.key]: result.value }
    ), current));
    setErrors(results.filter((result) => result.error).map((result) => result.error));
    await refreshServerProperties();
    setLoading(false);
  }, [isAdmin, isOwner, refreshServerProperties]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!visitForm.propertyId || !visitForm.visitDate) {
      setAvailableVisitSlots([]);
      setAvailabilityError("");
      return undefined;
    }
    let active = true;
    apiRequest(`/visits/availability/${visitForm.propertyId}?date=${encodeURIComponent(visitForm.visitDate)}`)
      .then((result) => {
        if (active) {
          setAvailableVisitSlots(result.slots);
          setAvailabilityError("");
        }
      })
      .catch((error) => {
        if (active) {
          setAvailableVisitSlots([]);
          setAvailabilityError(error.message);
        }
      });
    return () => { active = false; };
  }, [visitForm.propertyId, visitForm.visitDate]);

  async function perform(action, message) {
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await action();
      await loadData();
      setNotice(message);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusy(false);
    }
  }

  function updatePropertyForm(event) {
    const { name, value } = event.target;
    setPropertyForm((current) => ({ ...current, [name]: value }));
  }

  async function createProperty(event) {
    event.preventDefault();
    await perform(async () => {
      await apiRequest("/properties", {
        method: "POST",
        body: {
          ...propertyForm,
          amount: Number(propertyForm.amount) || 0,
          monthlyRent: Number(propertyForm.monthlyRent) || 0,
          bedrooms: Number(propertyForm.bedrooms) || 0,
          bathrooms: Number(propertyForm.bathrooms) || 0,
          area: Number(propertyForm.area) || 0,
        },
      });
      setPropertyForm({
        name: "", address: "", location: "", type: "House", transactionType: "Buy",
        amount: "", monthlyRent: "", bedrooms: "3", bathrooms: "2", area: "", description: "",
      });
    }, "Property saved to the server.");
  }

  async function submitVerification(event) {
    event.preventDefault();
    if (!verificationForm.document) {
      setActionError("Select an ownership document.");
      return;
    }
    const formElement = event.currentTarget;
    const body = new FormData();
    body.append("propertyId", verificationForm.propertyId);
    body.append("document", verificationForm.document);
    await perform(async () => {
      await apiRequest("/verifications", { method: "POST", body });
      setVerificationForm({ propertyId: "", document: null });
      formElement.reset();
    }, "Verification request submitted securely.");
  }

  async function submitMaintenance(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const body = new FormData();
    body.append("propertyId", maintenanceForm.propertyId);
    body.append("category", maintenanceForm.category);
    body.append("description", maintenanceForm.description);
    maintenanceForm.images.forEach((image) => body.append("images", image));
    await perform(async () => {
      await apiRequest("/maintenance", { method: "POST", body });
      setMaintenanceForm({ propertyId: "", category: "General Maintenance", description: "", images: [] });
      formElement.reset();
    }, "Maintenance request submitted.");
  }

  async function submitVisit(event) {
    event.preventDefault();
    await perform(async () => {
      await apiRequest("/visits", { method: "POST", body: visitForm });
      setVisitForm((current) => ({ ...current, visitDate: "", timeSlot: "" }));
    }, "Visit request submitted.");
  }

  async function updateVisit(visit, status) {
    const form = reviewForms[visit._id] || {};
    const body = { status, remarks: form.remarks || "" };
    if (status === "rescheduled") {
      body.visitDate = form.visitDate;
      body.timeSlot = form.timeSlot;
    }
    await perform(
      () => apiRequest(`/visits/${visit._id}`, { method: "PATCH", body }),
      `Visit ${status}.`,
    );
  }

  async function cancelVisit(visit) {
    await perform(
      () => apiRequest(`/visits/${visit._id}`, { method: "DELETE" }),
      "Visit request cancelled.",
    );
  }

  async function setAvailability(event) {
    event.preventDefault();
    await perform(
      () => apiRequest("/visits/availability", { method: "PUT", body: availabilityForm }),
      "Available visit slots updated.",
    );
  }

  async function assignTenant(event) {
    event.preventDefault();
    await perform(
      () => apiRequest(`/properties/${tenantForm.propertyId}/tenants`, {
        method: "PUT",
        body: { email: tenantForm.email, enabled: true },
      }),
      "Tenant assigned to the property.",
    );
  }

  async function reviewVerification(verification, status) {
    const form = reviewForms[verification._id] || {};
    await perform(
      () => apiRequest(`/verifications/${verification._id}`, {
        method: "PATCH",
        body: { status, remarks: form.remarks || "" },
      }),
      `Property verification ${status}.`,
    );
  }

  async function updateMaintenance(request) {
    const edit = maintenanceEdits[request._id] || {};
    await perform(
      () => apiRequest(`/maintenance/${request._id}`, {
        method: "PATCH",
        body: {
          status: edit.status || request.status,
          resolutionNotes: edit.resolutionNotes ?? request.resolutionNotes ?? "",
          ...(edit.assignedTo ? { assignedTo: edit.assignedTo } : {}),
        },
      }),
      "Maintenance request updated.",
    );
  }

  function renderProperties() {
    return (
      <>
        <section className="management-panel">
          <div className="management-panel-heading"><div><h2>{isAdmin ? "Property portfolio" : "Add a property"}</h2><p>Listings are stored in MongoDB and associated with your account.</p></div></div>
          {isAdmin ? (
            <div className="management-table-wrap"><table className="management-table"><thead><tr><th>Property</th><th>Owner</th><th>Type</th><th>Status</th><th>Verification</th></tr></thead>
              <tbody>{data.properties.map((property) => <tr key={property._id}><td>{property.name}<small>{property.location || property.address}</small></td><td>{property.ownerId?.name || property.ownerId || "—"}</td><td>{property.transactionType} · {property.type}</td><td>{statusLabel(property.status)}</td><td>{statusLabel(property.verificationStatus)}</td></tr>)}</tbody></table>
              {!data.properties.length && <EmptyTable text="No server-managed properties yet." />}
            </div>
          ) : (
            <>
              <form className="management-form" onSubmit={createProperty}>
                <label>Property name<input name="name" value={propertyForm.name} onChange={updatePropertyForm} required maxLength={120} /></label>
                <label>Property type<select name="type" value={propertyForm.type} onChange={updatePropertyForm}><option>House</option><option>Villa</option><option>Apartment</option><option>Commercial</option></select></label>
                <label>Transaction<select name="transactionType" value={propertyForm.transactionType} onChange={updatePropertyForm}><option>Buy</option><option>Rent</option></select></label>
                <label>Address<input name="address" value={propertyForm.address} onChange={updatePropertyForm} required maxLength={240} /></label>
                <label>Area / city<input name="location" value={propertyForm.location} onChange={updatePropertyForm} required maxLength={240} /></label>
                <label>Asking price (PKR)<input name="amount" type="number" min="0" value={propertyForm.amount} onChange={updatePropertyForm} /></label>
                <label>Monthly rent (PKR)<input name="monthlyRent" type="number" min="0" value={propertyForm.monthlyRent} onChange={updatePropertyForm} /></label>
                <label>Bedrooms<input name="bedrooms" type="number" min="0" max="30" value={propertyForm.bedrooms} onChange={updatePropertyForm} /></label>
                <label>Bathrooms<input name="bathrooms" type="number" min="0" max="30" value={propertyForm.bathrooms} onChange={updatePropertyForm} /></label>
                <label>Area (sqft)<input name="area" type="number" min="0" value={propertyForm.area} onChange={updatePropertyForm} /></label>
                <label className="management-wide">Description<textarea name="description" rows="3" maxLength={1200} value={propertyForm.description} onChange={updatePropertyForm} /></label>
                <button className="button button-primary" disabled={busy}>Save property</button>
              </form>
              {data.properties.length > 0 && <div className="management-table-wrap"><table className="management-table"><thead><tr><th>Property</th><th>Type</th><th>Price / rent</th><th>Status</th><th>Verification</th></tr></thead>
                <tbody>{data.properties.map((property) => <tr key={property._id}><td>{property.name}<small>{property.location || property.address}</small></td><td>{property.transactionType} · {property.type}</td><td>{property.transactionType === "Rent" ? formatPkr(property.monthlyRent) + " / mo" : formatPkr(property.amount)}</td><td>{statusLabel(property.status)}</td><td>{statusLabel(property.verificationStatus)}</td></tr>)}</tbody></table></div>}
            </>
          )}
          {isAdmin && <form className="management-inline-form" onSubmit={assignTenant}>
            <strong>Assign a tenant</strong>
            <select aria-label="Select property" required value={tenantForm.propertyId} onChange={(event) => setTenantForm((current) => ({ ...current, propertyId: event.target.value }))}>
              <option value="">Select a property</option>{data.properties.map((property) => <option value={property._id} key={property._id}>{property.name}</option>)}
            </select>
            <select aria-label="Select tenant account" required value={tenantForm.email} onChange={(event) => setTenantForm((current) => ({ ...current, email: event.target.value }))}>
              <option value="">Select a customer</option>{data.customers.map((customer) => <option value={customer.email} key={customer.id}>{customer.name} · {customer.email}</option>)}
            </select>
            <button type="submit" className="button button-outline" disabled={busy}>Assign tenant</button>
          </form>}
        </section>
      </>
    );
  }

  function renderVerification() {
    return (
      <>
        {isOwner && !isAdmin && <section className="management-panel">
          <div className="management-panel-heading"><div><h2>Submit ownership documents</h2><p>Documents are stored privately in MongoDB and are only downloadable by you or an administrator.</p></div></div>
          <form className="management-inline-form" onSubmit={submitVerification}>
            <select required aria-label="Property to verify" value={verificationForm.propertyId} onChange={(event) => setVerificationForm((current) => ({ ...current, propertyId: event.target.value }))}>
              <option value="">Choose one of your properties</option>{data.properties.map((property) => <option value={property._id} key={property._id}>{property.name} · {property.location}</option>)}
            </select>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required onChange={(event) => setVerificationForm((current) => ({ ...current, document: event.target.files?.[0] || null }))} />
            <button className="button button-primary" disabled={busy}>Submit for review</button>
          </form>
        </section>}
        <section className="management-panel">
          <div className="management-panel-heading"><div><h2>{isAdmin ? "Review verification requests" : "Verification history"}</h2><p>Each review action is recorded in the audit log.</p></div></div>
          <div className="management-list">{data.verifications.map((item) => {
            const property = item.propertyId || item.property;
            return <article className="management-list-item" key={item._id || item.id}>
              <div><strong>{propertyName(property)}</strong><small>{property?.address || property?.location || item.ownerId?.email || "Property owner"}</small>
                <span className={`management-status status-${item.status}`}>{statusLabel(item.status)}</span>
                {item.remarks && <p className="management-note">{item.remarks}</p>}
              </div>
              <div className="management-actions">
                <button className="button button-outline" type="button" onClick={() => downloadPrivateFile(`/verifications/${item._id}/document`)} disabled={busy}>Download private document</button>
                {isAdmin && item.status === "pending" && <>
                  <input aria-label="Review remarks" placeholder="Remarks (required for rejection)" value={reviewForms[item._id]?.remarks || ""} onChange={(event) => setReviewForms((current) => ({ ...current, [item._id]: { ...current[item._id], remarks: event.target.value } }))} />
                  <button className="button button-primary" type="button" disabled={busy} onClick={() => reviewVerification(item, "verified")}>Approve</button>
                  <button className="button button-danger" type="button" disabled={busy} onClick={() => reviewVerification(item, "rejected")}>Reject</button>
                </>}
              </div>
            </article>;
          })}
          {!data.verifications.length && <EmptyTable text="No verification submissions yet." />}
          </div>
        </section>
      </>
    );
  }

  function renderMaintenance() {
    return (
      <>
        {!isMaintenance && <section className="management-panel">
          <div className="management-panel-heading"><div><h2>Report a maintenance issue</h2><p>Requests are limited to properties assigned to your account.</p></div></div>
          <form className="management-form" onSubmit={submitMaintenance}>
            <label>Property<select required value={maintenanceForm.propertyId} onChange={(event) => setMaintenanceForm((current) => ({ ...current, propertyId: event.target.value }))}>
              <option value="">Select property</option>{data.publicProperties.map((property) => <option key={property._id || property.id} value={property._id || property.id}>{property.name} · {property.location || property.address}</option>)}
            </select></label>
            <label>Category<select value={maintenanceForm.category} onChange={(event) => setMaintenanceForm((current) => ({ ...current, category: event.target.value }))}>
              <option>Water Leakage</option><option>Electricity</option><option>Plumbing</option><option>General Maintenance</option>
            </select></label>
            <label className="management-wide">Description<textarea required minLength={10} maxLength={2000} rows="4" value={maintenanceForm.description} onChange={(event) => setMaintenanceForm((current) => ({ ...current, description: event.target.value }))} /></label>
            <label className="management-wide">Supporting images (JPEG/PNG, up to 5 files)<input type="file" accept="image/jpeg,image/png" multiple onChange={(event) => setMaintenanceForm((current) => ({ ...current, images: Array.from(event.target.files || []).slice(0, 5) }))} /></label>
            <button className="button button-primary" disabled={busy}>Submit request</button>
          </form>
        </section>}
        <section className="management-panel">
          <div className="management-panel-heading"><div><h2>{isAdmin || isMaintenance ? "Maintenance queue" : "My maintenance requests"}</h2><p>Track status changes, assignments and resolution notes.</p></div></div>
          <div className="management-list">{data.maintenance.map((item) => <article className="management-list-item" key={item._id}>
            <div><strong>{item.category} · {propertyName(item.propertyId)}</strong><small>{item.tenantId?.name || "Tenant"} · {dateLabel(item.createdAt?.slice(0, 10))}</small><p className="management-note">{item.description}</p>
              {item.resolutionNotes && <p className="management-note"><strong>Resolution:</strong> {item.resolutionNotes}</p>}
              <span className={`management-status status-${item.status}`}>{statusLabel(item.status)}</span>
              {item.history?.length > 0 && <details className="management-history"><summary>History ({item.history.length})</summary>{item.history.map((entry, index) => <small key={`${entry.at}-${index}`}>{statusLabel(entry.status)} · {entry.note} · {dateLabel(entry.at?.slice(0, 10))}</small>)}</details>}
            </div>
            <div className="management-actions">
              {item.imageIds?.map((imageId) => <button className="button button-outline" type="button" key={imageId} onClick={() => downloadPrivateFile(`/maintenance/${item._id}/images/${imageId}`)} disabled={busy}>Download image</button>)}
              {(isAdmin || isMaintenance) && <>
                <select aria-label="Update complaint status" value={maintenanceEdits[item._id]?.status || item.status} onChange={(event) => setMaintenanceEdits((current) => ({ ...current, [item._id]: { ...current[item._id], status: event.target.value } }))}>
                  <option value="pending">Pending</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option>
                </select>
                {isAdmin && <select aria-label="Assign maintenance staff" value={maintenanceEdits[item._id]?.assignedTo || ""} onChange={(event) => setMaintenanceEdits((current) => ({ ...current, [item._id]: { ...current[item._id], assignedTo: event.target.value } }))}>
                  <option value="">No staff assignment</option>{data.staff.map((staff) => <option value={staff.id} key={staff.id}>{staff.name}</option>)}
                </select>}
                <textarea aria-label="Resolution notes" placeholder="Resolution or update notes" value={maintenanceEdits[item._id]?.resolutionNotes ?? item.resolutionNotes ?? ""} onChange={(event) => setMaintenanceEdits((current) => ({ ...current, [item._id]: { ...current[item._id], resolutionNotes: event.target.value } }))} />
                <button className="button button-primary" type="button" disabled={busy} onClick={() => updateMaintenance(item)}>Save update</button>
              </>}
            </div>
          </article>)}
          {!data.maintenance.length && <EmptyTable text="No maintenance requests found." />}
          </div>
        </section>
      </>
    );
  }

  function renderVisits() {
    return (
      <>
        {isOwner && <section className="management-panel">
          <div className="management-panel-heading"><div><h2>Manage available visit slots</h2><p>Set date-specific slots; active requests cannot be removed from availability.</p></div></div>
          <form className="management-inline-form" onSubmit={setAvailability}>
            <select aria-label="Property for availability" required value={availabilityForm.propertyId} onChange={(event) => setAvailabilityForm((current) => ({ ...current, propertyId: event.target.value }))}>
              <option value="">Select property</option>{data.properties.map((property) => <option key={property._id} value={property._id}>{property.name}</option>)}
            </select>
            <input aria-label="Availability date" type="date" min={todayDate()} required value={availabilityForm.date} onChange={(event) => setAvailabilityForm((current) => ({ ...current, date: event.target.value }))} />
            <div className="slot-checkboxes">{TIME_SLOTS.map((slot) => <label key={slot}><input type="checkbox" checked={availabilityForm.slots.includes(slot)} onChange={(event) => setAvailabilityForm((current) => ({ ...current, slots: event.target.checked ? [...current.slots, slot] : current.slots.filter((item) => item !== slot) }))} />{slot}</label>)}</div>
            <button className="button button-outline" disabled={busy}>Save slots</button>
          </form>
        </section>}
        {!isOwner && !isAdmin && !isMaintenance && <section className="management-panel">
          <div className="management-panel-heading"><div><h2>Request a property visit</h2><p>Choose an available server-managed property and request a time.</p></div></div>
          <form className="management-form" onSubmit={submitVisit}>
            <label>Property<select required value={visitForm.propertyId} onChange={(event) => setVisitForm((current) => ({ ...current, propertyId: event.target.value, timeSlot: "" }))}>
              <option value="">Select property</option>{data.publicProperties.map((property) => <option key={property._id || property.id} value={property._id || property.id}>{property.name} · {property.location || property.address}</option>)}
            </select></label>
            <label>Date<input type="date" min={todayDate()} required value={visitForm.visitDate} onChange={(event) => setVisitForm((current) => ({ ...current, visitDate: event.target.value, timeSlot: "" }))} /></label>
            <label>Time slot<select required value={visitForm.timeSlot} onChange={(event) => setVisitForm((current) => ({ ...current, timeSlot: event.target.value }))} disabled={!availableVisitSlots.length}>
              <option value="">Select an available slot</option>{availableVisitSlots.map((slot) => <option key={slot}>{slot}</option>)}
            </select></label>
            {availabilityError && <p className="form-message form-message-error management-wide" role="alert">{availabilityError}</p>}
            <label>Contact name<input required minLength={2} maxLength={100} value={visitForm.contactName} onChange={(event) => setVisitForm((current) => ({ ...current, contactName: event.target.value }))} /></label>
            <label>Contact phone<input type="tel" required minLength={7} maxLength={24} value={visitForm.contactPhone} onChange={(event) => setVisitForm((current) => ({ ...current, contactPhone: event.target.value }))} /></label>
            <button className="button button-primary" disabled={busy}>Request visit</button>
          </form>
        </section>}
        <section className="management-panel">
          <div className="management-panel-heading"><div><h2>{isOwner || isAdmin ? "Visit requests" : "My visit requests"}</h2><p>Property owners can approve, reject or reschedule incoming requests.</p></div></div>
          <div className="management-list">{data.visits.map((visit) => {
            const property = visit.propertyId || {};
            const canReview = isAdmin || String(visit.ownerId?._id || visit.ownerId) === user.id;
            const review = reviewForms[visit._id] || {};
            return <article className="management-list-item" key={visit._id}>
              <div><strong>{propertyName(property)}</strong><small>{dateLabel(visit.visitDate)} · {visit.timeSlot} · {visit.requesterId?.name || "Requester"}</small>
                <span className={`management-status status-${visit.status}`}>{statusLabel(visit.status)}</span>
                {visit.remarks && <p className="management-note">{visit.remarks}</p>}
                {visit.history?.length > 0 && <details className="management-history"><summary>History ({visit.history.length})</summary>{visit.history.map((entry, index) => <small key={`${entry.at}-${index}`}>{statusLabel(entry.status)} · {entry.note} · {dateLabel(entry.at?.slice(0, 10))}</small>)}</details>}
              </div>
              <div className="management-actions">
                {canReview && visit.status !== "rejected" && visit.status !== "cancelled" && <>
                  <input placeholder="Remarks / reason" aria-label="Visit review remarks" value={review.remarks || ""} onChange={(event) => setReviewForms((current) => ({ ...current, [visit._id]: { ...current[visit._id], remarks: event.target.value } }))} />
                  <button type="button" className="button button-primary" disabled={busy} onClick={() => updateVisit(visit, "approved")}>Approve</button>
                  <button type="button" className="button button-danger" disabled={busy} onClick={() => updateVisit(visit, "rejected")}>Reject</button>
                  <input type="date" min={todayDate()} aria-label="Rescheduled date" value={review.visitDate || ""} onChange={(event) => setReviewForms((current) => ({ ...current, [visit._id]: { ...current[visit._id], visitDate: event.target.value } }))} />
                  <select aria-label="Rescheduled time slot" value={review.timeSlot || ""} onChange={(event) => setReviewForms((current) => ({ ...current, [visit._id]: { ...current[visit._id], timeSlot: event.target.value } }))}>
                    <option value="">New slot</option>{TIME_SLOTS.map((slot) => <option key={slot}>{slot}</option>)}
                  </select>
                  <button type="button" className="button button-outline" disabled={busy} onClick={() => updateVisit(visit, "rescheduled")}>Reschedule</button>
                </>}
                {String(visit.requesterId?._id || visit.requesterId) === user.id && ["requested", "approved", "rescheduled"].includes(visit.status)
                  && <button className="button button-outline" type="button" disabled={busy} onClick={() => cancelVisit(visit)}>Cancel request</button>}
              </div>
            </article>;
          })}
          {!data.visits.length && <EmptyTable text="No visit requests yet." />}
          </div>
        </section>
      </>
    );
  }

  function renderLocations() {
    return <section className="management-panel">
      <div className="management-panel-heading"><div><h2>Location intelligence</h2><p>Market snapshots from server listings. Public property search includes approximate city-level map pins; exact address geocoding is not configured.</p></div></div>
      <div className="management-table-wrap"><table className="management-table"><thead><tr><th>Area</th><th>Listings</th><th>Available</th><th>Average price</th><th>Average rent / month</th><th>Verified</th></tr></thead>
        <tbody>{data.locations.map((area) => <tr key={area.location}><td>{area.location}</td><td>{area.propertyCount}</td><td>{area.availableCount}</td><td>{formatPkr(area.averagePrice)}</td><td>{formatPkr(area.averageMonthlyRent)}</td><td>{area.verifiedCount}</td></tr>)}</tbody>
      </table>
      {!data.locations.length && <EmptyTable text="Location insights will appear when server-managed listings exist." />}
      </div>
    </section>;
  }

  function renderAnalytics() {
    const groups = data.analytics || {};
    const metrics = [
      ["Property status", groups.properties],
      ["Verifications", groups.verifications],
      ["Maintenance", groups.maintenance],
      ["Visits", groups.visits],
    ];
    return <>
      <section className="management-panel">
        <div className="management-panel-heading"><div><h2>Operational analytics</h2><p>Live status counts from MongoDB collections.</p></div><BadgeCheck size={18} /></div>
        <div className="management-analytics-grid">{metrics.map(([label, values]) => <article key={label}><h3>{label}</h3>
          {Object.entries(values || {}).map(([status, count]) => <p key={status}><span>{statusLabel(status)}</span><strong>{formatNumber(count)}</strong></p>)}
          {!values || !Object.keys(values).length ? <small>No records yet</small> : null}
        </article>)}</div>
      </section>
      <section className="management-panel">
        <div className="management-panel-heading"><div><h2>Audit log</h2><p>Recent property, verification, maintenance and visit actions.</p></div></div>
        <div className="management-table-wrap"><table className="management-table"><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Record</th></tr></thead><tbody>
          {data.audit.map((entry) => <tr key={entry._id}><td>{new Date(entry.createdAt).toLocaleString()}</td><td>{entry.actorId?.name || entry.actorId?.email || "Account"}</td><td>{entry.action}</td><td>{entry.entityType} · {entry.entityId}</td></tr>)}
        </tbody></table>
        {!data.audit.length && <EmptyTable text="Audit entries will appear when server actions are recorded." />}
        </div>
      </section>
    </>;
  }

  const renderActiveTab = () => {
    if (activeTab === "properties") return renderProperties();
    if (activeTab === "verification") return renderVerification();
    if (activeTab === "maintenance") return renderMaintenance();
    if (activeTab === "visits") return renderVisits();
    if (activeTab === "locations") return renderLocations();
    if (activeTab === "analytics") return renderAnalytics();
    return null;
  };

  return (
    <div className="management-center">
      <div className="management-intro"><span className="eyebrow">PROPERTY OPERATIONS</span>
        <h2>One workspace for your estate.</h2><p>Manage server-backed listings, reviews, service requests and bookings.</p>
      </div>
      <div className="management-tabs" role="tablist" aria-label="Property operations">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={activeTab === id} className={activeTab === id ? "active" : ""} onClick={() => setActiveTab(id)}><Icon size={16} />{label}</button>)}
      </div>
      {actionError && <p className="form-message form-message-error" role="alert">{actionError}</p>}
      {notice && <p className="form-message form-message-success" role="status">{notice}</p>}
      {errors.map((error) => <p className="form-message form-message-error" role="alert" key={error}>{error}</p>)}
      {loading ? <div className="management-loading" role="status">Loading property operations…</div> : renderActiveTab()}
    </div>
  );
}
