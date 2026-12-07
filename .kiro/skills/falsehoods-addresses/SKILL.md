---
name: falsehoods-addresses
description: Real-world rules for postal addresses, countries, regions, geocoding, and coordinates, including Colombian address formats. Use whenever designing or validating address forms, shipping, delivery, maps, geolocation, country or region pickers, or storing latitude and longitude.
---
# Addresses, countries, and geolocation

Distilled from falsehoods-about-addresses and maps literature. Source list: https://github.com/kdeldycke/awesome-falsehood (addresses and geography sections).

## ADDR-001 [high] Do not hard-code address structure
**Rule:** Do not require street, city, state, and postal code for every country. Store a country code plus structured fields that are optional and country-aware, or free-form lines with a validated country.
**Verify:** Tests save addresses without state or postal code and from several countries.

## ADDR-002 [medium] Postal codes are optional and vary
**Rule:** Treat postal codes as optional strings; validate by country only when the format is known and current. Never cast to a number.
**Verify:** Leading zeros and alphanumeric codes round-trip.

## ADDR-003 [medium] Preserve Colombian nomenclature
**Rule:** Colombian addresses use forms such as "Calle 72 # 10-34, Apto 502, Barrio Chapinero". Do not strip "#", "-", or ordinal marks, and offer fields for unit, neighborhood, and delivery notes.
**Verify:** A test stores and prints "Carrera 7 # 71-21 Torre B, Of. 1204" unchanged.

## ADDR-004 [medium] An address is not exactly a point
**Rule:** Geocoding is approximate. Store coordinates with provenance and precision, and do not treat them as identity or equality keys.
**Verify:** Schema records source and accuracy for geocoded points.

## ADDR-005 [high] Coordinate order and datum
**Rule:** Be explicit about order: GeoJSON uses [longitude, latitude]; most APIs use (latitude, longitude). Use WGS84 unless documented otherwise, and do not compare floating-point coordinates for equality.
**Verify:** Tests check a known city lands in the right hemisphere after a serialization round-trip.

## ADDR-006 [medium] People have many addresses and they change
**Rule:** Allow multiple addresses per person or organization, with validity dates when history matters.
**Verify:** Data model supports more than one address and updates without losing history when required.

## ADDR-007 [medium] Country data changes
**Rule:** Use maintained ISO 3166 data from a library for country and subdivision codes; do not equate country with language, currency, or time zone.
**Verify:** Country lists come from a dependency or a generated file with a version.

## ADDR-008 [low] Some places lack street names
**Rule:** Allow landmark or directions text for places without formal addresses.
**Verify:** A "reference/landmark" field exists in forms that need delivery.

## Sources
- https://github.com/kdeldycke/awesome-falsehood
