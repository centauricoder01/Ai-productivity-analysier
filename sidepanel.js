let recognition;
let isListening = false;
let finalTranscript = '';

// Initialize Speech Recognition
function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    showError('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
    return null;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    console.log('Voice recognition started');
    updateStatus('Listening...', 'listening');
  };

  recognition.onresult = (event) => {
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      } else {
        interimTranscript += transcript;
      }
    }

    document.getElementById('transcript').textContent = finalTranscript + interimTranscript;
  };

  recognition.onend = () => {
    console.log('Voice recognition ended');
    isListening = false;
    updateMicButton(false);

    if (finalTranscript.trim()) {
      updateStatus('Processing...', 'processing');
      sendToGemini(finalTranscript.trim());
    } else {
      updateStatus('No speech detected. Click mic to try again.', '');
    }
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    isListening = false;
    updateMicButton(false);

    if (event.error === 'no-speech') {
      updateStatus('No speech detected. Click mic to try again.', '');
    } else if (event.error === 'not-allowed') {
      showError('Microphone permission denied. Please click the microphone icon in the address bar and allow access.');
    } else {
      showError(`Error: ${event.error}`);
    }
  };

  return recognition;
}

// Toggle listening
function toggleListening() {
  if (!recognition) {
    recognition = initSpeechRecognition();
    if (!recognition) return;
  }

  if (isListening) {
    recognition.stop();
    isListening = false;
    updateMicButton(false);
  } else {
    finalTranscript = '';
    document.getElementById('transcript').textContent = '';
    // document.getElementById('response').textContent = '';
    // hideError();

    try {
      recognition.start();
      isListening = true;
      updateMicButton(true);
    } catch (error) {
      console.error('Error starting recognition:', error);
      showError('Failed to start voice recognition. Please try again.');
    }
  }
}

// Update mic button appearance
function updateMicButton(listening) {
  const button = document.getElementById('micButton');
  const icon = document.getElementById('micIcon');

  if (listening) {
    button.classList.add('listening');
    icon.textContent = '⏹️';
  } else {
    button.classList.remove('listening');
    icon.textContent = '🎤';
  }
}

// Update status message
function updateStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = 'status ' + type;
}

// Send transcript to Gemini API
// async function sendToGemini(text) {
//   try {
//     const apiKey = await getApiKey();

//     if (!apiKey) {
//       showError('Please set your Gemini API key first.');
//       updateStatus('Ready to listen', '');
//       return;
//     }

//     // Check if this is a blocking command
//     const blockingResult = await handleBlockingCommand(text);
//     if (blockingResult) {
//       // document.getElementById('response').textContent = blockingResult;
//       updateStatus('Complete! Click mic to speak again.', '');
//       loadBlockedSites(); // Refresh the blocked sites list
//       return;
//     }

//     const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=AIzaSyB-9bk378ENKnpnS-jzVXujW_aHNnH6EGA`, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//       },
//       body: JSON.stringify({
//         contents: [{
//           parts: [{
//             text: text
//           }]
//         }]
//       })
//     });


//     if (!response.ok) {
//       const errorData = await response.json();
//       throw new Error(errorData.error?.message || 'API request failed');
//     }

//     const data = await response.json();
//     const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';

//     document.getElementById('response').textContent = aiResponse;
//     updateStatus('Complete! Click mic to speak again.', '');
//   } catch (error) {
//     console.error('Error calling Gemini API:', error);
//     showError(`Failed to get AI response: ${error.message}`);
//     updateStatus('Error occurred. Click mic to try again.', '');
//   }
// }

// Send transcript to Gemini API


