import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { collection, doc, onSnapshot, type Firestore } from "firebase/firestore";
import { readChild } from "./children";
import { ComparisonPanel, MinutesTable, minutesOf, minutesText } from "./comparison/ComparisonPanel";
import { defaultDeparture, resolveDeparture } from "./comparison/departure";
import { rankStays } from "./comparison/ranking";
import { useMatrix, type MatrixState } from "./comparison/useMatrix";
import type { LatLng, Mode } from "./google/adapter";
import { InterestsPanel, type Interest } from "./interests/InterestsPanel";
import { MembersPanel } from "./members/MembersPanel";
import { pinLook, type Place } from "./places/places";
import { AddPlace, InterestChips, PlaceCard, type Draft } from "./places/PlacesPanel";
import { STAY_RED, type Stay } from "./stays/stays";
import { AddStay, StayCard } from "./stays/StaysPanel";
import { TripForm } from "./TripForm";
import { TripMap } from "./TripMap";
import { deleteTrip, initialView, updateTrip, type Camera, type Trip } from "./trips";

type Panel = null | "menu" | "settings" | "delete" | "interests" | "members" | "addPlace" | "addStay";

export function TripView({ db, id, email, onSignOut, noAccess }: {
  db: Firestore;
  id: string;
  email: string;
  onSignOut: () => void;
  noAccess: ReactNode;
}) {
  // undefined: loading; null: no access (not a Member, or no such Trip: the rules deny both alike).
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [places, setPlaces] = useState<Place[] | undefined>(undefined);
  const [interests, setInterests] = useState<Interest[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Interest ids whose Places the chips hide; the pin whose card is open (a Place id, or stays/<id>); where a new Place or Stay goes.
  const [hidden, setHidden] = useState<string[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const camera = useRef<Camera | null>(null);
  const onCamera = useCallback((c: Camera) => (camera.current = c), []);
  // The comparison: the chosen mode, the Stay the pins are labelled from (unset: the top-ranked), and one matrix per mode.
  // The matrices span every placed Place, so the Interest chips re-rank without a new Google call.
  const [mode, setMode] = useState<Mode>("WALK");
  const [selectedId, setSelectedId] = useState<string>();
  const placedPlaces = trip ? (places ?? []).filter((p): p is Place & { position: LatLng } => !!p.position) : [];
  const placedStays = trip ? stays.filter((s): s is Stay & { position: LatLng } => !!s.position) : [];
  const departure = trip ? resolveDeparture(defaultDeparture(trip.startDate), { startDate: trip.startDate, timeZone: trip.timeZone, now: new Date() }) : undefined;
  const matrices: Record<Mode, MatrixState> = {
    WALK: useMatrix("WALK", placedStays, placedPlaces),
    BICYCLE: useMatrix("BICYCLE", placedStays, placedPlaces),
    TRANSIT: useMatrix("TRANSIT", placedStays, placedPlaces, departure),
  };

  useEffect(
    () =>
      onSnapshot(
        doc(db, "trips", id),
        (snap) => setTrip(snap.exists() ? ({ id, ...snap.data() } as Trip) : null),
        () => setTrip(null),
      ),
    [db, id],
  );
  // Places are the pins; they also frame the map on open and block deleting an Interest they use.
  useEffect(
    () =>
      onSnapshot(
        collection(db, "trips", id, "places"),
        (snap) => setPlaces(snap.docs.map((d) => readChild<Place>(d))),
        () => setPlaces([]),
      ),
    [db, id],
  );
  useEffect(
    () =>
      onSnapshot(
        collection(db, "trips", id, "stays"),
        (snap) => setStays(snap.docs.map((d) => readChild<Stay>(d))),
        () => setStays([]),
      ),
    [db, id],
  );
  useEffect(
    () =>
      onSnapshot(
        collection(db, "trips", id, "interests"),
        (snap) => setInterests(snap.docs.map((d) => readChild<Interest>(d))),
        () => setInterests([]),
      ),
    [db, id],
  );

  if (deleting) return <main className="center">Deleting…</main>;
  if (trip === null) return noAccess;
  if (!trip || !places) return null;

  const run = async (what: () => Promise<unknown>, done: string) => {
    try {
      await what();
      setNotice(done);
    } catch (e) {
      setNotice(`Failed: ${(e as Error).message}`);
    }
  };

  // No Interest Places stay visible whatever the chips say, so they can be spotted and fixed.
  const pinned = placedPlaces.filter((p) => !hidden.includes(p.interestId));
  const open = pinned.find((p) => p.id === openId);
  const scores = rankStays(placedStays, pinned.map((p) => p.id), matrices[mode].minutes);
  const selected = placedStays.find((s) => s.id === selectedId) ?? scores[0]?.stay;
  const label = (placeId: string) => (selected && minutesText(minutesOf(matrices[mode].minutes, selected.id, placeId))) || undefined;
  const openStay = placedStays.find((s) => `stays/${s.id}` === openId);
  const closeAdd = () => {
    setPanel(null);
    setDraft(null);
  };

  return (
    <div className="trip">
      <TripMap
        initial={initialView(trip, places.flatMap((p) => p.position ?? []))}
        onCamera={onCamera}
        pins={[
          ...pinned.map((p) => ({ id: p.id, name: p.name, position: p.position, ...pinLook(p, interests), label: label(p.id) })),
          ...placedStays.map((s) => ({
            id: `stays/${s.id}`, name: s.name, position: s.position, color: STAY_RED, glyph: "🛏", approximate: s.precision === "approximate",
          })),
        ]}
        onPin={setOpenId}
        onTap={panel === "addPlace" || panel === "addStay" ? (position) => setDraft({ position }) : undefined}
        card={
          openStay ? {
            at: openStay.position,
            onClose: () => setOpenId(null),
            content: (
              <StayCard
                key={openStay.id}
                db={db}
                tripId={id}
                email={email}
                memberEmails={trip.memberEmails}
                stay={openStay}
                onDeleted={() => setOpenId(null)}
              />
            ),
          } : open && {
            at: open.position,
            onClose: () => setOpenId(null),
            content: (
              <>
                <PlaceCard
                  key={open.id}
                  db={db}
                  tripId={id}
                  email={email}
                  memberEmails={trip.memberEmails}
                  place={open}
                  interests={interests}
                  onDeleted={() => setOpenId(null)}
                />
                <MinutesTable placeId={open.id} stays={scores.map((s) => s.stay)} matrices={matrices} selectedId={selected?.id} />
              </>
            ),
          }
        }
      />
      <header className="trip-bar">
        <a href="/">Trips</a>
        <h1>{trip.name}</h1>
        <button aria-expanded={panel === "menu"} onClick={() => setPanel(panel === "menu" ? null : "menu")}>
          Trip menu
        </button>
      </header>
      <div className="trip-panel">
        {!panel && (
          <div className="places-bar">
            <button onClick={() => setPanel("addPlace")}>Add Place</button>
            <button onClick={() => setPanel("addStay")}>Add Stay</button>
            <InterestChips
              interests={interests}
              hidden={hidden}
              onToggle={(i) => setHidden(hidden.includes(i) ? hidden.filter((h) => h !== i) : [...hidden, i])}
            />
          </div>
        )}
        {!panel && placedStays.length > 0 && (
          <ComparisonPanel
            mode={mode}
            onMode={setMode}
            scores={scores}
            visibleCount={pinned.length}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            matrix={matrices[mode]}
          />
        )}
        {notice && <p role="status">{notice}</p>}
        {panel === "addPlace" && (
          <AddPlace
            db={db}
            tripId={id}
            email={email}
            interests={interests}
            near={camera.current?.center}
            draft={draft}
            onDraft={setDraft}
            onCancel={closeAdd}
            onAdded={(placeId) => {
              closeAdd();
              setOpenId(placeId);
            }}
          />
        )}
        {panel === "addStay" && (
          <AddStay
            db={db}
            tripId={id}
            email={email}
            near={camera.current?.center}
            draft={draft}
            onDraft={setDraft}
            onCancel={closeAdd}
            onAdded={(stayId) => {
              closeAdd();
              setOpenId(`stays/${stayId}`);
            }}
          />
        )}
        {panel === "menu" && (
          <nav className="sheet">
            <button
              onClick={() => {
                setPanel(null);
                if (camera.current) run(() => updateTrip(db, id, camera.current!), "View saved");
              }}
            >
              Save this view
            </button>
            <button onClick={() => setPanel("members")}>Members</button>
            <button onClick={() => setPanel("interests")}>Interests</button>
            <button onClick={() => setPanel("settings")}>Trip settings</button>
            {trip.createdBy === email && <button onClick={() => setPanel("delete")}>Delete Trip</button>}
            <button onClick={onSignOut}>Sign out</button>
          </nav>
        )}
        {panel === "members" && (
          <MembersPanel db={db} tripId={id} tripName={trip.name} email={email} memberEmails={trip.memberEmails} createdBy={trip.createdBy} />
        )}
        {panel === "interests" && (
          <InterestsPanel
            db={db}
            tripId={id}
            email={email}
            memberEmails={trip.memberEmails}
            interests={interests}
            placeInterestIds={places.map((p) => p.interestId)}
          />
        )}
        {panel === "settings" && (
          <TripForm
            initial={{ name: trip.name, startDate: trip.startDate, endDate: trip.endDate, timeZone: trip.timeZone }}
            submitLabel="Save"
            onSubmit={async (s) => {
              await updateTrip(db, id, s);
              setPanel(null);
            }}
            onCancel={() => setPanel(null)}
          />
        )}
        {panel === "delete" && (
          <DeleteTrip
            name={trip.name}
            onCancel={() => setPanel(null)}
            onDelete={async () => {
              setDeleting(true);
              try {
                await deleteTrip(db, id);
                location.assign("/");
              } catch (e) {
                // The Trip doc is deleted last, so a rerun finishes what a stopped delete left.
                setDeleting(false);
                setNotice(`Delete stopped: ${(e as Error).message}. Run it again to finish.`);
              }
            }}
          />
        )}
      </div>
    </div>
  );
}

function DeleteTrip({ name, onDelete, onCancel }: { name: string; onDelete: () => void; onCancel: () => void }) {
  const [typed, setTyped] = useState("");
  return (
    <div className="sheet">
      <p>This deletes the Trip and all its Places, Stays and Interests for every Member.</p>
      <label>
        Type the Trip name <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={name} />
      </label>
      <div>
        <button disabled={typed !== name} onClick={onDelete}>
          Delete this Trip
        </button>{" "}
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
