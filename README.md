# Smart Ambient Display

A full-screen display for Windows 10 and 11 (64-bit): a large clock, the Gregorian, Bangla and Hijri calendars, Bangladesh holidays, live weather and a daily bit of English.

## Install

1. Run `AmbientDisplay-Setup-1.0.0.exe` and follow the steps. It installs for your own Windows account, so no administrator password is needed.
2. The installer has no paid code-signing certificate, so Windows SmartScreen may say "Windows protected your PC". Choose **More info**, then **Run anyway**.
3. The display opens. To remove the app, use Windows Settings, Apps. Your settings stay in `%APPDATA%\Ambient Display` until you delete that folder.

`AmbientDisplay-Portable-1.0.0.exe` runs without installing. It has every feature except the Windows screensaver option and automatic app updates. It starts more slowly because it unpacks itself each time.

## Use

| To do this | Do this |
| --- | --- |
| Open or close the display | Press **Ctrl + Alt + D** in any program, or click the icon near the Windows clock |
| Close the display | **Esc** |
| Switch full screen on or off | **F11** inside the display |
| Open the settings | Move the mouse on the display and click the gear, or right-click the tray icon |
| See another month | Use the arrows on a calendar |
| See another word or phrase | Use the arrows on the learning panel |

F11 only works inside the display, because taking it over everywhere would break it in browsers. You can choose another shortcut in **Windows integration**.

Settings are saved at once. A new theme is shown as a preview until you choose **Apply**. If you want this for every change, turn off **Save changes right away** in **General**. There you can also export, import and restore settings.

## Start with Windows

Open **Settings, Windows integration, Starting** and turn on **Start with Windows**. **Start quietly in the tray** makes the app wait in the background until the PC is idle. Windows also lists the app under Settings, Apps, Startup.

## Screensaver mode

Choose one under **Windows integration, When the PC is idle**:

- **This app, from the tray** (the default). The display opens after the idle time, 5 minutes at first. It can wait while a video, game or presentation is on. The app must be running, so also turn on **Start with Windows**.
- **The Windows screensaver**. Windows starts the display itself, even if the app is not running, and can ask for your password afterwards. When you turn this off, your old screensaver comes back.

The app cannot unlock Windows and never sees your password. Windows does not let any app draw over its lock screen or while the PC sleeps. After **Windows + L** the display waits behind the lock screen, so it is there as soon as you unlock.

To see the display while the PC is locked, choose **Lock PC and show display** in the tray menu, or **Lock now** under **Windows integration, Lock and sleep**. This turns on the Windows screensaver with a password, because that is the only thing Windows shows on a locked PC. It needs the installed version. The screen then stays on, also on battery, unless you turn off **Keep the screen on while the display is showing**.

If a password-protected screensaver is set to lock your PC, the tray app does not keep the screen awake, so the lock still happens.

## Weather

The weather works without a key through [Open-Meteo](https://open-meteo.com/). **Its free service is for non-commercial use only.** For business use, buy a key from Open-Meteo and enter it as described below.

To use [OpenWeatherMap](https://openweathermap.org/api) instead:

1. Create a free account on their website and confirm your email address.
2. Copy the key from the **API keys** page of your account.
3. In the app, open **Settings, Weather, Weather service**, choose **OpenWeatherMap**, paste the key and save it.

A new key can take a few hours to work. Keys are kept in plain text in `secrets.json` in the app's data folder and are not part of a settings export. Without internet, the last known weather stays on screen with its age.

## Calendars and holidays

- **Bangla**: the calendar used in Bangladesh since the 2019 revision. 1 Boishakh is always 14 April.
- **Hijri**: month starts announced in Bangladesh where known, otherwise the Umm al-Qura calendar plus one day. The moon decides, so you can shift the date by up to 3 days in **Calendars**. Holidays that depend on the moon move with it.
- **Fonts**: each calendar can have its own text font under **Calendars, Text font**, from the bundled fonts or the ones on your PC.
- **Holidays**: the government lists for 2026 and 2027 are built in. Later years are calculated and marked with `*` until an official list is added.

### Add a new year without updating the app

In **Settings, Bangladesh holidays, Holiday data** you can import a `.json` or `.ics` file, or enter a web address that the app reads once a week. Google's public holiday calendar is the default online source. It only fills years without a government list.

[docs/holidays.example.json](docs/holidays.example.json) shows the format:

| Field | Meaning |
| --- | --- |
| `date`, `until` | First day, and the last day if there is more than one |
| `en`, `bn` | Name in English and Bangla |
| `kind` | `public`, `executive` or `optional` |
| `moon` | `true` if the date depends on the moon |
| `group`, `regional` | Optional: the community, or `true` if it applies to some districts only |
| `hijriMonthStarts` | Optional: announced first days of Hijri months, as `"year-month": "date"` |

A year in your file replaces the whole built-in year.

## English learning

Add your own words in **Settings, English learning**, or import a list. A CSV file needs the columns `category,english,bangla,note`. Categories are `vocabulary`, `phrases`, `idioms`, `motivation`, `thoughts`, `jokes`, `facts`, `lessons`, `famous` and `custom`. Save the file as UTF-8 so that Bangla stays readable.

## App updates

There is no update server yet. To offer updates, raise `version` in `package.json`, build, and put the new Setup file and `release/latest.yml` in the same `https://` folder. Enter the address of that folder in **Settings, General, App updates**. Only use a folder you control, because the app installs what it finds there.

## Build from source

You need [Node.js](https://nodejs.org/) 22.12 or newer. The finished app needs neither Node.js nor a server.

```
npm ci
npm start         # build and run
npm test          # calendar, holiday, settings, content and weather checks
npm run test:app  # checks that drive the real app
npm run dist      # installer and portable .exe in release/
```

On a Windows test PC, `node tests/e2e/windows.mjs --setup <installer>` also checks the installer, real idle time, start-up entry, screensaver and live services. It installs and removes the app and changes the screensaver setting. `.github/workflows/windows.yml` runs everything on GitHub's Windows machines.

| Folder | Content |
| --- | --- |
| `src/main` | Windows, tray, idle and lock handling, screensaver, weather and holiday services |
| `src/renderer` | The display and the settings, in React and Tailwind |
| `src/shared` | Calendar rules, holiday data, learning content, themes and settings |
| `native` | The small `AmbientDisplay.scr` program that Windows starts. `scripts/build-scr.sh` rebuilds it with MinGW |
| `assets`, `build` | Wallpapers, icon and installer script |

## Sources and rights

- Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0) or OpenWeatherMap.
- Fonts come from the Fontsource packages, under the SIL Open Font License.
- The `night-lake` wallpaper was rebuilt from the reference picture supplied for this project. Check that you may use that picture before you sell or publish the app. The other wallpapers were made for this app.
