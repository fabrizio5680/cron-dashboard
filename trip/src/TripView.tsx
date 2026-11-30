import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { collection, doc, onSnapshot, type Firestore } from "firebase/firestore";
import { readChild } from "./children";
import { ComparisonPanel, MinutesTable, minutesOf, minutesText } from "./comparison/ComparisonPanel";
import { defaultDeparture, departureFallsBack, departureText, resolveDeparture, saveDeparture, savedDeparture, type Departure } from "./comparison/departure";
import { groupStays } from "./comparison/ranking";
import { defaultStay, todayIn } from "./comparison/selection";
import { useMatrix, type MatrixState } from "./comparison/useMatrix";
import { errorText } from "./errorText";
import { useGoogle, type LatLng, type Mode } from "./google/adapter";
import { InterestsPanel, type Interest } from "./interests/InterestsPanel";
import { MembersPanel } from "./members/MembersPanel";
import { pinLook, type Place } from "./places/places";
import { placeOrder, saveSort, savedSort, sortFor, type PlaceSort } from "./places/placeOrder";
import { AddPlace, InterestChips, PlaceCard, PlaceList } from "./places/PlacesPanel";
import { freshness } from "./positions/freshness";
import { FixPosition, type Fixing } from "./positions/FixPosition";
import { changePlace, movePin, refreshPosition, pinId, pinRef, type Draft, type PinRef, type PositionKind } from "./positions/positions";
import { STAY_GREY, STAY_RED, type Stay } from "./stays/stays";
import { AddStay, StayCard } from "./stays/StaysPanel";
import { TripForm } from "./TripForm";
import { TripMap } from "./TripMap";
import { deleteTrip, initialView, updateTrip, type Camera, type Trip } from "./trips";

