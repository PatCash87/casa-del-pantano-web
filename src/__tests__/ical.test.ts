import { describe, expect, it } from "vitest";
import {
  expandRangeToNights,
  generateOutboundIcal,
  parseIcalString,
  rangesOverlap,
} from "@/lib/ical";
import { calculateQuote } from "@/lib/pricing";
import type { BookingRecord, OwnerBlock } from "@/types/booking";

const REALISTIC_AIRBNB_ICS = [
  "BEGIN:VCALENDAR",
  "PRODID;X-RICAL-TZSOURCE=TZINFO:-//Airbnb Inc//Hosting Calendar 0.8.8//EN",
  "CALSCALE:GREGORIAN",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270718",
  "DTSTART;VALUE=DATE:20270714",
  "UID:1234567890-abcdef@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/details/HM12345",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270705",
  "DTSTART;VALUE=DATE:20270701",
  "UID:9876543210-zyxwvu@airbnb.com",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

function makeBooking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  const checkIn = overrides.checkIn ?? "2027-06-10";
  const checkOut = overrides.checkOut ?? "2027-06-14";
  const guests = overrides.guests ?? 6;
  const quote = calculateQuote(checkIn, checkOut, guests);
  return {
    id: "cdp_test1234567890",
    confirmationCode: "CDP-SECRET99",
    status: "CONFIRMED",
    source: "direct",
    checkIn,
    checkOut,
    nights: quote.nights,
    guests,
    guestName: "María García-Confidential",
    guestEmail: "maria.secret@example.com",
    guestPhone: "+34 699 888 777",
    guestNotes: "Arriving late with secret gate code note",
    locale: "es",
    displayCurrency: "EUR",
    houseRulesAccepted: true,
    houseRulesAcceptedAt: "2027-01-10T10:00:00.000Z",
    quote,
    stripeSessionId: "cs_test_secret_session_id",
    stripePaymentIntentId: "pi_test_secret_intent_id",
    depositStatus: "HELD_UPFRONT",
    sesCheckinCompleted: true,
    sesCheckinSubmittedAt: "2027-01-11T10:00:00.000Z",
    sesGuests: [
      {
        fullName: "María",
        firstSurname: "García",
        secondSurname: "López",
        documentType: "PASSPORT",
        documentNumber: "PASS-999888777",
        documentIssueDate: "2022-05-01",
        dateOfBirth: "1988-04-15",
        nationality: "Spanish",
        sex: "F",
        address: "Calle Secreta 42",
        postalCode: "28001",
        city: "Madrid",
        country: "Spain",
        email: "maria.secret@example.com",
        phone: "+34 699 888 777",
      },
    ],
    createdAt: "2027-01-10T10:00:00.000Z",
    updatedAt: "2027-01-10T10:00:00.000Z",
    ...overrides,
  };
}

