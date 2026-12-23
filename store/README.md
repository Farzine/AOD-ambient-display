# Publishing in the Microsoft Store

Everything to upload is made by two commands and lands in `release/store`:

```
npm run dist:store   # AmbientDisplay-Store-1.0.0.appx
npm run demo         # media/: trailer, thumbnail, screenshots, hero art, tile
```

## Steps

1. **Account.** Sign in at [Partner Center](https://partner.microsoft.com/dashboard) and open a developer account.
2. **Name.** Create a new app (MSIX) and reserve the name `Ambient Display`. If it is taken, reserve another one.
3. **Identity.** Open **Product management, Product identity** and fill in all four values of [identity.json](identity.json):
   `Package/Identity/Name` to `identityName`, `Package/Identity/Publisher` to `publisher`, `Package/Properties/PublisherDisplayName` to `publisherDisplayName`. Set `displayName` to the reserved name, letter for letter, as **Manage app names** shows it.
4. **Package.** Run `npm run dist:store` and upload the `.appx` file. Do not sign it: Microsoft does that.
5. **Privacy and support.** Push this repository first, so that both links work.
   - Does the app access, collect or transmit personal information? **Yes** (it sends the coordinates of the chosen city to the weather service).
   - Privacy policy: `https://github.com/Farzine/bangladesh-ambient-display/blob/main/docs/PRIVACY.md`
   - Website: `https://github.com/Farzine/bangladesh-ambient-display`
   - Support: `https://github.com/Farzine/bangladesh-ambient-display/issues`
6. **Properties.** Category **Personalization**. Price **Free**: the built-in weather service is free for non-commercial use only, so a paid app needs an Open-Meteo plan.
7. **Age rating.** Fill in the questionnaire. The app has no violence, no sexual content, no gambling, no purchases, no user contact, and does not share the user's location.
8. **Submission options.** Paste the two texts at the end of this page.
9. **Listing.** Paste the texts below and upload the files from `release/store/media`.

For every later version, raise `version` in `package.json` first. Partner Center refuses a number that was used before.

## Listing, English (United States)

### Short description (max 270)

Turn an idle PC into a calm, full-screen display: a large clock, the English, Bangla and Islamic calendars, Bangladesh holidays, live weather and a little English every day. 17 themes, no account, no ads.

### Description (max 10000)

When you step away, your screen does not have to go dark. Ambient Display turns it into a clock you can read from across the room, with the day's calendars, weather and holidays around it.

ON ONE SCREEN
A large clock with 12 or 24 hours. The English, Bangla and Islamic (Hijri) calendars side by side. Upcoming Bangladesh holidays in English and Bangla, with the government lists for 2026 and 2027 built in. The weather now and for the next days, for the city you choose. An English word, phrase, quote or fact with its Bangla meaning.

THERE WHEN YOU ARE AWAY
The app waits in the tray and opens the display once the PC has been idle for the time you set. It closes when you move the mouse. It waits while a video, game or presentation is on, and stays closed while an app window is open on that monitor. You can turn both rules off. Ctrl + Alt + D opens it at any time.

MADE TO FIT YOUR ROOM
Choose one of 17 themes, or change the background, colors, fonts, sizes and transparency yourself. Every calendar can have its own font. Move and resize the panels with the mouse in a live preview. Save your own themes, use your own pictures, or show a slideshow.

PRIVATE BY DESIGN
No account, no ads, no analytics. You choose a city; the app does not read your location. Settings stay on your PC.

GOOD TO KNOW
Weather needs an internet connection. Without one, the last known weather stays on screen with its age. Islamic dates follow the announcements in Bangladesh where they are known and are calculated otherwise, so you can shift them by up to three days. Holidays after 2027 are calculated and marked until an official list is out. Windows does not let apps draw over its lock screen: after you lock the PC, the display waits behind the lock screen. This version cannot be set as the Windows screensaver.

Weather data by Open-Meteo.com (CC BY 4.0).

### Product features (max 200)

- Large clock that is easy to read from across the room
- English, Bangla and Islamic (Hijri) calendars side by side
- Bangladesh public holidays in English and Bangla
- Live weather and forecast for the city you choose
- An English word, phrase, quote or fact with its Bangla meaning
- 17 themes, and an editor for your own
- Its own text font for every calendar
- Opens when the PC is idle and closes when you move the mouse
- Stays closed while an app window, video, game or presentation is open
- Works on one or several monitors, also upright ones
- Works offline with the last known weather
- No account, no ads, no analytics

### Search terms (max 7)

- ambient display
- always on display
- desk clock
- bangla calendar
- hijri calendar
- bangladesh holidays
- weather clock

### Copyright (max 200)

© 2026 Farzine

### Screenshot captions (max 200)

- 1-display.png: The whole day on one screen: clock, three calendars, weather, holidays and a word to learn.
- 2-aurora.png: Aurora, one of the themes with a slowly moving background.
- 3-bangladesh-night.png: Bangladesh Night, in the colors of the flag.
- 4-glassmorphism.png: Glassmorphism, with clear panels over a river sunset.
- 5-themes.png: Preview a theme before you apply it.
- 6-calendars.png: Weekend days, month names, digits and a font for every calendar.
- 7-layout.png: Move and resize every panel with the mouse.
- 8-windows.png: Decide when the display opens and when it stays closed.

### Trailer title (max 255)

Ambient Display in one minute

### What's new (max 1500)

Leave this empty for the first version.

## Submission options

### Why the app needs runFullTrust (max 1000)

Ambient Display is a desktop app built with Electron, which runs as a full-trust Win32 process. It uses this to read the idle time of the PC, to see whether a full-screen app, a video or another app window is open so that it does not cover it, to show a full-screen window on the chosen monitor, to stay in the notification area and to offer a keyboard shortcut. It runs as the current user, never asks for administrator rights, installs no driver or service and does not change Windows settings.

### Notes for certification (max 2000)

No account or key is needed. After the start, the full-screen display opens. Esc closes it and leaves the app in the notification area. Ctrl + Alt + D opens it again. A right-click on the tray icon shows Settings and Quit.

To test the automatic display: open Settings, Windows integration, set Idle time to 1 minute, close or minimize every window, including Settings, and leave the mouse and keyboard alone for a minute. The display opens and closes again when the mouse moves. While an app window is open on that monitor, the display stays closed on purpose. The switch "Stay closed while an app window is open" turns this off.

Starting with Windows is off at first. The user turns it on in the Windows startup settings, which the app opens from Settings, Windows integration, Starting.

The weather comes from Open-Meteo.com and the online holiday list from Google's public holiday calendar. Both are public and need no key.
