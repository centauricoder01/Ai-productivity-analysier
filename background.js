// Store blocked sites with their unblock times
let blockedSites = {};

// Get next available rule ID
async function getNextRuleId() {
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  if (rules.length === 0) return 1;
  const maxId = Math.max(...rules.map(r => r.id));
  return maxId + 1;
}

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  if (tab.windowId) {
    chrome.sidePanel.open({ windowId: tab.windowId });
  }
});

// Open side panel when keyboard shortcut is pressed
chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-side-panel') {
    chrome.windows.getCurrent((window) => {
      if (window.id) {
        chrome.sidePanel.open({ windowId: window.id });
        // Set flag to auto-start listening
        chrome.storage.local.set({ autoStartListening: true });
      }
    });
  }
});

// Listen for messages from sidepanel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'BLOCK_SITE') {
    blockSite(message.site, message.duration)
      .then(() => {
        sendResponse({ success: true, message: `${message.site} blocked for ${message.duration} minutes` });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep the message channel open for async response
  }

  if (message.type === 'GET_BLOCKED_SITES') {
    chrome.storage.local.get(['blockedSites'], (result) => {
      const sites = result.blockedSites || {};
      const activeSites = Object.entries(sites)
        .filter(([_, data]) => data.unblockTime > Date.now())
        .map(([site, data]) => ({
          site,
          remainingTime: (data.unblockTime - Date.now()) / 60000 // Return precise decimal minutes
        }));
      sendResponse({ sites: activeSites });
    });
    return true;
  }

  if (message.type === 'UNBLOCK_SITE') {
    unblockSite(message.site)
      .then(() => {
        sendResponse({ success: true, message: `${message.site} unblocked` });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message.type === 'SET_TIMER') {
    setProgressTimer(message.duration, message.interval, message.message)
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message.type === 'UNBLOCK_ALL_SITES') {
    unblockAllSites()
      .then((count) => {
        sendResponse({ success: true, count });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (message.type === 'STOP_TIMER') {
    stopProgressTimer()
      .then(() => {
        sendResponse({ success: true });
      })
      .catch(() => {
        sendResponse({ success: false });
      });
    return true;
  }

  if (message.type === 'GET_ACTIVE_TIMER') {
    chrome.storage.local.get(['activeTimer'], (result) => {
      sendResponse({ timer: result.activeTimer || null });
    });
    return true;
  }
});

// Block a website for specified duration (in minutes)
async function blockSite(site, duration) {
  try {
    // Clean up the site name
    site = site.toLowerCase().trim();

    // Convert common site names to domains
    const siteMapping = {
      'instagram': 'instagram.com',
      'facebook': 'facebook.com',
      'twitter': 'twitter.com',
      'x': 'x.com',
      'youtube': 'youtube.com',
      'reddit': 'reddit.com',
      'tiktok': 'tiktok.com',
      'netflix': 'netflix.com',
      'linkedin': 'linkedin.com',
      'snapchat': 'snapchat.com',
      'pinterest': 'pinterest.com',
      'whatsapp': 'web.whatsapp.com'
    };

    const domain = siteMapping[site] || site;

    // Check if site is already blocked
    const result = await chrome.storage.local.get(['blockedSites']);
    const sites = result.blockedSites || {};

    if (sites[domain] && sites[domain].unblockTime > Date.now()) {
      throw new Error(`${domain} is already blocked`);
    }

    // Get next available rule ID
    const newRuleId = await getNextRuleId();

    // Calculate unblock time
    const unblockTime = Date.now() + (duration * 60 * 1000);

    // Store in chrome storage
    sites[domain] = {
      unblockTime,
      ruleId: newRuleId,
      duration
    };
    await chrome.storage.local.set({ blockedSites: sites });

    // Create blocking rule
    const blockPageHTML = `
<!DOCTYPE html>
<html>
<head>
  <title>Site Blocked - Stay Focused</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
    }
    .container {
      text-align: center;
      color: white;
      max-width: 600px;
    }
    .icon {
      font-size: 120px;
      margin-bottom: 20px;
      animation: pulse 2s infinite;
    }
    @keyframes pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.05); opacity: 0.8; }
    }
    h1 {
      font-size: 3em;
      margin-bottom: 20px;
      font-weight: 700;
    }
    .site-name {
      font-size: 1.5em;
      font-weight: 600;
      background: rgba(255,255,255,0.2);
      padding: 15px 30px;
      border-radius: 50px;
      display: inline-block;
      margin: 20px 0;
    }
    .message {
      font-size: 1.3em;
      margin: 20px 0;
      line-height: 1.6;
    }
    .timer {
      font-size: 2em;
      font-weight: 700;
      background: rgba(255,255,255,0.3);
      padding: 20px 40px;
      border-radius: 15px;
      display: inline-block;
      margin-top: 30px;
      font-family: 'Courier New', monospace;
    }
    .motivational {
      font-size: 1.1em;
      margin-top: 30px;
      opacity: 0.9;
      font-style: italic;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">🚫</div>
    <h1>Site Blocked</h1>
    <div class="site-name">${domain}</div>
    <p class="message">This site is temporarily blocked to help you stay focused.</p>
    <div class="timer">⏱️ ${duration} minutes remaining</div>
    <p class="motivational">💪 Stay strong! You've got this!</p>
  </div>
</body>
</html>
`.replace(/\n/g, '').replace(/\s+/g, ' ');

    const rules = [{
      id: newRuleId,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: {
          url: `data:text/html;charset=utf-8,${encodeURIComponent(blockPageHTML)}`
        }
      },
      condition: {
        urlFilter: `*://*.${domain}/*`,
        resourceTypes: ['main_frame']
      }
    }];

    await chrome.declarativeNetRequest.updateDynamicRules({
      addRules: rules,
      removeRuleIds: []
    });

    // Set alarm to unblock after duration
    chrome.alarms.create(`unblock_${domain}`, {
      delayInMinutes: duration
    });

    // Close any open tabs with the blocked site
    chrome.tabs.query({ url: `*://*.${domain}/*` }, (tabs) => {
      tabs.forEach(tab => {
        if (tab.id) {
          chrome.tabs.remove(tab.id);
        }
      });
    });

    return { success: true, domain };
  } catch (error) {
    console.error('Error blocking site:', error);
    throw error;
  }
}

// Unblock a website
async function unblockSite(site) {
  try {
    const domain = site.toLowerCase().trim();

    // Get the rule ID from storage
    const result = await chrome.storage.local.get(['blockedSites']);
    const sites = result.blockedSites || {};

    if (sites[domain]) {
      const ruleIdToRemove = sites[domain].ruleId;

      // Remove the rule
      await chrome.declarativeNetRequest.updateDynamicRules({
        addRules: [],
        removeRuleIds: [ruleIdToRemove]
      });

      // Remove from storage
      delete sites[domain];
      await chrome.storage.local.set({ blockedSites: sites });

      // Clear the alarm
      await chrome.alarms.clear(`unblock_${domain}`);

      console.log(`Successfully unblocked ${domain}`);
    }

    return { success: true };
  } catch (error) {
    console.error('Error unblocking site:', error);
    throw error;
  }
}

// Unblock all sites
async function unblockAllSites() {
  const result = await chrome.storage.local.get(['blockedSites']);
  const sites = result.blockedSites || {};
  const siteNames = Object.keys(sites);

  for (const domain of siteNames) {
    await unblockSite(domain);
  }

  return siteNames.length;
}

// Stop progress timer
async function stopProgressTimer() {
  await chrome.storage.local.remove(['activeTimer']);
  await chrome.alarms.clear('progress_checkin');
  await chrome.alarms.clear('timer_end');
  return { success: true };
}

// Set a timer with periodic check-ins
async function setProgressTimer(totalDuration, interval, checkInMessage) {
  const startTime = Date.now();
  const endTime = startTime + (totalDuration * 60 * 1000);

  // Store timer data
  await chrome.storage.local.set({
    activeTimer: {
      startTime,
      endTime,
      interval,
      checkInMessage,
      totalDuration
    }
  });

  // Create alarm for first check-in
  chrome.alarms.create('progress_checkin', {
    delayInMinutes: interval,
    periodInMinutes: interval
  });

  // Create alarm for timer end
  chrome.alarms.create('timer_end', {
    delayInMinutes: totalDuration
  });

  return { success: true };
}

// Handle timer alarms
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'progress_checkin') {
    const result = await chrome.storage.local.get(['activeTimer']);
    const timer = result.activeTimer;

    if (timer && Date.now() < timer.endTime) {
      const remainingMinutes = Math.ceil((timer.endTime - Date.now()) / 60000);
      const notificationMessage = timer.checkInMessage || 'How is your progress going?';

      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'Progress Check-in',
        message: `${notificationMessage}\n${remainingMinutes} minutes remaining.`,
        priority: 2
      });

      // Speak and then trigger listening
      chrome.tts.speak(`${notificationMessage}. ${remainingMinutes} minutes remaining.`, {
        rate: 1.0,
        onEvent: (event) => {
          if (event.type === 'end') {
            // Open side panel and start listening
            chrome.windows.getCurrent((window) => {
              if (window.id) {
                chrome.sidePanel.open({ windowId: window.id });
                // Set flag to auto-start listening after TTS completes
                setTimeout(() => {
                  chrome.storage.local.set({ autoStartListening: true });
                }, 500);
              }
            });
          }
        }
      });
    }
  } else if (alarm.name === 'timer_end') {
    // Timer completed
    chrome.storage.local.remove(['activeTimer']);
    chrome.alarms.clear('progress_checkin');

    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Timer Completed!',
      message: 'Great job! Your timer is complete.',
      priority: 2
    });

    chrome.tts.speak('Timer completed! Great job on staying focused!', {
      rate: 1.0
    });
  } else if (alarm.name.startsWith('unblock_')) {
    const domain = alarm.name.replace('unblock_', '');
    unblockSite(domain);
  }
});


// Listen for alarms (to unblock sites automatically)
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name.startsWith('unblock_')) {
    const domain = alarm.name.replace('unblock_', '');
    unblockSite(domain);
  }
});

// Check and unblock expired sites on startup
chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.get(['blockedSites'], (result) => {
    const sites = result.blockedSites || {};
    const now = Date.now();

    Object.entries(sites).forEach(([domain, data]) => {
      if (data.unblockTime <= now) {
        unblockSite(domain);
      }
    });
  });
});

// Also check on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['blockedSites'], (result) => {
    const sites = result.blockedSites || {};
    const now = Date.now();

    Object.entries(sites).forEach(([domain, data]) => {
      if (data.unblockTime <= now) {
        unblockSite(domain);
      }
    });
  });
});