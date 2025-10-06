. Cross-Platform Focus & Blocker App
A desktop app (Windows + Mac) that blocks distracting websites/apps (YouTube, Instagram, games) across all browsers, not just Chrome extensions.
Could include focus timers, analytics, and team productivity dashboards.
👉 Real pain: Current blockers are either extension-only (not scalable) or buggy across systems.


<!-- ==================================================================================== -->


# Voice Command Chrome Extension with Gemini AI

A Chrome extension that listens to your voice commands using a **Side Panel** and processes them using Google's Gemini API.

## ⚠️ Important: Why Side Panel Instead of Popup?

Chrome extensions **cannot** reliably access the microphone in popups due to security restrictions. This extension uses Chrome's **Side Panel API**, which:
- ✅ Provides full microphone access
- ✅ Works like a popup but stays open
- ✅ Opens on the right side of your browser
- ✅ Fully functional and reliable

## Features

- 🎤 Voice recognition using Web Speech API
- ⌨️ Keyboard shortcut (Ctrl+Shift+V / Cmd+Shift+V) to open and auto-start listening
- 🤖 Integration with Google Gemini API (gemini-1.5-flash model)
- 💬 Real-time transcription display
- 🎨 Beautiful modern UI in side panel

## Setup Instructions

### 1. Get Your Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy your API key

### 2. Create Extension Files

Create a folder called `voice-assistant-extension` with these files:

```
voice-assistant-extension/
├── manifest.json
├── sidepanel.html
├── sidepanel.js
├── background.js
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

**Note:** You can delete `popup.html`, `popup.js`, `offscreen.html`, and `offscreen.js` if you created them earlier - they're not needed anymore.

### 3. Create Icons

Create three icon files (16x16, 48x48, and 128x128 pixels) or use the same image for all three sizes.

### 4. Load the Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right corner)
3. Click "Load unpacked"
4. Select your `voice-assistant-extension` folder

### 5. Configure the Extension

1. Click the extension icon in your toolbar (or press Ctrl+Shift+V)
2. A side panel will open on the right side
3. Scroll down and enter your Gemini API key
4. Click "Save API Key"

## How to Use

### Method 1: Click the Extension Icon
1. Click the extension icon in your toolbar
2. Side panel opens on the right
3. Click the microphone button
4. **Allow microphone access when prompted** (very important!)
5. Start speaking
6. AI response appears below

### Method 2: Use Keyboard Shortcut (Auto-Start)
1. Press `Ctrl+Shift+V` (Windows/Linux) or `Cmd+Shift+V` (Mac)
2. Side panel opens automatically
3. **Listening starts automatically** - just start speaking!
4. No need to click the mic button

## Granting Microphone Permission

**This is crucial!** When you click the microphone for the first time:

1. Look at the **address bar** (top of the side panel)
2. You'll see a microphone icon or a prompt
3. Click **"Allow"** to grant microphone permission
4. Permission is saved for future use

If you accidentally deny permission:
1. Click the lock/site info icon in the address bar
2. Find "Microphone" in the permissions list
3. Change it to "Allow"
4. Reload the side panel

## Troubleshooting

### "Microphone permission denied"
- Click the microphone icon in the address bar
- Select "Allow" for microphone access
- Refresh the side panel

### Side panel doesn't open
- Make sure the extension is enabled in `chrome://extensions/`
- Try reloading the extension
- Check the keyboard shortcut in `chrome://extensions/shortcuts`

### No speech detected
- Speak clearly and loud enough
- Check your system microphone is working
- Test at https://www.onlinemictest.com/

### API errors
- Verify your API key is correct (should start with "AIza")
- Check your API quota at Google AI Studio
- The extension uses `gemini-1.5-flash` model

## What's Different from Popup?

| Feature | Popup | Side Panel |
|---------|-------|-----------|
| Microphone Access | ❌ Blocked | ✅ Works |
| Stays Open | ❌ Closes easily | ✅ Stays open |
| Width | Fixed narrow | Adjustable |
| User Experience | Limited | Better |

## Files You Need

- ✅ `manifest.json` - Extension configuration
- ✅ `sidepanel.html` - UI interface
- ✅ `sidepanel.js` - Voice recognition & API logic
- ✅ `background.js` - Opens side panel on click/shortcut
- ✅ `icons/` folder - Extension icons

## Privacy

- Voice is processed locally by Chrome
- Only text transcription is sent to Gemini API
- API key stored securely in Chrome sync storage
- No external data collection

## Credits

Built with Chrome Side Panel API, Web Speech API, and Google Gemini API.