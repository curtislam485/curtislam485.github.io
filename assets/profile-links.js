(() => {
  const manifest = new URL('../profile/links.json', document.currentScript.src);

  function enableLink(name, destination) {
    const link = document.querySelector(`[data-profile-link="${name}"]`);
    if (!link) return;
    link.href = destination;
    link.removeAttribute('aria-disabled');
    link.removeAttribute('title');
  }

  fetch(manifest, { cache: 'no-cache' }).then(async response => {
    if (!response.ok) return;
    const { resume, linkedin } = await response.json();
    if (resume === 'resume.pdf') enableLink('resume', new URL(resume, manifest).href);
    if (typeof linkedin === 'string') {
      const url = new URL(linkedin);
      if (url.protocol === 'https:' && (url.hostname === 'linkedin.com' || url.hostname.endsWith('.linkedin.com')) &&
          url.pathname.startsWith('/in/')) {
        enableLink('linkedin', url.href);
      }
    }
  }).catch(() => {
    // Leave the placeholders inactive if the profile manifest is unavailable.
  });
})();