type Panel = null | "menu" | "settings" | "delete" | "interests" | "members" | "addPlace" | "addStay" | "fix";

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
  // Interest ids whose Places the chips hide; the pin whose card is open; where a new Place or Stay goes.
  const [hidden, setHidden] = useState<string[]>([]);
  const [openPin, setOpenPin] = useState<PinRef | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [fixing, setFixing] = useState<Fixing | null>(null);
  // Where a chosen list row moves the map; the phone sheet's height (a panel open raises it to half).
  const [focus, setFocus] = useState<{ at: LatLng } | null>(null);
  const [sheet, setSheet] = useState<"peek" | "half">("peek");
  // The Place list sort a Member picked on this device (null: the default). Never written to Firestore.
  const [placeSort, setPlaceSort] = useState<PlaceSort | null>(() => savedSort(id));
  const google = useGoogle();
  // Items whose refresh this open of the Trip already started, so a snapshot doesn't start it again.
  const refreshing = useRef(new Set<string>());
  const camera = useRef<Camera | null>(null);
  const onCamera = useCallback((c: Camera) => (camera.current = c), []);
  // The comparison: the chosen mode, the Stay the pins are labelled from (unset: defaultStay's pick), and one matrix per mode.
  // The matrices span every placed Place, so the Interest chips re-rank without a new Google call.
  const [mode, setMode] = useState<Mode>("WALK");
  const [selectedId, setSelectedId] = useState<string>();
  // A Google position over 30 days old is never shown (nor sent to Routes): its pin hides while the refresh runs.
  const now = new Date();
  const shown = (i: Place | Stay) => !!i.position && freshness(i, now) !== "expired";
  const placedPlaces = trip ? (places ?? []).filter((p): p is Place & { position: LatLng } => shown(p)) : [];
  const placedStays = trip ? stays.filter((s): s is Stay & { position: LatLng } => shown(s)) : [];
  // The transit departure a Member picked on this device (null: the Trip's default). Never written to Firestore.
  const [chosen, setChosen] = useState<Departure | null>(() => savedDeparture(id));
  const chooseDeparture = (d: Departure | null) => {
    setChosen(d);
    saveDeparture(id, d);
  };
  const fallback = defaultDeparture(trip?.startDate);
  const picked = chosen ?? fallback;
  const departure = trip ? resolveDeparture(picked, { startDate: trip.startDate, timeZone: trip.timeZone, now: new Date() }) : undefined;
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

  // Google positions over 25 days old are refreshed as soon as the Trip's items load, in any Member's client.
  useEffect(() => {
    const now = new Date();
    const items = [...(places ?? []).map((p) => ["places", p] as const), ...stays.map((s) => ["stays", s] as const)];
    for (const [kind, item] of items) {
      const state = freshness(item, now);
      const key = pinId({ kind, id: item.id });
      if ((state !== "due" && state !== "expired") || refreshing.current.has(key)) continue;
      refreshing.current.add(key);
      refreshPosition(db, google, id, kind, item, state === "expired").catch((e) => setNotice(`Could not refresh ${item.name}: ${errorText(e)}`));
    }
  }, [db, google, id, places, stays]);

  // The row of the open card, whether opened from the row or a pin, scrolls into view.
  useEffect(() => {
    document.querySelector('.trip-panel [aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [openPin]);

  if (deleting) return <main className="center">Deleting…</main>;
  if (trip === null) return noAccess;
  if (!trip || !places) return null;

  // Resolves false on failure, after showing it.
  const run = async (what: () => Promise<unknown>, done: string) => {
    try {
      await what();
      setNotice(done);
      return true;
    } catch (e) {
      setNotice(`Failed: ${(e as Error).message}`);
      return false;
    }
  };

  // No Interest Places stay visible whatever the chips say, so they can be spotted and fixed.
  const pinned = placedPlaces.filter((p) => !hidden.includes(p.interestId));
  const open = openPin?.kind === "places" ? pinned.find((p) => p.id === openPin.id) : undefined;
  const groups = groupStays(placedStays, pinned.map((p) => p.id), matrices[mode].minutes);
  const anyBooked = groups.booked.length > 0;
  const panelOrder = [...groups.booked, ...groups.notBooked].map((s) => s.stay);
  const selected = placedStays.find((s) => s.id === selectedId) ?? defaultStay(groups, todayIn(trip.timeZone, now));
  const label = (placeId: string) => (selected && minutesText(minutesOf(matrices[mode].minutes, selected.id, placeId))) || undefined;
  const sort = sortFor(placeSort, !!selected);
  const listed = placeOrder(pinned, sort, (p) => selected && minutesOf(matrices[mode].minutes, selected.id, p.id));
  // Choosing a list row centres its pin, opens its card, and drops the phone sheet to peek.
  const choose = (pin: PinRef, at: LatLng) => {
    setOpenPin(pin);
    setFocus({ at });
    setSheet("peek");
  };
  // Items whose refresh failed lost their position: they are listed for a Member to place again.
  const unplaced = [
    ...places.filter((p) => !p.position).map((p) => ({ kind: "places" as const, id: p.id, name: p.name })),
    ...stays.filter((s) => !s.position).map((s) => ({ kind: "stays" as const, id: s.id, name: s.name })),
  ];
  const fix = (kind: PositionKind, itemId: string, name: string, mode: Fixing["mode"]) => {
    setOpenPin(null);
    setFixing({ kind, id: itemId, name, mode });
    setPanel("fix");
  };
  const placed = (f: Fixing, d: Draft) => {
    setPanel(null);
    setFixing(null);
    run(() => (f.mode === "move" ? movePin(db, id, f.kind, f.id, email, d.position) : changePlace(db, id, f.kind, f.id, email, d)), `${f.name} placed`);
  };
  const openStay = openPin?.kind === "stays" ? placedStays.find((s) => s.id === openPin.id) : undefined;
  const closeAdd = () => {
    setPanel(null);
    setDraft(null);
  };

  return (
    <div className="trip">
      <div className="trip-map">
        <TripMap
          initial={initialView(trip, places.flatMap((p) => p.position ?? []))}
          onCamera={onCamera}
          pins={[
            ...pinned.map((p) => ({ id: pinId({ kind: "places", id: p.id }), name: p.name, position: p.position, ...pinLook(p, interests), label: label(p.id), pending: matrices[mode].pending })),
            // Booked Stays get a check; once any is booked, the rest are grey and smaller but still tappable.
            ...placedStays.map((s) => ({
              id: pinId({ kind: "stays", id: s.id }), name: s.name, position: s.position, approximate: s.precision === "approximate",
              ...(s.booked ? { color: STAY_RED, glyph: "🛏✓" } : anyBooked ? { color: STAY_GREY, glyph: "🛏", scale: 0.75 } : { color: STAY_RED, glyph: "🛏" }),
            })),
          ]}
          onPin={(pin) => {
            setOpenPin(pinRef(pin));
            setFocus(null);
          }}
          focus={focus}
          onDrag={(pin, at) => {
            const { kind, id: itemId } = pinRef(pin);
            return run(() => movePin(db, id, kind, itemId, email, at), "Pin moved");
          }}
          onTap={
            panel === "addPlace" || panel === "addStay" ? (position) => setDraft({ position })
            : fixing && fixing.mode !== "change" ? (position) => placed(fixing, { position })
            : undefined
          }
          card={
            openStay ? {
              at: openStay.position,
              onClose: () => setOpenPin(null),
              content: (
                <StayCard
                  key={openStay.id}
                  db={db}
                  tripId={id}
                  email={email}
                  memberEmails={trip.memberEmails}
                  stay={openStay}
                  onDeleted={() => setOpenPin(null)}
                  onFix={(mode) => fix("stays", openStay.id, openStay.name, mode)}
                />
              ),
            } : open && {
              at: open.position,
              onClose: () => setOpenPin(null),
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
                    onDeleted={() => setOpenPin(null)}
                    onFix={(mode) => fix("places", open.id, open.name, mode)}
                  />
                  <MinutesTable placeId={open.id} stays={panelOrder} matrices={matrices} selectedId={selected?.id} departure={departureText(picked)} />
                </>
              ),
            }
          }
        />
      </div>
      <header className="trip-bar">
        <a href="/">Trips</a>
        <h1>{trip.name}</h1>
        <button aria-expanded={panel === "menu"} onClick={() => setPanel(panel === "menu" ? null : "menu")}>
          Trip menu
        </button>
      </header>
      <div className="trip-panel" data-sheet={panel ? "half" : sheet}>
        <button className="sheet-handle" aria-label="Lists" aria-expanded={!!panel || sheet === "half"} onClick={() => setSheet(sheet === "half" ? "peek" : "half")} />
        {!panel && (
          <div className="places-bar">
            <button onClick={() => setPanel("addPlace")}>Add Place</button>
            <button onClick={() => setPanel("addStay")}>Add Stay</button>
            <InterestChips
              interests={interests}
              hidden={hidden}
              onToggle={(i) => setHidden(hidden.includes(i) ? hidden.filter((h) => h !== i) : [...hidden, i])}
            />
            {unplaced.length > 0 && (
              <div aria-label="Not on the map">
                Not on the map:{" "}
                {unplaced.map((u) => (
                  <button key={pinId(u)} onClick={() => fix(u.kind, u.id, u.name, "change")}>
                    Place again: {u.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {!panel && placedStays.length > 0 && (
          <ComparisonPanel
            mode={mode}
            onMode={setMode}
            groups={groups}
            visibleCount={pinned.length}
            selectedId={selected?.id}
            openId={openPin?.kind === "stays" ? openPin.id : undefined}
            onSelect={(stayId) => {
              setSelectedId(stayId);
              const s = placedStays.find((x) => x.id === stayId);
              if (s) choose({ kind: "stays", id: s.id }, s.position);
            }}
            matrix={matrices[mode]}
            departure={chosen}
            fallback={fallback}
            fallsBack={!!trip && !!departure && departureFallsBack(departure, trip)}
            onDeparture={chooseDeparture}
          />
        )}
        {!panel && pinned.length > 0 && (
          <PlaceList
            places={listed}
            interests={interests}
            minutes={label}
            sort={sort}
            onSort={(s) => {
              setPlaceSort(s);
              saveSort(id, s);
            }}
            minutesDisabled={!selected}
            openId={open?.id}
            onChoose={(p) => p.position && choose({ kind: "places", id: p.id }, p.position)}
          />
        )}
        {panel === "fix" && fixing && (
          <FixPosition
            key={fixing.mode}
            fixing={fixing}
            near={camera.current?.center}
            onMode={(mode) => setFixing({ ...fixing, mode })}
            onDraft={(d) => placed(fixing, d)}
            onCancel={() => {
              setPanel(null);
              setFixing(null);
            }}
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
              setOpenPin({ kind: "places", id: placeId });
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
              setOpenPin({ kind: "stays", id: stayId });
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
