const feedbackDialog = document.querySelector('#feedback-dialog');

if (feedbackDialog && typeof feedbackDialog.showModal === 'function') {
  const widget = document.querySelector('.feedback-widget');
  const trigger = widget.querySelector('.feedback-trigger');
  const invitation = widget.querySelector('.feedback-invitation');
  const dismiss = widget.querySelector('.feedback-dismiss');
  const close = feedbackDialog.querySelector('.feedback-close');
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
  trigger.addEventListener('click', () => {
    hideInvitation();
    feedbackDialog.showModal();
  });
  close.addEventListener('click', () => feedbackDialog.close());
  feedbackDialog.addEventListener('close', () => {
    if (!feedbackDialog.open) trigger.focus({ preventScroll: true });
  });
}