describe("iCal Sync Engine (src/lib/ical.ts)", () => {
  describe("parseIcalString", () => {
    it("parses realistic multi-event Airbnb .ics feed and sorts chronologically", () => {
      const events = parseIcalString(REALISTIC_AIRBNB_ICS);
      expect(events).toHaveLength(2);
      expect(events[0]).toEqual({
        uid: "9876543210-zyxwvu@airbnb.com",
        startDate: "2027-07-01",
        endDate: "2027-07-05",
        summary: "Airbnb (Not available)",
        source: "airbnb",
      });
      expect(events[1]).toEqual({
        uid: "1234567890-abcdef@airbnb.com",
        startDate: "2027-07-14",
        endDate: "2027-07-18",
        summary: "Reserved",
        source: "airbnb",
      });
    });

    it("returns empty array for empty or whitespace-only feeds", () => {
      expect(parseIcalString("")).toEqual([]);
      expect(parseIcalString("   \r\n  ")).toEqual([]);
    });
  });

  describe("expandRangeToNights & rangesOverlap (same-day turnover support)", () => {
    it("expands [startDate, endDate) excluding checkout day", () => {
      expect(expandRangeToNights("2027-03-10", "2027-03-13")).toEqual([
        "2027-03-10",
        "2027-03-11",
        "2027-03-12",
      ]);
      expect(expandRangeToNights("2027-03-10", "2027-03-10")).toEqual([]);
      expect(expandRangeToNights("2027-03-12", "2027-03-10")).toEqual([]);
    });

    it("ALLOWS same-day checkout/check-in turnover", () => {
      // Guest A checks out 2027-03-12 at 11:00; Guest B checks in 2027-03-12 at 15:00
      expect(
        rangesOverlap("2027-03-10", "2027-03-12", "2027-03-12", "2027-03-15")
      ).toBe(false);
      // Symmetric order
      expect(
        rangesOverlap("2027-03-12", "2027-03-15", "2027-03-10", "2027-03-12")
      ).toBe(false);
    });

    it("BLOCKS overlapping, identical, and nested date ranges", () => {
      // 1-night overlap on 2027-03-12
      expect(
        rangesOverlap("2027-03-10", "2027-03-13", "2027-03-12", "2027-03-15")
      ).toBe(true);
      // Identical stay
      expect(
        rangesOverlap("2027-03-10", "2027-03-12", "2027-03-10", "2027-03-12")
      ).toBe(true);
      // Nested stay
      expect(
        rangesOverlap("2027-03-10", "2027-03-20", "2027-03-12", "2027-03-15")
      ).toBe(true);
      // Completely disjoint
      expect(
        rangesOverlap("2027-03-01", "2027-03-05", "2027-03-10", "2027-03-12")
      ).toBe(false);
    });
  });

  describe("generateOutboundIcal", () => {
    it("emits valid RFC 5545 VCALENDAR with ONLY CONFIRMED bookings and owner blocks, and ZERO guest PII", () => {
      const confirmed = makeBooking({
        id: "cdp_confirmed_1",
        status: "CONFIRMED",
        checkIn: "2027-06-10",
        checkOut: "2027-06-14",
      });
      const pendingHold = makeBooking({
        id: "cdp_hold_2",
        status: "PENDING_HOLD",
        checkIn: "2027-06-15",
        checkOut: "2027-06-18",
      });
      const cancelled = makeBooking({
        id: "cdp_cancelled_3",
        status: "CANCELLED",
        checkIn: "2027-06-19",
        checkOut: "2027-06-21",
      });
      const expired = makeBooking({
        id: "cdp_expired_4",
        status: "EXPIRED",
        checkIn: "2027-06-22",
        checkOut: "2027-06-24",
      });

      const ownerBlocks: OwnerBlock[] = [
        {
          id: "blk_family_1",
          startDate: "2027-08-01",
          endDate: "2027-08-08",
          reason: "Private Clara & Patrick family week — CONFIDENTIAL",
          createdBy: "clara.elliott.bauza@gmail.com",
          createdAt: "2027-01-05T10:00:00.000Z",
        },
      ];

      const ics = generateOutboundIcal(
        [confirmed, pendingHold, cancelled, expired],
        ownerBlocks
      );

      expect(ics).toContain("BEGIN:VCALENDAR");
      expect(ics).toContain("END:VCALENDAR");
      expect(ics).toContain("BEGIN:VEVENT");
      expect(ics).toContain("END:VEVENT");

      // Only 2 events: 1 confirmed booking + 1 owner block
      const eventMatches = ics.match(/BEGIN:VEVENT/g) ?? [];
      expect(eventMatches).toHaveLength(2);
      expect(ics).toContain("booking-cdp_confirmed_1@casadelpantanoes.com");
      expect(ics).toContain("owner-block-blk_family_1@casadelpantanoes.com");
      expect(ics).not.toContain("cdp_hold_2");
      expect(ics).not.toContain("cdp_cancelled_3");
      expect(ics).not.toContain("cdp_expired_4");

      // ZERO Guest PII & ZERO sensitive internal details
      const forbiddenStrings = [
        "María",
        "García-Confidential",
        "maria.secret@example.com",
        "+34 699 888 777",
        "699 888 777",
        "PASS-999888777",
        "Calle Secreta 42",
        "CDP-SECRET99",
        "secret gate code",
        "cs_test_secret",
        "pi_test_secret",
        "CONFIDENTIAL",
        "clara.elliott.bauza@gmail.com",
      ];
      for (const secret of forbiddenStrings) {
        expect(ics).not.toContain(secret);
      }

      // Round-trip parse verification
      const roundTripped = parseIcalString(ics);
      expect(roundTripped).toHaveLength(2);
      expect(roundTripped[0]).toMatchObject({
        startDate: "2027-06-10",
        endDate: "2027-06-14",
      });
      expect(roundTripped[1]).toMatchObject({
        startDate: "2027-08-01",
        endDate: "2027-08-08",
      });
    });
  });
});
