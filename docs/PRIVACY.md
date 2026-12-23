# Privacy policy for Ambient Display

Last changed: 24 December 2026

Ambient Display is a clock, calendar and weather display for Windows, made by Farzine. It has no account, no ads and no analytics. Its maker receives no data from it.

## What stays on your PC

Your settings, your own words and dates, imported pictures, the last weather report and holiday data are kept in the app's data folder on your PC. **Settings, About, Open folder** shows it. If you enter a key for a weather service, it is kept there too, as plain text in `secrets.json`, and is not part of a settings export.

The app does not read your location. You choose a city yourself.

To decide when to open, the app asks Windows how long the PC has been idle, whether a video or game is running, and whether another app has a window open on the monitor. For this it looks at the size, position, type and title of open windows. It uses this at that moment only and does not store or send it.

## What the app sends

The app contacts these services directly over an encrypted connection (HTTPS). Like every website, they see your internet address (IP address).

| Service | When | What it receives |
| --- | --- | --- |
| [Open-Meteo](https://open-meteo.com/en/terms) | To refresh the weather, and when you search for a city | The coordinates of the city you chose, the text you search for, and your key if you entered one |
| [OpenWeatherMap](https://openweathermap.org/privacy-policy) | Only if you choose this weather service | The coordinates of the city you chose and your key |
| [Google Calendar](https://policies.google.com/privacy) | About once a week, to read Google's public list of Bangladesh holidays | No information from the app |
| A holiday or update address you enter yourself | Only if you enter one | No information from the app |

The version from the Microsoft Store has no update address. Microsoft delivers its updates.

## Your choices

- Turn off the online holiday list in **Settings, Bangladesh holidays, Holiday data**.
- Without internet the app keeps working, with the last known weather.
- **Settings, General, Restore all defaults** removes your settings, words and dates.
- Uninstalling the Microsoft Store version removes its data. If you had used another version of the app on the same PC, or use the installer version, also delete the folder `%APPDATA%\Ambient Display`.

## Children

The app is suitable for all ages and does not knowingly collect information from anyone, including children.

## Questions and changes

Ask at [github.com/Farzine/bangladesh-ambient-display/issues](https://github.com/Farzine/bangladesh-ambient-display/issues). Issues are public, so leave out personal information. Changes to this policy appear on this page with a new date.
