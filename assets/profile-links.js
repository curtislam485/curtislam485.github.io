(() => {
  const manifest = new URL('../profile/links.json', document.currentScript.src);

  function enableLink(name, destination, title) {
    const link = document.querySelector(`[data-profile-link="${name}"]`);
    if (!link) return;
    link.href = destination;
    link.removeAttribute('aria-disabled');
    if (title) link.title = title;
    else link.removeAttribute('title');
  }

  function enableEmailCopy(email) {
    const button = document.querySelector('[data-copy-email]');
    if (!button) return;
    const feedback = button.nextElementSibling;
    let timeout, latestAttempt = 0;

    button.addEventListener('click', async () => {
      const attempt = ++latestAttempt;
      clearTimeout(timeout);
      feedback.textContent = '';
      try {
        await navigator.clipboard.writeText(email);
        if (attempt !== latestAttempt) return;
        feedback.textContent = 'Email copied';
        timeout = setTimeout(() => { feedback.textContent = ''; }, 2400);
      } catch {
        if (attempt === latestAttempt) feedback.textContent = `Select and copy ${email}`;
      }
    });
    button.disabled = false;
  }

  fetch(manifest, { cache: 'no-cache' }).then(async response => {
    if (!response.ok) return;
    const { resume, linkedin, email } = await response.json();
    if (resume === 'resume.pdf') enableLink('resume', new URL(resume, manifest).href);
    if (typeof email === 'string' && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(email)) {
      enableEmailCopy(email);
    }
    if (typeof linkedin === 'string') {
      const url = new URL(linkedin);
      if (url.protocol === 'https:' && (url.hostname === 'linkedin.com' || url.hostname.endsWith('.linkedin.com')) &&
          url.pathname.startsWith('/in/')) {
        enableLink('linkedin', url.href, 'Open LinkedIn profile');
      }
    }
  }).catch(() => {
    // Leave the placeholders inactive if the profile manifest is unavailable.
  });
})();
