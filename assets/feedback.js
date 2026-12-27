const feedbackDialog = document.querySelector('#feedback-dialog');

if (feedbackDialog && typeof feedbackDialog.showModal === 'function') {
  const widget = document.querySelector('.feedback-widget');
  const trigger = widget.querySelector('.feedback-trigger');
  const invitation = widget.querySelector('.feedback-invitation');
  const dismiss = widget.querySelector('.feedback-dismiss');
  let invitationTimeLeft = 30_000;
  let visibleSince;
  let invitationTimer;

  function updateInvitationTimer() {
    clearTimeout(invitationTimer);
    if (visibleSince !== undefined) {
      invitationTimeLeft = Math.max(0, invitationTimeLeft - (performance.now() - visibleSince));
      visibleSince = undefined;
    }
    if (document.hidden) return;

    visibleSince = performance.now();
    invitationTimer = setTimeout(() => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', updateInvitationTimer);
      invitation.hidden = false;
      dismiss.hidden = false;
      trigger.setAttribute('aria-describedby', invitation.id);
    }, invitationTimeLeft);
  }

  function hideInvitation() {
    clearTimeout(invitationTimer);
    document.removeEventListener('visibilitychange', updateInvitationTimer);
    invitation.hidden = true;
    dismiss.hidden = true;
    trigger.removeAttribute('aria-describedby');
  }

  widget.hidden = false;
  document.addEventListener('visibilitychange', updateInvitationTimer);
  updateInvitationTimer();

  dismiss.addEventListener('click', () => {
    hideInvitation();
    trigger.focus({ preventScroll: true });
  });
  const form = feedbackDialog.querySelector('.feedback-form');
  const success = feedbackDialog.querySelector('.feedback-success');
  const close = feedbackDialog.querySelector('.feedback-close');
  const topic = form.querySelector('#feedback-topic');
  const pageTopic = document.querySelector('main[data-topic]')?.dataset.topic;
  let opener;

  document.querySelectorAll('[aria-controls="feedback-dialog"]').forEach(button => {
    button.addEventListener('click', () => {
      opener = button;
      hideInvitation();
      if (!success.hidden) {
        success.hidden = true;
        form.hidden = false;
      }
      form.elements.kind.value = button.dataset.kind || 'question';
      topic.textContent = button.dataset.topic || pageTopic || '';
      topic.hidden = !topic.textContent;
      feedbackDialog.showModal();
    });
  });
  close.addEventListener('click', () => feedbackDialog.close());
  feedbackDialog.addEventListener('close', () => {
    if (!feedbackDialog.open) opener?.focus({ preventScroll: true });
  });
  initFeedbackForm(form, success);
}

function initFeedbackForm(form, success) {
  const question = form.elements.question;
  const contact = form.elements.contact;
  const status = form.querySelector('.feedback-status');
  form.addEventListener('input', () => { status.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = { question: question.value.trim(), contact: contact.value.trim() };
    const hasQuestion = /[^\s\p{Cf}\p{Cc}]/u.test(data.question);
    const hasContact = /[^\s\p{Cf}\p{Cc}]/u.test(data.contact);
    if (!hasQuestion || !hasContact) {
      status.textContent = hasQuestion ? 'Оставьте контакт для ответа.' : 'Напишите ваш вопрос.';
      (hasQuestion ? contact : question).focus();
      return;
    }

    // Static Pages preview: keep the entered data in the browser.
    form.reset();
    form.hidden = true;
    success.hidden = false;
    success.focus();
  });
}
