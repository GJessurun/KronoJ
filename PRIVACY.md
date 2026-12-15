# KronoJ Privacy Policy

**Effective date:** December 15, 2026

KronoJ is a desktop application for calculating Jewish calendar dates and zmanim. It is developed by jessu.

## Information used by KronoJ

KronoJ may process:

- a location selected by you on the map;
- coordinates obtained from your device's geolocation service;
- the label and country code associated with the location;
- your language, liturgy, notification, startup, update, and window-size preferences;
- notification schedules generated on your device.

Location calculations are performed locally. KronoJ does not require an account and does not send your preferences or notification schedule to a KronoJ server.

## OpenStreetMap and Nominatim

When you search for or reverse-geocode a location, KronoJ sends the relevant search text or coordinates to the OpenStreetMap Nominatim service:

- `https://nominatim.openstreetmap.org/`

OpenStreetMap and Nominatim process those requests under their own privacy policies. KronoJ does not add personal account information to these requests. Map tiles are loaded from OpenStreetMap tile servers when the map is displayed.

## Local storage and retention

KronoJ stores selected locations and preferences locally on your device. The desktop version uses Tauri's local store and also retains the selected location in local browser storage. Geocoding and reverse-geocoding results may be kept in memory for up to 24 hours for in-process caching.

This data remains until you remove it in KronoJ settings or uninstall the application and remove its application data. GPS coordinates and locations are not uploaded to KronoJ's own servers. Search and geocoding requests sent to OpenStreetMap are subject to that provider's retention policies.

## Notifications

With your permission, KronoJ schedules desktop notifications locally and only while the application is running. Notification schedules and the selected zmanim remain on your device. KronoJ does not send notification content to a KronoJ server.

## Updates

KronoJ may check for signed updates from GitHub Releases according to your update preference. This request can disclose technical information such as your IP address to GitHub. KronoJ does not collect analytics or advertising identifiers.

## Deleting data

You can clear the selected cached location or uninstall KronoJ to remove local application data. In the application, location and preference changes are saved locally. If you want a location cache cleared, remove the location data through KronoJ's settings or uninstall the application and delete the remaining KronoJ application data from your device.

## Children

KronoJ is not directed to children and is not designed to collect personal information from children.

## Contact

Privacy questions or deletion requests can be sent to the repository owner through:

- `https://github.com/GJessurun/KronoJ/issues`
