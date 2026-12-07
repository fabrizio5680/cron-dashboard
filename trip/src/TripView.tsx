import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { collection, doc, onSnapshot, type Firestore } from "firebase/firestore";
import { readChild, type SyncErrorHandler } from "./children";
import { ComparisonPanel, Min, MinutesTable, ModeName, minutesOf, minutesText } from "./comparison/ComparisonPanel";
import { defaultDeparture, departureFallsBack, departureText, resolveDeparture, saveDeparture, savedDeparture, type Departure } from "./comparison/departure";
import { groupStays, rankStays } from "./comparison/ranking";
import { defaultStay, todayIn } from "./comparison/selection";
import { useMatrix, type MatrixState } from "./comparison/useMatrix";
import { errorText } from "./errorText";
import { HERE_ID, HERE_KEY, metres, NEAR_METRES, resumeHere, useHere } from "./here";
import { useGoogle, type LatLng, type Mode } from "./google/adapter";
import { InstallItem } from "./install";
import { InterestsPanel, type Interest } from "./interests/InterestsPanel";
import { MembersPanel } from "./members/MembersPanel";
import { SignalButton, useOnline } from "./online";
import { pinLook, type Place } from "./places/places";
import { placeOrder, saveSort, savedSort, sortFor, type PlaceSort } from "./places/placeOrder";
import { AddPlace, InterestChips, PlaceCard, PlaceList } from "./places/PlacesPanel";
import { freshness } from "./positions/freshness";
import { FixPosition, type Fixing } from "./positions/FixPosition";
import { changePlace, movePin, refreshPosition, pinId, pinRef, type Draft, type PinRef, type PositionKind } from "./positions/positions";
import { STAY_BLUE, STAY_GREY, type Stay } from "./stays/stays";
import { AddStay, FindStays, StayCard } from "./stays/StaysPanel";
import { TripForm } from "./TripForm";
import { TripMap } from "./TripMap";
import { deleteTrip, initialView, tripSubtitle, updateTrip, type Camera, type Trip } from "./trips";

