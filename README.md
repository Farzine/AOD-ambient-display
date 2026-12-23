<div align="center">

<img src="build/icon.png" width="112" alt="Ambient Display icon">

# Ambient Display

**A calm, full-screen display for an idle Windows PC:** a large clock, the English, Bangla and Islamic calendars, Bangladesh holidays, live weather and a little English every day.

[![Windows checks](https://github.com/Farzine/bangladesh-ambient-display/actions/workflows/windows.yml/badge.svg)](https://github.com/Farzine/bangladesh-ambient-display/actions/workflows/windows.yml)
![Windows 10 and 11, 64-bit](https://img.shields.io/badge/Windows-10%20and%2011%2C%2064--bit-1c54b8)

[Demo](#demo) · [Install](#install) · [Use](#use) · [Settings](#settings) · [Privacy](docs/PRIVACY.md) · [Build](#build-from-source)

<a href="docs/media/demo.mp4"><img src="docs/media/demo.gif" width="720" alt="The display appears on a dark monitor, shows its three calendars, changes through several themes and is set up in the settings window"></a>

[Watch the full demo with sound (57 seconds)](docs/media/demo.mp4)

</div>

## Demo

![The display with a large clock, three calendars, weather, holidays and a word to learn](docs/media/display.jpg)

What you see in the video, and how to try it yourself:

| Time | Shown | Try it |
| --- | --- | --- |
| 0:05 | The display opens on a dark monitor | Press **Ctrl + Alt + D** |
| 0:10 | The clock and the date in three calendars | Settings, **Clock**: 12 or 24 hours, seconds, digits, font and style |
| 0:14 | English, Bangla and Islamic calendars with marked holidays | Use the arrows on a calendar to see another month |
| 0:18 | Weather for your city and the next holidays | Settings, **Weather**, **City** |
| 0:21 | A word with its Bangla meaning | Use the arrows on the panel, or click its title for quotes, idioms and facts |
| 0:25 | The built-in themes | Settings, **Themes** |
| 0:35 | Settings with a live preview | Choose a theme, look at the preview, then select **Apply** |
| 0:40 | It opens while you are away and closes when you are back | Minimize all windows and leave the PC alone for the idle time |

The date in the pictures is Bangla New Year 2027, and the weather in them is sample data.

| Aurora | Bangladesh Night |
| --- | --- |
| ![Aurora theme](docs/media/aurora.jpg) | ![Bangladesh Night theme](docs/media/bangladesh-night.jpg) |
| **Golden Sunset** | **Neon City** |
| ![Golden Sunset theme](docs/media/golden-sunset.jpg) | ![Neon City theme](docs/media/neon-city.jpg) |

## Install

You need Windows 10 (version 2004 or newer) or Windows 11, 64-bit.

| | Setup | Portable | Microsoft Store |
| --- | --- | --- | --- |
| Where | [Releases](https://github.com/Farzine/bangladesh-ambient-display/releases), `AmbientDisplay-Setup-1.0.0.exe` | [Releases](https://github.com/Farzine/bangladesh-ambient-display/releases), `AmbientDisplay-Portable-1.0.0.exe` | In preparation |
| Opens when the PC is idle | Yes | Yes | Yes |
| Works as the Windows screensaver, also on a locked PC | Yes | No | No |
| Starts with Windows | Yes | Yes | Yes, turned on in the Windows settings |
| App updates | From an address you enter | By hand | From the Store |

**Setup:** run the file and follow the steps. It installs for your own Windows account and needs no administrator password.

**Portable:** run the file. It starts more slowly, because it unpacks itself each time.

These two files have no paid code-signing certificate, so Windows SmartScreen may say "Windows protected your PC". Choose **More info**, then **Run anyway**.

**Remove:** use Windows Settings, Apps. After removing the Setup version, your settings stay in `%APPDATA%\Ambient Display` until you delete that folder.

## Use

| To do this | Do this |
| --- | --- |
| Open or close the display | Press **Ctrl + Alt + D** in any program, or click the icon near the Windows clock |
| Close the display | **Esc** |
| Switch full screen on or off | **F11** inside the display |
| Open the settings | Move the mouse on the display and click the gear, or right-click the tray icon |
| Stop the automatic display for an hour | Right-click the tray icon, **Pause automatic display for 1 hour** |

### When it opens by itself

The display opens after the idle time, 5 minutes at first. It stays closed:

- **while an app window is open** on the monitor that would show it. Minimized windows do not count. So it only opens by itself over the empty desktop.
- **while a video, game or presentation is on.**

Both rules have a switch under **Settings, Windows integration, When the PC is idle**. The shortcut and the tray icon always open the display. The app must be running, so also turn on **Start with Windows** under **Starting**.

### On a locked PC

Windows does not let any app draw over its lock screen or while the PC sleeps. There are two ways to use the display with a locked PC:

- **Windows + L:** the display waits behind the lock screen, so it is there as soon as you unlock. The rule about open app windows applies here too.
- **Lock PC and show display**, in the tray menu of the Setup version: this turns on the Windows screensaver with a password, which Windows does show on a locked PC. The screen then stays on, also on battery, unless you turn off **Keep the screen on while the display is showing**.

The app cannot unlock Windows and never sees your password. If another password-protected screensaver is set to lock your PC, the app does not hold it back.

## Settings

![The Themes page of the settings with a live preview](docs/media/settings-themes.jpg)

Changes are saved at once. A new theme is shown as a preview until you choose **Apply**. In **General** you can export, import and restore everything.

<details>
<summary><b>Weather</b></summary>

The weather works without a key through [Open-Meteo](https://open-meteo.com/). **Its free service is for non-commercial use only.** For business use, buy a key from Open-Meteo and enter it in **Settings, Weather, Weather service**.

To use [OpenWeatherMap](https://openweathermap.org/api) instead, create a free account there, copy the key from its **API keys** page, choose **OpenWeatherMap** in the same place and paste it. A new key can take a few hours to work.

Keys are kept in plain text in `secrets.json` in the app's data folder and are not part of a settings export. Without internet, the last known weather stays on screen with its age.

</details>

<details>
<summary><b>Calendars and holidays</b></summary>

- **Bangla:** the calendar used in Bangladesh since the 2019 revision. 1 Boishakh is always 14 April.
- **Hijri:** month starts announced in Bangladesh where known, otherwise the Umm al-Qura calendar plus one day. The moon decides, so you can shift the date by up to 3 days in **Calendars**. Holidays that depend on the moon move with it.
- **Fonts:** each calendar can have its own text font under **Calendars, Text font**, from the bundled fonts or the ones on your PC.
- **Holidays:** the government lists for 2026 and 2027 are built in. Later years are calculated and marked with `*` until an official list is added.

To add a year without updating the app, open **Settings, Bangladesh holidays, Holiday data** and import a `.json` or `.ics` file, or enter a web address that the app reads once a week. Google's public holiday calendar is the default online source. It only fills years without a government list.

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

</details>

<details>
<summary><b>English learning</b></summary>

Add your own words in **Settings, English learning**, or import a list. A CSV file needs the columns `category,english,bangla,note`. Categories are `vocabulary`, `phrases`, `idioms`, `motivation`, `thoughts`, `jokes`, `facts`, `lessons`, `famous` and `custom`. Save the file as UTF-8 so that Bangla stays readable.

</details>

<details>
<summary><b>Windows screensaver (Setup version)</b></summary>

Under **Windows integration, When the PC is idle** choose **The Windows screensaver**. Windows then starts the display itself, even if the app is not running, and can ask for your password afterwards. Windows does not look at open app windows for this. When you turn it off, your old screensaver comes back.

</details>

<details>
<summary><b>App updates (Setup version)</b></summary>

There is no update server yet. To offer updates, raise `version` in `package.json`, build, and put the new Setup file and `release/latest.yml` in the same `https://` folder. Enter the address of that folder in **Settings, General, App updates**. Only use a folder you control, because the app installs what it finds there.

</details>

## Questions

**The display does not open by itself.** Minimize all windows on that monitor, or turn off **Stay closed while an app window is open**. Also check that the icon is near the Windows clock and that the automatic display is not paused.

**Ctrl + Alt + D does nothing.** Another program may use these keys. Choose others under **Windows integration, Starting**.

**The Hijri date is a day off.** Shift it in **Calendars, Hijri date**.

**What does the app send?** Only the coordinates of the city you choose, to the weather service. The [privacy policy](docs/PRIVACY.md) lists every connection.

## Build from source

You need [Node.js](https://nodejs.org/) 22.12 or newer. The finished app needs neither Node.js nor a server.

```
npm ci
npm start            # build and run
npm test             # calendar, holiday, settings, content and weather checks
npm run test:app     # checks that drive the real app
npm run dist         # Setup and portable .exe in release/
npm run dist:store   # Microsoft Store package in release/store/
npm run demo         # demo video, Store pictures and the pictures on this page
```

[store/README.md](store/README.md) explains how to publish in the Microsoft Store. `npm run demo` also needs Microsoft Edge, ffmpeg and Python with numpy.

On a Windows test PC, `node tests/e2e/windows.mjs --setup <installer>` also checks the installer, real idle time, start-up entry, screensaver and live services. It installs and removes the app and changes the screensaver setting. `.github/workflows/windows.yml` runs everything on GitHub's Windows machines.

| Folder | Content |
| --- | --- |
| `src/main` | Windows, tray, idle and lock handling, screensaver, weather and holiday services |
| `src/renderer` | The display and the settings, in React and Tailwind |
| `src/shared` | Calendar rules, holiday data, learning content, themes and settings |
| `native` | The small `AmbientDisplay.scr` program that Windows starts. `scripts/build-scr.sh` rebuilds it with MinGW |
| `assets`, `build` | Wallpapers, icons and installer script |
| `store` | Microsoft Store package settings and listing texts |
| `scripts/demo` | The demo video as code: footage, edit and music |

## Sources and rights

- Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0) or OpenWeatherMap.
- Fonts come from the Fontsource packages, under the SIL Open Font License.
- The `night-lake` wallpaper was rebuilt from the reference picture supplied for this project. Check that you may use that picture before you sell or publish the app. The Microsoft Store version leaves it out. The other wallpapers and the music of the demo were made for this app.

© 2026 Farzine. All rights reserved.
