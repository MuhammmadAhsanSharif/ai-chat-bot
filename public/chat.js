const composer = document.querySelector('.composer');
const prompt = document.querySelector('#prompt');
const area = document.querySelector('.chat-area');
for (const el of document.querySelectorAll('.ai')) {
  const original = el.textContent;
  if (window.marked && window.DOMPurify) {
    el.innerHTML = DOMPurify.sanitize(marked.parse(original), { FORBID_TAGS: ['img', 'iframe', 'form', 'style'] });
    el.classList.add('rendered');
  }
  const copy = el.parentElement.querySelector('.copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(original); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Select text to copy'; }
  });
}
for (const button of document.querySelectorAll('.suggestion')) {
  button.addEventListener('click', () => { prompt.value = button.dataset.prompt; prompt.focus(); });
}
composer.addEventListener('submit', () => {
  const send = composer.querySelector('.send');
  send.disabled = true; send.textContent = 'Sending…';
});
prompt.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault(); composer.requestSubmit();
  }
});
document.querySelector('.clear-form').addEventListener('submit', e => {
  if (!confirm('Delete your current conversation and start fresh?')) e.preventDefault();
});
area.scrollTop = area.scrollHeight;