async function sendToGemini(text) {
  try {
    // Create system prompt for AI to understand commands
    const systemPrompt = `You are a productivity assistant. Analyze user commands and respond in JSON format.

      If user wants to BLOCK a website (single or multiple), respond with:
      {"action": "block", "sites": ["site1", "site2"], "duration": minutes_as_number}

      If user wants to UNBLOCK a website (single, multiple, or all), respond with:
      {"action": "unblock", "sites": ["site1", "site2"]} for specific sites
      {"action": "unblock", "sites": ["all"]} for unblocking all sites

      If user wants to SET A TIMER with periodic check-ins, respond with:
      {"action": "timer", "duration": minutes_as_number, "interval": check_in_interval_in_minutes, "message": "what to ask user"}

      If user is RESPONDING to a progress check-in about timer, respond with:
      {"action": "timer_response", "response": "brief summary of user's progress"}

      If user wants to STOP/CANCEL a timer, respond with:
      {"action": "stop_timer"}

      For normal conversation, respond with:
      {"action": "chat", "response": "your helpful response"}

      User said: "${text}"

      Respond ONLY with valid JSON, no other text.`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=AIzaSyB-9bk378ENKnpnS-jzVXujW_aHNnH6EGA`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: systemPrompt
          }]
        }]
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'API request failed');
    }

    const data = await response.json();
    let aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';

    // Clean up the response to get pure JSON
    aiResponse = aiResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Parse AI response
    let parsedResponse;
    try {
      parsedResponse = JSON.parse(aiResponse);
    } catch (e) {
      // If JSON parsing fails, treat as chat
      parsedResponse = { action: 'chat', response: aiResponse };
    }

    // Handle different actions
    if (parsedResponse.action === 'block') {
      const sites = parsedResponse.sites || [parsedResponse.site];
      const blockResults = [];
      for (const site of sites) {
        const result = await blockSiteFromAI(site, parsedResponse.duration);
        blockResults.push(result);
      }
      const message = blockResults.join('. ');
      speakText(message);
      document.getElementById('transcript').textContent += '\n\n' + message;
      loadBlockedSites();
    } else if (parsedResponse.action === 'unblock') {
      const sites = parsedResponse.sites || [parsedResponse.site];
      if (sites.includes('all')) {
        const unblockResult = await unblockAllSites();
        speakText(unblockResult);
        document.getElementById('transcript').textContent += '\n\n' + unblockResult;
      } else {
        const unblockResults = [];
        for (const site of sites) {
          const result = await unblockSiteFromAI(site);
          unblockResults.push(result);
        }
        const message = unblockResults.join('. ');
        speakText(message);
        document.getElementById('transcript').textContent += '\n\n' + message;
      }
      loadBlockedSites();
    } else if (parsedResponse.action === 'timer') {
      const timerResult = await setProgressTimer(parsedResponse.duration, parsedResponse.interval, parsedResponse.message);
      speakText(timerResult);
      document.getElementById('transcript').textContent += '\n\n' + timerResult;
      loadActiveTimer();
    } else if (parsedResponse.action === 'stop_timer') {
      const stopResult = await stopTimer();
      speakText(stopResult);
      document.getElementById('transcript').textContent += '\n\n' + stopResult;
      loadActiveTimer();
    } else if (parsedResponse.action === 'timer_response') {
      // User responded to check-in, just acknowledge
      const ackMessage = "Got it! Keep going, you're doing great!";
      speakText(ackMessage);
      document.getElementById('transcript').textContent += '\n\n' + ackMessage;
    } else {
      // Normal chat response
      speakText(parsedResponse.response);
      document.getElementById('transcript').textContent += '\n\n' + parsedResponse.response;
    }

    updateStatus('Complete! Click mic to speak again.', '');
  } catch (error) {
    console.error('Error calling Gemini API:', error);
    showError(`Failed to get AI response: ${error.message}`);
    updateStatus('Error occurred. Click mic to try again.', '');
  }
}

// Text-to-speech function
function speakText(text) {
  if ('speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    speechSynthesis.speak(utterance);
  }
}

// Block site using AI response
async function blockSiteFromAI(site, duration) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'BLOCK_SITE', site, duration },
      (response) => {
        if (response.success) {
          resolve(`Successfully blocked ${site} for ${duration} minutes. Stay focused!`);
        } else {
          resolve(`Failed to block ${site}: ${response.error}`);
        }
      }
    );
  });
}

// Unblock site using AI response
async function unblockSiteFromAI(site) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'UNBLOCK_SITE', site },
      (response) => {
        if (response.success) {
          resolve(`Successfully unblocked ${site}.`);
        } else {
          resolve(`Failed to unblock ${site}: ${response.error}`);
        }
      }
    );
  });
}

// Set progress timer with periodic check-ins
async function setProgressTimer(duration, interval, message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'SET_TIMER', duration, interval, message },
      (response) => {
        if (response.success) {
          resolve(`Timer set for ${duration} minutes. I'll check in every ${interval} minutes.`);
        } else {
          resolve(`Failed to set timer: ${response.error}`);
        }
      }
    );
  });
}


