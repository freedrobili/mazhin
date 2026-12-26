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
  document.querySelectorAll('[data-feedback-dialog]').forEach(opener => {
    const dialog = document.getElementById(opener.dataset.feedbackDialog);
    if (!dialog) return;

    const form = dialog.querySelector('.feedback-form');
    const success = dialog.querySelector('.feedback-success');
    opener.addEventListener('click', event => {
      event.preventDefault();
      hideInvitation();
      if (success && !success.hidden) {
        success.hidden = true;
        form.hidden = false;
      }
      dialog.showModal();
    });
    dialog.querySelector('.feedback-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      if (!dialog.open) opener.focus({ preventScroll: true });
    });

    if (form) initFeedbackForm(dialog, form, success);
  });
}

function initFeedbackForm(dialog, form, success) {
  const question = form.elements.question;
  const contact = form.elements.contact;
  const submit = form.querySelector('.feedback-submit');
  const status = form.querySelector('.feedback-status');
  const label = submit.textContent;
  if (form.method === 'dialog') {
    form.addEventListener('input', () => { status.textContent = ''; });
  }
  const errors = {
    400: 'Проверьте заполненные поля.',
    429: 'Слишком много попыток. Попробуйте позже или напишите нам в MAX.',
    503: 'Форма временно недоступна. Напишите нам в MAX.'
  };
  const sendError = 'Не удалось подтвердить отправку. Попробуйте ещё раз или напишите нам в MAX.';

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;

    const data = { question: question.value.trim(), contact: contact.value.trim() };
    const emptyMessage = question.dataset.emptyMessage || 'Напишите ваш вопрос.';
    const hasQuestion = /[^\s\p{Cf}\p{Cc}]/u.test(data.question);
    const hasContact = /[^\s\p{Cf}\p{Cc}]/u.test(data.contact);
    if (!hasQuestion || !hasContact) {
      status.textContent = hasQuestion ? 'Оставьте контакт для ответа.' : emptyMessage;
      (hasQuestion ? contact : question).focus();
      return;
    }

    status.textContent = '';
    submit.disabled = true;
    if (form.method === 'dialog') {
      const message = [
        'Заявка на участие в партнёрской программе',
        'О компании:\n' + data.question,
        'Контакт: ' + data.contact
      ].join('\n\n');
      try {
        await navigator.clipboard.writeText(message);
        status.textContent = 'Заявка скопирована. Откройте MAX, вставьте текст в чат и отправьте его.';
      } catch {
        status.textContent = 'Скопируйте описание компании и контакт вручную и отправьте их в MAX.';
      } finally {
        submit.disabled = false;
      }
      return;
    }

    if (form.elements.kind) data.kind = form.elements.kind.value;
    submit.textContent = 'Отправляем…';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: controller.signal
      });
      if (!response.ok) {
        status.textContent = errors[response.status] || sendError;
        return;
      }

      const result = await response.json();
      if (result.ok !== true) throw new Error('Unexpected feedback response');

      form.reset();
      form.hidden = true;
      success.hidden = false;
      if (dialog.open) success.focus();
    } catch {
      status.textContent = sendError;
    } finally {
      clearTimeout(timeout);
      submit.disabled = false;
      submit.textContent = label;
    }
  });
}
