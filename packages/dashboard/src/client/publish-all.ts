/**
 * Publish all, with progress: posts the drafts panel's form with fetch and reads one JSON line
 * per draft into the progress bar (drafts.ts), then says what happened and opens the fresh list.
 * Anything it cannot do (an old browser) falls back to the plain form post, which publishes them
 * all and redirects with the counts.
 */

export const PUBLISH_ALL_JS = `
(function () {
  var form = document.querySelector('form[data-publish-all]');
  if (!form || !window.fetch || !window.TextDecoder || !window.ReadableStream) return;
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var box = form.querySelector('.db-drafts__progress');
    var bar = box.querySelector('progress');
    var text = box.querySelector('.db-drafts__progress-text');
    var buttons = form.querySelectorAll('button, a');
    for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-disabled', 'true');
    form.setAttribute('aria-busy', 'true');
    form.classList.add('is-running');
    box.hidden = false;
    function fail(message) {
      text.textContent = message;
      form.removeAttribute('aria-busy');
      form.classList.remove('is-running');
      for (var i = 0; i < buttons.length; i++) buttons[i].removeAttribute('aria-disabled');
    }
    fetch(form.action, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { accept: 'application/x-ndjson' },
      body: new URLSearchParams(new FormData(form))
    }).then(function (response) {
      if (!response.ok || !response.body) throw new Error('Publishing did not start. Try again.');
      var reader = response.body.getReader();
      var decoder = new TextDecoder();
      var buffered = '';
      function handle(line) {
        if (!line.trim()) return;
        var message = JSON.parse(line);
        if (message.type === 'progress') {
          bar.max = message.total;
          bar.value = message.index;
          text.textContent = 'Publishing ' + (message.index + 1) + ' of ' + message.total + ': ' + message.title;
        } else if (message.type === 'done') {
          bar.value = bar.max;
          var said = 'Published ' + message.published + (message.published === 1 ? ' article.' : ' articles.');
          if (message.skipped.length) said += ' ' + message.skipped.length + (message.skipped.length === 1 ? ' draft stayed a draft.' : ' drafts stayed drafts.');
          text.textContent = said + ' Opening the list…';
          form.classList.remove('is-running');
          form.classList.add('is-done');
          setTimeout(function () { window.location.href = message.location; }, 900);
        } else if (message.type === 'error') {
          fail(message.message);
        }
      }
      function pump() {
        return reader.read().then(function (chunk) {
          if (chunk.done) { handle(buffered); return; }
          buffered += decoder.decode(chunk.value, { stream: true });
          var lines = buffered.split('\\n');
          buffered = lines.pop();
          lines.forEach(handle);
          return pump();
        });
      }
      return pump();
    }).catch(function (error) {
      fail(error && error.message ? error.message : 'Publishing did not finish. Reload to see what is left.');
    });
  });
})();
`;