// Handle blocking commands
async function handleBlockingCommand(text) {

  // Check if it's a blocking command
  const blockPatterns = [
    /block\s+(\w+)\s+for\s+(\d+)\s*(minute|minutes|min|mins|hour|hours|hr|hrs)/i,
    /don't let me (open|access|visit|use)\s+(\w+)\s+for\s+(\d+)\s*(minute|minutes|min|mins|hour|hours|hr|hrs)/i,
    /block\s+(\w+)\s+(\d+)\s*(minute|minutes|min|mins|hour|hours|hr|hrs)/i
  ];

  for (const pattern of blockPatterns) {
    const match = text.match(pattern);
    if (match) {
      let site, duration, unit;

      if (pattern.source.includes("don't let me")) {
        site = match[2];
        duration = parseInt(match[3]);
        unit = match[4];
      } else {
        site = match[1];
        duration = parseInt(match[2]);
        unit = match[3];
      }

      // Convert hours to minutes
      if (unit.startsWith('hour') || unit.startsWith('hr')) {
        duration = duration * 60;
      }

      // Send blocking command to background
      return new Promise((resolve) => {
        chrome.runtime.sendMessage(
          { type: 'BLOCK_SITE', site, duration },
          (response) => {
            if (response.success) {
              resolve(`✅ Successfully blocked ${site} for ${duration} minutes. Stay focused! 🎯`);
            } else {
              resolve(`❌ Failed to block ${site}: ${response.error}`);
            }
          }
        );
      });
    }
  }

  // Check if it's an unblocking command
  const unblockPatterns = [
    /unblock\s+(\w+)/i,
    /let me (open|access|visit|use)\s+(\w+)/i
  ];

  for (const pattern of unblockPatterns) {
    const match = text.match(pattern);
    if (match) {
      const site = match[1] || match[2];

      return new Promise((resolve) => {
        chrome.runtime.sendMessage(
          { type: 'UNBLOCK_SITE', site },
          (response) => {
            if (response.success) {
              resolve(`✅ Successfully unblocked ${site}. You can now access it.`);
            } else {
              resolve(`❌ Failed to unblock ${site}: ${response.error}`);
            }
          }
        );
      });
    }
  }

  return null; // Not a blocking command
}

// Get API key from storage
function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['geminiApiKey'], (result) => {
      resolve(result.geminiApiKey || '');
    });
  });
}

// Show error message
function showError(message) {
  const errorDiv = document.getElementById('errorMessage');
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';
}

// Unblock all sites
async function unblockAllSites() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'UNBLOCK_ALL_SITES' },
      (response) => {
        if (response.success) {
          resolve(`Successfully unblocked all sites. ${response.count} sites unblocked.`);
        } else {
          resolve(`Failed to unblock all sites: ${response.error}`);
        }
      }
    );
  });
}

// Stop active timer
async function stopTimer() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: 'STOP_TIMER' },
      (response) => {
        if (response.success) {
          resolve('Timer stopped successfully.');
        } else {
          resolve('No active timer to stop.');
        }
      }
    );
  });
}

