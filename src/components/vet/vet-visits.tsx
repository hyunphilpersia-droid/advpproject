"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/providers";
import { subscribeToAdoptions, type Adoption } from "@/lib/adoptions";
import { getDashboardRole } from "@/lib/pet-firestore";
import {
  bookVetAppointment, changeVetAppointment, formatVetTime, subscribeToVetAppointments, subscribeToVetSlots,
  type VetAppointment, type VetSlot,
} from "@/lib/vet-appointments";

const box = "rounded-2xl border border-[#e2e8e2] bg-white p-6";
const field = "w-full rounded-xl border border-[#dce3dd] bg-white px-4 py-3 text-sm text-[#17372f]";
const mainButton = "rounded-full bg-[#1e6b55] px-5 py-3 text-sm font-bold text-white disabled:opacity-60";
const secondary = "rounded-full border border-[#cfd9d2] px-5 py-3 text-sm font-bold text-[#17372f] disabled:opacity-60";

export function VetVisits() {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, router, user]);

  if (!user) return <p role="status" className="mx-auto max-w-7xl px-5 py-12">Loading vet visits...</p>;
  return <VetAccount key={user.uid} userId={user.uid} />;
}

function VetAccount({ userId }: { userId: string }) {
  const [role, setRole] = useState<"ADOPTER" | "SHELTER_ADMIN" | "error" | null>(null);
  useEffect(() => {
    let active = true;
    getDashboardRole(userId).then((value) => { if (active) setRole(value); })
      .catch(() => { if (active) setRole("error"); });
    return () => { active = false; };
  }, [userId]);

  return (
    <main className="min-h-full bg-[#f5f4ee]">
      <div className="mx-auto grid max-w-5xl gap-6 px-5 py-10 sm:px-8 lg:px-10">
        <h1 className="text-3xl font-bold text-[#17372f] sm:text-4xl">Vet visits</h1>
        {role === "ADOPTER" ? <VetSchedule userId={userId} /> : role === "SHELTER_ADMIN" ?
          <p className={box}>Vet visits are available through adopter accounts.</p> : role === "error" ?
            <p role="alert" className={box}>Unable to verify your account. Refresh and try again.</p> :
            <p role="status">Loading vet visits...</p>}
      </div>
    </main>
  );
}

