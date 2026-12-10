import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { properties as sampleProperties } from "../data/properties.js";
import { useAuth } from "./AuthContext.jsx";
import { readStoredJson, writeStoredJson } from "../services/browserStorage.js";
import { apiRequest } from "../services/apiClient.js";

const EstateContext = createContext(null);
const LISTINGS_KEY = "estatehub.user-listings.v1";
const PROFILE_KEY_PREFIX = "estatehub.profile.v1.";

function emptyProfile() {
  return { favorites: [], compare: [], recentlyViewed: [], visits: [], activities: [], notifications: [] };
}

function loadProfile(profileKey) {
  const saved = readStoredJson(`${PROFILE_KEY_PREFIX}${profileKey}`, emptyProfile());
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    throw new Error("Saved EstateHub profile data is not in a readable format.");
  }
  const defaults = emptyProfile();
  for (const key of Object.keys(defaults)) {
    if (!Array.isArray(saved[key])) throw new Error(`Saved EstateHub ${key} data is not in a readable format.`);
  }
  return { ...defaults, ...saved };
}

function loadListings() {
  const listings = readStoredJson(LISTINGS_KEY, []);
  if (!Array.isArray(listings)) throw new Error("Saved demo property listings are not in a readable format.");
  return listings;
}

function safeLoad(loader, fallback) {
  try {
    return { value: loader(), error: "" };
  } catch (error) {
    return { value: fallback, error: error.message };
  }
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatPrice(amount) {
  const croreValue = amount / 10000000;
  return `PKR ${croreValue.toLocaleString("en-PK", { maximumFractionDigits: 2 })} Crore`;
}

function adaptServerProperty(property) {
  const amount = Number(property.amount) || 0;
  const monthlyRent = Number(property.monthlyRent) || 0;
  const isRent = property.transactionType === "Rent";
  const image = property.image || "/property-placeholder.svg";
  const statusLabels = { available: "Available", occupied: "Occupied", maintenance: "Maintenance" };
  return {
    ...property,
    id: String(property._id || property.id),
    title: property.name,
    location: property.location || property.address,
    price: isRent ? `${formatPrice(monthlyRent).replace(" Crore", "")} / month` : formatPrice(amount),
    amount,
    beds: Number(property.bedrooms) || 0,
    baths: Number(property.bathrooms) || 0,
    area: String(Number(property.area) || 0),
    image,
    gallery: [image],
    tag: "Listing",
    verified: Boolean(property.verified || property.verificationStatus === "verified"),
    status: statusLabels[property.status] || "Available",
    listingType: property.transactionType || "Buy",
    createdAt: property.createdAt || new Date().toISOString(),
    description: property.description || "Contact EstateHub for details about this property.",
    amenities: [],
    yearBuilt: "Not specified",
    furnishing: "Not specified"
  };
}

function createListingRecord(input, user, existing = null) {
  const title = input.title?.trim();
  const location = input.location?.trim();
  const amount = Number(input.amount);
  if (!title || !location) throw new Error("Enter a property title and location.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a valid asking price.");
  if (!Number.isFinite(Number(input.area)) || Number(input.area) <= 0) throw new Error("Enter a valid property area.");
  const image = input.image?.trim() || "/property-placeholder.svg";
  const amenities = (input.amenities || "").split(",").map((item) => item.trim()).filter(Boolean);

  return {
    ...(existing || {}),
    id: existing?.id || makeId(),
    title,
    location,
    price: formatPrice(amount),
    amount,
    beds: Number(input.beds || 0),
    baths: Number(input.baths || 0),
    area: String(Number(input.area)),
    type: input.type,
    image,
    gallery: [image],
    tag: existing?.tag || "New",
    description: input.description.trim(),
    amenities,
    yearBuilt: input.yearBuilt?.trim() || "Not specified",
    furnishing: input.furnishing,
    verified: false,
    status: existing?.status || "Available",
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ownerEmail: user.email,
    ownerName: user.name
  };
}

function eventRecord(message, type) {
  return { id: makeId(), message, type, createdAt: new Date().toISOString() };
}

export function EstateProvider({ children }) {
  const { user, storageError: authStorageError } = useAuth();
  const profileKey = user?.email?.toLowerCase() || "guest";
  const [profileStore, setProfileStore] = useState(() => {
    const loaded = safeLoad(() => loadProfile(profileKey), emptyProfile());
    return { key: profileKey, data: loaded.value, error: loaded.error };
  });
  const [listingsStore, setListingsStore] = useState(() => {
    const loaded = safeLoad(loadListings, []);
    return { items: loaded.value, error: loaded.error };
  });
  const [serverProperties, setServerProperties] = useState([]);
  const [serverPropertiesError, setServerPropertiesError] = useState("");
  const dataStorageError = profileStore.error || listingsStore.error;

  const refreshServerProperties = useCallback(async () => {
    try {
      const records = await apiRequest("/properties", { authenticated: false });
      if (!Array.isArray(records)) throw new Error("The property service returned an invalid listing collection.");
      setServerProperties(records.map(adaptServerProperty));
      setServerPropertiesError("");
      return true;
    } catch (error) {
      setServerPropertiesError(error.message);
      return false;
    }
  }, []);

  useEffect(() => {
    refreshServerProperties();
  }, [refreshServerProperties]);

  useEffect(() => {
    if (profileStore.key !== profileKey) {
      const loaded = safeLoad(() => loadProfile(profileKey), emptyProfile());
      setProfileStore({ key: profileKey, data: loaded.value, error: loaded.error });
    }
  }, [profileKey, profileStore.key]);

  useEffect(() => {
    if (profileStore.key !== profileKey || profileStore.error) return;
    try {
      writeStoredJson(`${PROFILE_KEY_PREFIX}${profileKey}`, profileStore.data);
    } catch (error) {
      setProfileStore((current) => ({ ...current, error: error.message }));
    }
  }, [profileKey, profileStore]);

  useEffect(() => {
    if (listingsStore.error) return;
    try {
      writeStoredJson(LISTINGS_KEY, listingsStore.items);
    } catch (error) {
      setListingsStore((current) => ({ ...current, error: error.message }));
    }
  }, [listingsStore]);

  const allProperties = useMemo(
    () => [...serverProperties, ...sampleProperties, ...listingsStore.items],
    [serverProperties, listingsStore.items]
  );
  const profileData = profileStore.key === profileKey ? profileStore.data : emptyProfile();
  const userListings = user ? listingsStore.items.filter((item) => item.ownerEmail === user.email) : [];
  const favoriteProperties = allProperties.filter((item) => profileData.favorites.includes(item.id));
  const compareProperties = allProperties.filter((item) => profileData.compare.includes(item.id));
  const recentlyViewedProperties = profileData.recentlyViewed
    .map((id) => allProperties.find((item) => item.id === id))
    .filter(Boolean);

  function updateProfileData(update) {
    setProfileStore((current) => current.key === profileKey
      ? { ...current, data: update(current.data) }
      : current);
  }

  function recordActivity(message, type = "activity") {
    const event = eventRecord(message, type);
    updateProfileData((current) => ({
      ...current,
      activities: [event, ...current.activities].slice(0, 12),
      notifications: [{ ...event, read: false }, ...current.notifications].slice(0, 12)
    }));
  }

  function toggleFavorite(id) {
    const property = allProperties.find((item) => item.id === id);
    if (!property) throw new Error("This property is no longer available.");
    const saved = profileData.favorites.includes(id);
    updateProfileData((current) => ({
      ...current,
      favorites: saved ? current.favorites.filter((item) => item !== id) : [id, ...current.favorites]
    }));
    recordActivity(saved ? `Removed ${property.title} from favorites.` : `Saved ${property.title} to favorites.`, "favorite");
  }

  function toggleCompare(id) {
    const property = allProperties.find((item) => item.id === id);
    if (!property) return { ok: false, message: "This property is no longer available." };
    if (profileData.compare.includes(id)) {
      updateProfileData((current) => ({ ...current, compare: current.compare.filter((item) => item !== id) }));
      return { ok: true, message: `${property.title} removed from compare.` };
    }
    if (profileData.compare.length >= 4) {
      return { ok: false, message: "Compare up to four properties at a time." };
    }
    updateProfileData((current) => ({ ...current, compare: [...current.compare, id] }));
    return { ok: true, message: `${property.title} added to compare.` };
  }

  function markViewed(id) {
    if (!allProperties.some((item) => item.id === id)) return;
    updateProfileData((current) => ({
      ...current,
      recentlyViewed: [id, ...current.recentlyViewed.filter((item) => item !== id)].slice(0, 8)
    }));
  }

  async function scheduleVisit({ propertyId, date, time, contactName, contactPhone }) {
    if (!user) throw new Error("Sign in to schedule a visit.");
    const property = allProperties.find((item) => item.id === propertyId);
    if (!property) throw new Error("This property is no longer available.");
    if ((property.status || "Available") !== "Available") throw new Error("This property is not currently available for visits.");
    const visitDate = new Date(`${date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (!date || Number.isNaN(visitDate.getTime()) || visitDate < today || !time) {
      throw new Error("Choose a valid future date and a preferred time for your visit.");
    }
    if (/^[a-f\d]{24}$/i.test(String(propertyId))) {
      const result = await apiRequest("/visits", {
        method: "POST",
        body: {
          propertyId,
          visitDate: date,
          timeSlot: time,
          contactName: contactName?.trim() || user.name,
          contactPhone: contactPhone?.trim() || user.phone || ""
        }
      });
      const visit = {
        id: result.visit._id,
        propertyId,
        propertyTitle: property.title,
        location: property.location,
        date,
        time,
        status: "Requested",
        ownerEmail: user.email,
        serverManaged: true,
        createdAt: new Date().toISOString()
      };
      updateProfileData((current) => ({ ...current, visits: [visit, ...current.visits] }));
      recordActivity(`Requested a visit for ${property.title}.`, "visit");
      return visit;
    }
    const visit = {
      id: makeId(),
      propertyId,
      propertyTitle: property.title,
      location: property.location,
      date,
      time,
      status: "Requested",
      ownerEmail: user.email,
      createdAt: new Date().toISOString()
    };
    updateProfileData((current) => ({ ...current, visits: [visit, ...current.visits] }));
    recordActivity(`Requested a visit for ${property.title}.`, "visit");
    return visit;
  }

  async function cancelVisit(visitId) {
    const visit = profileData.visits.find((item) => item.id === visitId);
    if (!visit || visit.ownerEmail !== user?.email) throw new Error("This visit could not be found in your account.");
    if (visit.serverManaged) await apiRequest(`/visits/${visitId}`, { method: "DELETE" });
    updateProfileData((current) => ({
      ...current,
      visits: current.visits.map((item) => item.id === visitId ? { ...item, status: "Cancelled" } : item)
    }));
    recordActivity(`Cancelled the visit for ${visit.propertyTitle}.`, "visit");
  }

  function createListing(input) {
    if (!user) throw new Error("Sign in to create a property listing.");
    const listing = createListingRecord(input, user);
    setListingsStore((current) => ({ ...current, items: [listing, ...current.items] }));
    recordActivity(`Created the listing ${listing.title}.`, "listing");
    return listing;
  }

  function updateListing(id, input) {
    if (!user) throw new Error("Sign in to edit a property listing.");
    const existing = listingsStore.items.find((item) => String(item.id) === String(id));
    if (!existing || existing.ownerEmail !== user.email) {
      throw new Error("You can only edit listings created by your account.");
    }
    const updated = createListingRecord(input, user, existing);
    setListingsStore((current) => ({
      ...current,
      items: current.items.map((item) => String(item.id) === String(id) ? updated : item)
    }));
    recordActivity(`Updated the listing ${updated.title}.`, "listing");
    return updated;
  }

  function deleteListing(id) {
    if (!user) throw new Error("Sign in to remove a property listing.");
    const listing = listingsStore.items.find((item) => String(item.id) === String(id));
    if (!listing || listing.ownerEmail !== user.email) {
      throw new Error("You can only delete listings created by your account.");
    }
    setListingsStore((current) => ({
      ...current,
      items: current.items.filter((item) => String(item.id) !== String(id))
    }));
    updateProfileData((current) => ({
      ...current,
      favorites: current.favorites.filter((item) => String(item) !== String(id)),
      compare: current.compare.filter((item) => String(item) !== String(id)),
      recentlyViewed: current.recentlyViewed.filter((item) => String(item) !== String(id))
    }));
    recordActivity(`Deleted the listing ${listing.title}.`, "listing");
  }

  function markNotificationsRead() {
    updateProfileData((current) => ({
      ...current,
      notifications: current.notifications.map((item) => ({ ...item, read: true }))
    }));
  }

  const value = useMemo(() => ({
    properties: allProperties,
    favorites: profileData.favorites,
    favoriteProperties,
    compareIds: profileData.compare,
    compareProperties,
    recentlyViewedProperties,
    visits: profileData.visits,
    activities: profileData.activities,
    notifications: profileData.notifications,
    unreadNotifications: profileData.notifications.filter((item) => !item.read).length,
    userListings,
    storageError: dataStorageError || authStorageError,
    serverPropertiesError,
    refreshServerProperties,
    toggleFavorite,
    toggleCompare,
    markViewed,
    scheduleVisit,
    cancelVisit,
    createListing,
    updateListing,
    deleteListing,
    markNotificationsRead
  }), [allProperties, profileData, favoriteProperties, compareProperties, recentlyViewedProperties, userListings, dataStorageError, authStorageError, serverPropertiesError, refreshServerProperties]);

  return <EstateContext.Provider value={value}>{children}</EstateContext.Provider>;
}

export function useEstate() {
  const context = useContext(EstateContext);
  if (!context) throw new Error("useEstate must be used within EstateProvider.");
  return context;
}