// Load and display active timer
function loadActiveTimer() {
  chrome.runtime.sendMessage({ type: 'GET_ACTIVE_TIMER' }, (response) => {
    const timerDisplay = document.getElementById('activeTimerDisplay');

    if (!timerDisplay) {
      console.error('activeTimerDisplay element not found');
      return;
    }

    if (!response || !response.timer) {
      timerDisplay.innerHTML = '<p style="color: #999; font-style: italic; font-size: 13px;">No active timer</p>';
      return;
    }

    const timer = response.timer;
    const remainingMs = timer.endTime - Date.now();
    const remainingMinutes = Math.floor(remainingMs / 60000);
    const remainingSeconds = Math.floor((remainingMs % 60000) / 1000);
    const timeDisplay = `${remainingMinutes}:${remainingSeconds.toString().padStart(2, '0')}`;

    timerDisplay.innerHTML = `
      <div class="blocked-site-item" style="border-left-color: #10b981;">
        <div class="site-info">
          <span class="site-name">Progress Timer</span>
          <span class="timer-display" style="background: #d1fae5; color: #065f46;">⏱️ ${timeDisplay} remaining</span>
          <div style="font-size: 11px; color: #666; margin-top: 4px;">Check-in every ${timer.interval} minutes</div>
        </div>
        <button onclick="stopTimerManually()" class="unblock-btn" style="background: #10b981;">Stop Timer</button>
      </div>
    `;
  });
}

// Manually stop timer
window.stopTimerManually = async function () {
  const result = await stopTimer();
  speakText(result);
  updateStatus('Timer stopped', 'processing');
  setTimeout(() => updateStatus('Ready to listen', ''), 2000);
  loadActiveTimer();
};

// Load and display blocked sites
function loadBlockedSites() {
  chrome.runtime.sendMessage({ type: 'GET_BLOCKED_SITES' }, (response) => {
    const blockedList = document.getElementById('blockedSitesList');

    // Safety check
    if (!blockedList) {
      console.error('blockedSitesList element not found');
      return;
    }

    if (!response || !response.sites || response.sites.length === 0) {
      blockedList.innerHTML = '<p style="color: #999; font-style: italic; font-size: 13px;">No sites currently blocked</p>';
      return;
    }

    blockedList.innerHTML = response.sites.map(({ site, remainingTime }) => {
      // Convert remaining time from minutes to total seconds
      const totalSeconds = Math.floor(remainingTime * 60);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      const timeDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      return `
        <div class="blocked-site-item">
          <div class="site-info">
            <span class="site-name">${site}</span>
            <span class="timer-display">⏱️ ${timeDisplay} remaining</span>
          </div>
          <button onclick="unblockSiteManually('${site}')" class="unblock-btn">Unblock</button>
        </div>
      `;
    }).join('');
  });
}

// Manually unblock a site
window.unblockSiteManually = function (site) {
  if (!site) return;

  chrome.runtime.sendMessage({ type: 'UNBLOCK_SITE', site }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('Runtime error:', chrome.runtime.lastError);
      showError('Failed to unblock site');
      return;
    }

    if (response && response.success) {
      loadBlockedSites();
      updateStatus(`${site} has been unblocked`, 'processing');
      setTimeout(() => updateStatus('Ready to listen', ''), 2000);
    } else {
      showError(`Failed to unblock ${site}: ${response?.error || 'Unknown error'}`);
    }
  });
};

// Event listeners
document.getElementById('micButton').addEventListener('click', toggleListening);

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
  loadBlockedSites();
  loadActiveTimer();
  setInterval(loadBlockedSites, 1000);
  setInterval(loadActiveTimer, 1000);

  // Check if we should auto-start listening (from keyboard shortcut)
  setTimeout(() => {
    chrome.storage.local.get(['autoStartListening'], (result) => {
      if (result.autoStartListening) {
        chrome.storage.local.remove(['autoStartListening']);
        console.log('Auto-starting listening...');
        setTimeout(() => {
          toggleListening();
        }, 300);
      }
    });
  }, 100);
});