function VetSchedule({ userId }: { userId: string }) {
  const [slots, setSlots] = useState<VetSlot[] | null>(null);
  const [pets, setPets] = useState<Adoption[] | null>(null);
  const [appointments, setAppointments] = useState<VetAppointment[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [serviceId, setServiceId] = useState("");
  const [rescheduling, setRescheduling] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fail = () => setLoadError(true);
    const unsubscribers = [
      subscribeToVetSlots(setSlots, fail),
      subscribeToAdoptions(userId, false, (items) => setPets(items.filter((app) => app.status === "Approved")), fail),
      subscribeToVetAppointments(userId, setAppointments, fail),
    ];
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.clearInterval(timer);
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [userId]);

  async function save(event: FormEvent<HTMLFormElement>, appointment?: VetAppointment) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const slotId = String(data.get("slotId") ?? "");
    const pet = pets?.find((item) => item.petId === data.get("petId"));
    if (!slotId || (!appointment && !pet)) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (appointment) {
        await changeVetAppointment(appointment.id, slotId);
        setRescheduling("");
        setNotice("Appointment rescheduled.");
      } else if (pet) {
        await bookVetAppointment(userId, pet, slotId, String(data.get("reason") ?? ""));
        form.reset();
        setNotice("Appointment booked.");
      }
    } catch {
      setError("Unable to save the appointment. Check your connection or choose another time.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel(appointment: VetAppointment) {
    if (busy || !window.confirm(`Cancel the vet visit for ${appointment.petName}?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await changeVetAppointment(appointment.id);
      setRescheduling("");
      setNotice("Appointment cancelled.");
    } catch {
      setError("Unable to cancel the appointment. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loadError) return <p role="alert" className={box}>Unable to load vet visits. Refresh and try again.</p>;
  if (!slots || !pets || !appointments) return <p role="status">Loading schedule and appointments...</p>;
  const services = [...new Map(slots.map((slot) => [slot.serviceId, slot.serviceName]))];
  const available = slots.filter((slot) => slot.bookingId === null && slot.startsAt.toMillis() > now);
  const activeService = services.some(([id]) => id === serviceId) ? serviceId : services[0]?.[0] ?? "";
  const times = available.filter((slot) => slot.serviceId === activeService);

  return (
    <>
      {notice && <p role="status" className="text-sm font-bold text-[#1e6b55]">{notice}</p>}
      {error && <p role="alert" className="text-sm font-bold text-[#a13c2b]">{error}</p>}
      <section className={box}>
        <h2 className="text-xl font-bold text-[#17372f]">Book a visit</h2>
        <p className="mt-2 text-sm text-[#68736f]">All times are in Philippine time.</p>
        {slots.some((slot) => slot.demo) && <p className="mt-2 text-sm text-[#68736f]">Demo times are for the PawConnect presentation.</p>}
        {!services.length ? <p className="mt-4">No veterinary times are scheduled yet.</p> : (
          <form className="mt-5 grid gap-4" onSubmit={(event) => void save(event)}>
            <label className="grid gap-2 text-sm font-bold text-[#344740]">
              Service
              <select className={field} value={activeService} disabled={busy} onChange={(event) => setServiceId(event.target.value)}>
                {services.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            {!pets.length ? <p className="text-sm text-[#68736f]">
              Bookings are available for pets you adopted through PawConnect. <Link href="/adoptions" className="font-bold text-[#1e6b55] underline">View applications</Link>
            </p> : !times.length ? <p className="text-sm text-[#68736f]">No times are available for this service. Choose another service or check back later.</p> :
              <fieldset disabled={busy} className="grid gap-4">
                <label className="grid gap-2 text-sm font-bold text-[#344740]">
                  Adopted pet
                  <select name="petId" className={field} required>
                    {pets.map((pet) => <option key={pet.petId} value={pet.petId}>{pet.petName}</option>)}
                  </select>
                </label>
                <SlotPicker key={activeService} slots={times} />
                <label className="grid gap-2 text-sm font-bold text-[#344740]">
                  Reason for the visit
                  <textarea className={field} name="reason" rows={3} maxLength={500} required />
                </label>
                <button className={`${mainButton} justify-self-start`}>Book appointment</button>
              </fieldset>}
          </form>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="text-xl font-bold text-[#17372f]">Appointment history</h2>
        {!appointments.length && <p className={box}>You have no vet appointments yet.</p>}
        {appointments.map((appointment) => {
          const upcoming = appointment.status === "Scheduled" && appointment.startsAt.toMillis() > now;
          const nextTimes = available.filter((slot) => slot.serviceId === appointment.serviceId);
          return <article key={appointment.id} className={box}>
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <h3 className="font-bold text-[#17372f]">{appointment.petName}</h3>
                <p className="mt-1 text-sm text-[#68736f]">{appointment.serviceName} · {formatVetTime(appointment.startsAt)}</p>
              </div>
              <span className="h-fit rounded-full bg-[#e5efe9] px-4 py-2 text-xs font-bold text-[#1e6b55]">
                {appointment.status === "Scheduled" && !upcoming ? "Past" : appointment.status}
              </span>
            </div>
            <p className="mt-3 break-words text-sm text-[#344740]">{appointment.reason}</p>
            {upcoming && (
              rescheduling === appointment.id ? (
                <form className="mt-4 grid gap-3" onSubmit={(event) => void save(event, appointment)}>
                  {nextTimes.length ? <SlotPicker slots={nextTimes} /> : <p className="text-sm">No alternate times are available for this service.</p>}
                  <div className="flex flex-wrap gap-3">
                    <button className={mainButton} disabled={busy || nextTimes.length === 0}>Save new time</button>
                    <button type="button" className={secondary} disabled={busy} onClick={() => setRescheduling("")}>Back</button>
                  </div>
                </form>
              ) : <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className={secondary} disabled={busy} onClick={() => setRescheduling(appointment.id)}>Reschedule</button>
                <button type="button" className={secondary} disabled={busy} onClick={() => void cancel(appointment)}>Cancel appointment</button>
              </div>
            )}
          </article>;
        })}
      </section>
    </>
  );
}

function SlotPicker({ slots }: { slots: VetSlot[] }) {
  return <label className="grid gap-2 text-sm font-bold text-[#344740]">
    Available time
    <select className={field} name="slotId" required defaultValue="">
      <option value="" disabled>Choose a time</option>
      {slots.map((slot) => <option key={slot.id} value={slot.id}>{formatVetTime(slot.startsAt)}{slot.demo ? " (demo)" : ""}</option>)}
    </select>
  </label>;
}

