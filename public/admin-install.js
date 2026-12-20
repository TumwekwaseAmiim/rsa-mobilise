/*
 * RSA Mobilise — administrator dashboard installation control.
 * The button is physically located inside #dashboard, which admin.js
 * displays only after Firebase verifies the admin: true custom claim.
 * Installation never grants admin permissions.
 */
const installButton = document.getElementById('installAppBtn');
const installHelp = document.getElementById('installAppHelp');
let installPrompt = null;

function setHelp(message) {
  if (installHelp) installHelp.textContent = message;
}

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
}

function setInstalledState() {
  if (!installButton) return;
  if (isInstalled()) {
    installButton.disabled = true;
    installButton.textContent = 'RSA Mobilise is installed';
    setHelp('This device is already running RSA Mobilise as an installed app.');
  }
}

if (installButton) {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    installButton.disabled = false;
    installButton.textContent = 'Install RSA Mobilise';
    setHelp('Your browser supports the installation prompt. Select Install RSA Mobilise.');
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    setInstalledState();
    setHelp('Installation completed. Open RSA Mobilise from your home screen, app list or desktop.');
  });

  installButton.addEventListener('click', async () => {
    if (isInstalled()) {
      setInstalledState();
      return;
    }

    if (!installPrompt) {
      setHelp(
        'This browser has not provided an automatic install prompt. On Android, open the browser menu and choose “Install app” or “Add to Home screen” if offered. On a PC, use the browser menu to create an app shortcut. Installation availability depends on browser support.'
      );
      return;
    }

    try {
      installButton.disabled = true;
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setHelp('You accepted the installation. Follow the browser prompt to complete it.');
      } else {
        setHelp('Installation was cancelled. You can try again when the browser offers the prompt.');
      }
    } catch (error) {
      console.error('Install prompt error:', error);
      setHelp('The browser could not open the install prompt. Use the browser menu to install or add the site to your home screen if that option is available.');
    } finally {
      installPrompt = null;
      installButton.disabled = false;
      setInstalledState();
    }
  });

  setInstalledState();

  // Register the service worker from the admin page as well.
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./service-worker.js', {scope: './'})
      .then(registration => console.log('RSA PWA service worker:', registration.scope))
      .catch(error => {
        console.warn('RSA service worker registration failed:', error);
        setHelp('The service worker could not be registered. Check the PWA files and reload this page.');
      });
  }
}