const GOOGLE_PLACES_KEY = "trip-map:google-places";
// The pin of a Place or Stay being added, before it is saved.
const DRAFT_PIN = "draft";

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
  const [focus, setFocus] = useState<{ at: LatLng; fit?: LatLng[] } | null>(null);
  const [sheet, setSheet] = useState<"peek" | "half">("peek");
  // Google's own places (building and shop names) shown or hidden, remembered on this device for every Trip.
  // Hidden until a Member turns them on, so the map starts with only the Trip's pins.
  const [googlePlaces, setGooglePlaces] = useState(() => localStorage.getItem(GOOGLE_PLACES_KEY) === "on");
  // The Place list sort a Member picked on this device (null: the default). Never written to Firestore.
  const [placeSort, setPlaceSort] = useState<PlaceSort | null>(() => savedSort(id));
  const google = useGoogle();
  const online = useOnline();
  const phone = usePhone();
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
  // My location: on for whoever pressed it on this device, measured from like a Stay but never saved. Its own matrix
  // (one row), so walking 150 m asks Google for that row only, not for every Stay again.
  const [hereOn, setHereOn] = useState(false);
  useEffect(() => {
    resumeHere().then((on) => on && setHereOn(true));
  }, []);
  const here = useHere(hereOn);
  const centreOnHere = useRef(false);
  const turnHere = (on: boolean) => {
    localStorage.setItem(HERE_KEY, on ? "on" : "off");
    centreOnHere.current = on;
    setHereOn(on);
  };
  const herePoint = hereOn && here.at ? [{ id: HERE_ID, name: "Your location", position: here.at, precision: "exact" } as Stay & { position: LatLng }] : [];
  const withHere = (stays: MatrixState, mine: MatrixState): MatrixState => ({
    minutes: { ...stays.minutes, ...mine.minutes },
    pending: stays.pending || mine.pending,
    offline: stays.offline || mine.offline,
    error: stays.error ?? mine.error,
    retry: () => (stays.retry(), mine.retry()),
  });
  const matrices: Record<Mode, MatrixState> = {
    WALK: withHere(useMatrix("WALK", placedStays, placedPlaces), useMatrix("WALK", herePoint, placedPlaces)),
    BICYCLE: withHere(useMatrix("BICYCLE", placedStays, placedPlaces), useMatrix("BICYCLE", herePoint, placedPlaces)),
    TRANSIT: withHere(useMatrix("TRANSIT", placedStays, placedPlaces, departure), useMatrix("TRANSIT", herePoint, placedPlaces, departure)),
  };
  // The first fix after pressing My location frames you with the Places about a 15-minute walk away (the minutes may
  // not be back yet, so it goes by distance). A blocked location turns it off; a passing error is only shown.
  useEffect(() => {
    if (!here.at || !centreOnHere.current) return;
    centreOnHere.current = false;
    const near = placedPlaces.filter((p) => metres(here.at!, p.position) <= NEAR_METRES).map((p) => p.position);
    setFocus({ at: here.at, fit: near.length ? near : undefined });
  }, [here.at]);
  useEffect(() => {
    if (!here.error) return;
    setNotice(here.error);
    if (here.denied) turnHere(false);
  }, [here.error, here.denied]);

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
        { includeMetadataChanges: true },
        (snap) => setPlaces(snap.docs.map((d) => readChild<Place>(d))),
        () => setPlaces([]),
      ),
    [db, id],
  );
  useEffect(
    () =>
      onSnapshot(
        collection(db, "trips", id, "stays"),
        { includeMetadataChanges: true },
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

  // Google positions over 25 days old are refreshed as soon as the Trip's items load with signal, in any Member's client.
  useEffect(() => {
    if (!online) return;
    const now = new Date();
    const items = [...(places ?? []).map((p) => ["places", p] as const), ...stays.map((s) => ["stays", s] as const)];
    for (const [kind, item] of items) {
      const state = freshness(item, now);
      const key = pinId({ kind, id: item.id });
      if ((state !== "due" && state !== "expired") || refreshing.current.has(key)) continue;
      refreshing.current.add(key);
      refreshPosition(db, google, id, kind, item, state === "expired").catch((e) => setNotice(`Could not refresh ${item.name}: ${errorText(e)}`));
    }
  }, [db, google, id, places, stays, online]);

  // The row of the open card, whether opened from the row or a pin, scrolls into view. On a phone the card takes the
  // sheet instead, and opens at its top rather than wherever the list was scrolled.
  useEffect(() => {
    if (phone && openPin) document.querySelector(".trip-panel")?.scrollTo({ top: 0 });
    else document.querySelector('.trip-panel [aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [openPin]);

  // Phone: the menu opens from the band, upward at peek and downward at half, and scrolls within the room on that side.
  const menuRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const m = menuRef.current;
    if (!m || !phone) return;
    const up = m.closest(".trip")!.getAttribute("data-sheet") === "peek";
    m.toggleAttribute("data-up", up);
    const fit = () => {
      const bar = m.parentElement!.getBoundingClientRect();
      m.style.maxHeight = `${(up ? bar.top : innerHeight - bar.bottom) - 12}px`;
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [panel, phone, sheet]);
  if (deleting) return <main className="center">Deleting…</main>;
  if (trip === null) return noAccess;
  if (!trip || !places) return null;

  // An offline-allowed edit the server turned down once it arrived; Firestore has already rolled the local copy back.
  const syncFailed: SyncErrorHandler = (name, e) => setNotice(`Couldn't sync your edit to ${name}: ${errorText(e)}`);
  // Resolves false on failure, after showing it.
  const run = async (what: () => Promise<unknown>, done: string) => {
    try {
      await what();
      setNotice(done);
      return true;
    } catch (e) {
      setNotice(`Not saved: ${errorText(e)}. Try again.`);
      return false;
    }
  };

  // No Interest Places stay visible whatever the chips say, so they can be spotted and fixed.
  const pinned = placedPlaces.filter((p) => !hidden.includes(p.interestId));
  const open = openPin?.kind === "places" ? pinned.find((p) => p.id === openPin.id) : undefined;
  const groups = groupStays(placedStays, pinned.map((p) => p.id), matrices[mode].minutes);
  const anyBooked = groups.booked.length > 0;
  const panelOrder = [...groups.booked, ...groups.notBooked].map((s) => s.stay);
  // Your location, when on, is always the first row and selected until another Stay is chosen.
  const hereScore = herePoint.length ? rankStays(herePoint, pinned.map((p) => p.id), matrices[mode].minutes)[0] : undefined;
  const origins = [...herePoint, ...placedStays];
  const selected = origins.find((s) => s.id === selectedId) ?? herePoint[0] ?? defaultStay(groups, todayIn(trip.timeZone, now));
  const label = (placeId: string) => (selected && minutesText(minutesOf(matrices[mode].minutes, selected.id, placeId))) || undefined;
  const sort = sortFor(placeSort, !!selected);
  const listed = placeOrder(pinned, sort, (p) => selected && minutesOf(matrices[mode].minutes, selected.id, p.id));
  // Choosing a list row centres its pin, opens its card, and drops the phone sheet to peek. A Stay is framed with its
  // Places within 15′, so the comparison stays in view; until its minutes arrive it is centred like a Place.
  const choose = (pin: PinRef, at: LatLng, fit?: LatLng[]) => {
    setOpenPin(pin);
    setFocus({ at, fit });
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
  // The Trip menu drops down from the bar; every other panel takes the column (on a phone, the sheet at half).
  const sub = panel === "menu" ? null : panel;
  const adding = panel === "addPlace" || panel === "addStay";
  // While a map tap would place something, the chip over the map says what, in place of the minutes.
  const tapFor = adding && !draft ? (panel === "addPlace" ? "the Place" : "the Stay")
    : fixing && fixing.mode !== "change" ? fixing.name : undefined;
  const selectedScore = selected && [...(hereScore ? [hereScore] : []), ...groups.booked, ...groups.notBooked].find((g) => g.stay.id === selected.id);
  // A new draft is brought into view: a search pick may be off-screen, and on a phone the sheet grows to the form,
  // squeezing the map under a tapped spot. A tap on a desktop leaves the map where it is.
  const placeDraft = (d: Draft, tapped = false) => {
    setDraft(d);
    if (!tapped || phone) setFocus({ at: d.position });
  };
  const closeAdd = () => {
    setPanel(null);
    setDraft(null);
  };

  // The open pin's card: in Google's info window on a desktop, at the top of the sheet on a phone (as Google Maps does).
  const card =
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
            onSyncError={syncFailed}
          />
        ),
      } : open && {
        at: open.position,
        onClose: () => setOpenPin(null),
        content: (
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
              onSyncError={syncFailed}
            >
              <MinutesTable placeId={open.id} stays={[...herePoint, ...panelOrder]} matrices={matrices} selectedId={selected?.id} departure={departureText(picked)} />
              {/* Once a Stay is booked the search is over. */}
              {!stays.some((s) => s.booked) && <FindStays at={open.position} dates={trip} />}
            </PlaceCard>
        ),
      };

  const sheetNow = sub || (phone && card) ? "half" : sheet;
  const interestChips = (
    <InterestChips
      interests={interests}
      hidden={hidden}
      onToggle={(i) => setHidden(hidden.includes(i) ? hidden.filter((h) => h !== i) : [...hidden, i])}
    />
  );

  return (
    <div className="trip" data-sheet={sheetNow}>
      {/* On a phone this bar is the sheet's band: grip, Trip header, and at peek the one-line score. */}
      <header className="trip-bar">
        <SheetHandle open={sheetNow === "half"} onSheet={(s) => (phone && card ? card.onClose() : setSheet(s))} />
        <a href="/" className="back-link">
          <Chevron /> Trips
        </a>
        <div className="trip-title">
          <h1>{trip.name}</h1>
          <small>{tripSubtitle(trip, false)}</small>
        </div>
        <button className="menu-button" aria-expanded={panel === "menu"} onClick={() => setPanel(panel === "menu" ? null : "menu")}>
          Trip menu
        </button>
        {panel === "menu" && (
          <nav className="menu" ref={menuRef} onKeyDown={(e) => e.key === "Escape" && setPanel(null)}>
            <SignalButton
              onClick={() => {
                setPanel(null);
                if (camera.current) run(() => updateTrip(db, id, camera.current!), "View saved");
              }}
            >
              Save this view
            </SignalButton>
            <button onClick={() => setPanel("members")}>Members</button>
            <button onClick={() => setPanel("interests")}>Interests</button>
            <SignalButton onClick={() => setPanel("settings")}>Trip settings</SignalButton>
            <hr />
            <InstallItem />
            <button onClick={onSignOut}>Sign out</button>
            {trip.createdBy === email && (
              <>
                <hr />
                <SignalButton className="danger" onClick={() => setPanel("delete")}>Delete Trip</SignalButton>
              </>
            )}
          </nav>
        )}
        {!sub && (
          // Phone only: at peek, the one line that answers "how well placed is the Stay I'm measuring from".
          <button className="peek-summary" onClick={() => setSheet("half")}>
            {selected && selectedScore ? (
              <>
                <strong>{selected.name}</strong> ·{" "}
                {/* Without times from Google, "0 within 15′" would read as a badly placed Stay. */}
                {pinned.length > 0 && !matrices[mode].pending && selectedScore.missing === pinned.length ? "times unavailable"
                  : selectedScore.median === null && pinned.length > 0 && !matrices[mode].pending ? "no times"
                  : <><b>{selectedScore.near}</b> of {pinned.length} within <Min text="15′" /></>}
                {" "}· <ModeName mode={mode} />
              </>
            ) : (
              <strong>{pinned.length} Places · {placedStays.length} Stays</strong>
            )}
          </button>
        )}
      </header>
      <div className="trip-panel">
        {phone && card && !sub && (
          <div className="sheet-card">
            {card.content}
            <button className="text" onClick={card.onClose}>
              Close
            </button>
          </div>
        )}
        {notice && (
          <p role="status" className="notice">
            {notice} <button className="link" onClick={() => setNotice(null)}>Dismiss</button>
          </p>
        )}
        {!sub && (placedStays.length > 0 || hereScore) && (
          <ComparisonPanel
            here={hereScore}
            mode={mode}
            onMode={setMode}
            groups={groups}
            visibleCount={pinned.length}
            selectedId={selected?.id}
            openId={openPin?.kind === "stays" ? openPin.id : undefined}
            onSelect={(stayId) => {
              setSelectedId(stayId);
              const s = origins.find((x) => x.id === stayId);
              if (s) choose({ kind: "stays", id: s.id }, s.position, pinned.filter((p) => (minutesOf(matrices[mode].minutes, s.id, p.id) ?? Infinity) <= 15).map((p) => p.position));
            }}
            matrix={matrices[mode]}
            departure={chosen}
            fallback={fallback}
            fallsBack={!!trip && !!departure && departureFallsBack(departure, trip)}
            onDeparture={chooseDeparture}
          />
        )}
        {!sub && (
          <div className="places-bar">
            {!phone && interestChips}
            <div className="add-actions">
              <button disabled={!online} onClick={() => setPanel("addPlace")}>Add Place</button>
              <button disabled={!online} onClick={() => setPanel("addStay")}>Add Stay</button>
              {!online && <small className="needs-signal">Adding needs signal</small>}
            </div>
            {unplaced.length > 0 && (
              <div aria-label="Not on the map">
                Not on the map:{" "}
                {unplaced.map((u) => (
                  <SignalButton key={pinId(u)} onClick={() => fix(u.kind, u.id, u.name, "change")}>
                    Place again: {u.name}
                  </SignalButton>
                ))}
              </div>
            )}
          </div>
        )}
        {!sub && pinned.length > 0 && (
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
        {panel === "addPlace" && (
          <AddPlace
            db={db}
            tripId={id}
            email={email}
            interests={interests}
            near={camera.current?.center}
            draft={draft}
            onDraft={placeDraft}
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
            dates={trip}
            near={camera.current?.center}
            draft={draft}
            onDraft={placeDraft}
            onCancel={closeAdd}
            onAdded={(stayId) => {
              closeAdd();
              setOpenPin({ kind: "stays", id: stayId });
            }}
          />
        )}
        {panel === "members" && (
          <div>
            <BackButton onBack={() => setPanel(null)} />
            <MembersPanel db={db} tripId={id} tripName={trip.name} email={email} memberEmails={trip.memberEmails} createdBy={trip.createdBy} />
          </div>
        )}
        {panel === "interests" && (
          <div>
            <BackButton onBack={() => setPanel(null)} />
            <InterestsPanel
              db={db}
              tripId={id}
              email={email}
              memberEmails={trip.memberEmails}
              interests={interests}
              placeInterestIds={places.map((p) => p.interestId)}
              onSyncError={syncFailed}
            />
          </div>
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
      {/* Last in the DOM so Tab reaches the bar and panel before Google's map controls; the grid places it. */}
      <div className="trip-map">
        <TripMap
          initial={initialView(trip, places.flatMap((p) => p.position ?? []))}
          onCamera={onCamera}
          pins={[
            ...pinned.map((p) => {
              const m = selected ? minutesOf(matrices[mode].minutes, selected.id, p.id) : undefined;
              return {
                id: pinId({ kind: "places", id: p.id }), name: p.name, caption: p.name, position: p.position, ...pinLook(p, interests), label: label(p.id),
                pending: matrices[mode].pending, near: m != null && m <= 15, rank: m != null ? 1000 - m : undefined, locked: p.locked || !online,
              };
            }),
            // A Stay is a bed, and a booked one a bed with a check; once any is booked, the rest are hollow and smaller but still tappable. Stays sit above
            // Places, and the Stay the minutes are measured from is drawn larger.
            ...placedStays.map((s) => ({
              id: pinId({ kind: "stays", id: s.id }), name: s.name, position: s.position, approximate: s.precision === "approximate", locked: s.locked || !online,
              glyph: "",
              ...(s.booked
                ? { color: STAY_BLUE, pictogram: "bed-check", dark: true }
                : anyBooked
                  ? { color: STAY_GREY, pictogram: "bed", scale: 0.75, hollow: true }
                  : { color: STAY_BLUE, pictogram: "bed", dark: true }),
              ...(s.id === selected?.id ? { scale: 1.3, rank: 3000 } : { rank: 2000 }),
            })),
            // You, in Google's blue, above the Stays; it moves with you, never by a drag.
            ...herePoint.map((h) => ({
              id: HERE_ID, name: h.name, position: h.position, color: "var(--blue)", glyph: "●", locked: true, dot: true,
              ...(h.id === selected?.id ? { scale: 1.3, rank: 3500 } : { rank: 2500 }),
            })),
            // Where the new Place or Stay will go, on top of everything; another tap or a drag moves it.
            ...(adding && draft
              ? [{ id: DRAFT_PIN, name: panel === "addPlace" ? "New Place" : "New Stay", position: draft.position, color: "#10202e", glyph: "+", dark: true, scale: 1.2, rank: 4000 }]
              : []),
          ]}
          onPin={(pin) => {
            if (pin === DRAFT_PIN) return;
            if (pin === HERE_ID) return setFocus({ at: here.at! });
            setOpenPin(pinRef(pin));
            setFocus(null);
          }}
          focus={focus}
          onDrag={async (pin, at) => {
            if (pin === DRAFT_PIN) return (setDraft({ position: at }), true);
            const { kind, id: itemId } = pinRef(pin);
            return run(() => movePin(db, id, kind, itemId, email, at), "Pin moved");
          }}
          // Offline no tap places anything: a create or a move opened online must not queue once signal drops.
          onTap={
            !online ? undefined
            : adding ? (position) => placeDraft({ position }, true)
            : fixing && fixing.mode !== "change" ? (position) => placed(fixing, { position })
            : undefined
          }
          card={phone ? undefined : card}
          // Without a quiet Map ID there is no toggle, so nothing (not even the transit layer) is hidden.
          quiet={!googlePlaces && !!import.meta.env.VITE_MAP_ID_QUIET}
        />
        {/* Phone: the Interest chips ride across the top of the map; the desktop keeps them in the column. */}
        {phone && !sub && <div className="map-interests">{interestChips}</div>}
        {import.meta.env.VITE_MAP_ID_QUIET && (
          <button
            className="map-toggle"
            aria-pressed={googlePlaces}
            onClick={() => {
              localStorage.setItem(GOOGLE_PLACES_KEY, googlePlaces ? "off" : "on");
              setGooglePlaces(!googlePlaces);
            }}
          >
            Place names
          </button>
        )}
        <button className="map-toggle here-toggle" aria-pressed={hereOn} onClick={() => turnHere(!hereOn)}>
          My location
        </button>
        {tapFor ? (
          <p className="map-chip" role="status" data-tap>
            Tap the map where <strong>{tapFor}</strong> is
          </p>
        ) : adding && draft ? (
          <p className="map-chip" role="status" data-tap>
            Drag the <strong>+</strong> or tap the map to move it
          </p>
        ) : selected && !card && (
          <p className="map-chip" role="status">
            Minutes from <strong>{selected.name}</strong> · <ModeName mode={mode} />
          </p>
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
        <SignalButton disabled={typed !== name} onClick={onDelete}>
          Delete this Trip
        </SignalButton>{" "}
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function Chevron() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z" fill="currentColor" />
    </svg>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button className="back-button" onClick={onBack}>
      <Chevron /> Back
    </button>
  );
}

// The phone sheet's grip: a tap toggles peek and half, a drag up or down sets it. Hidden on desktop.
function SheetHandle({ open, onSheet }: { open: boolean; onSheet: (s: "peek" | "half") => void }) {
  const start = useRef<number | null>(null);
  const dragged = useRef(false);
  return (
    <button
      className="sheet-handle"
      aria-label="Lists"
      aria-expanded={open}
      onPointerDown={(e) => {
        start.current = e.clientY;
        dragged.current = false;
      }}
      onPointerUp={(e) => {
        const dy = start.current === null ? 0 : e.clientY - start.current;
        start.current = null;
        if (Math.abs(dy) < 24) return;
        dragged.current = true;
        onSheet(dy < 0 ? "half" : "peek");
      }}
      onClick={() => {
        if (!dragged.current) onSheet(open ? "peek" : "half");
        dragged.current = false;
      }}
    />
  );
}

// Matches the stylesheet's phone breakpoint.
function usePhone() {
  const query = "(max-width: 640px)";
  const [phone, setPhone] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const on = () => setPhone(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return phone;
}
