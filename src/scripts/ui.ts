/** Toast and the two in-page dialogs (no alert/confirm/prompt: they are blocked in a sandboxed frame). */
import { $ } from './format';

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(msg: string) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3200);
}

/** Ask a yes/no question. Resolves true on confirm. */
export function confirmBox(title: string, body: string, ok: string): Promise<boolean> {
  const dlg = $<HTMLDialogElement>('#dlg-confirm');
  $('#confirm-title').textContent = title;
  $('#confirm-body').textContent = body;
  $('#confirm-ok').textContent = ok;
  return new Promise((resolve) => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
    dlg.returnValue = '';
    dlg.showModal();
  });
}

/** Ask for the reason a transaction is rejected. Resolves the text, or null if cancelled. */
export function askReason(what: string): Promise<string | null> {
  const dlg = $<HTMLDialogElement>('#dlg-reject');
  const input = $<HTMLTextAreaElement>('#reject-reason');
  $('#reject-what').textContent = what;
  input.value = '';
  return new Promise((resolve) => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok' && input.value.trim() ? input.value.trim() : null), { once: true });
    dlg.returnValue = '';
    dlg.showModal();
    input.focus();
  });
}

export function initDialogs() {
  for (const dlg of document.querySelectorAll<HTMLDialogElement>('dialog')) {
    dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close('')));
    // Click on the backdrop closes.
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close('');
    });
  }
  const form = $<HTMLFormElement>('#form-reject');
  form.addEventListener('submit', (e) => {
    const input = $<HTMLTextAreaElement>('#reject-reason');
    if ((e.submitter as HTMLButtonElement | null)?.value === 'ok' && !input.value.trim()) {
      e.preventDefault();
      input.focus();
      $('#reject-err').hidden = false;
    } else $('#reject-err').hidden = true;
  });
}
