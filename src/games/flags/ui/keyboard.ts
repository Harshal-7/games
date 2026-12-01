/**
 * Phones only open the keyboard for a field focused during a tap. The answer field isn't
 * in the page yet when "Play 20 flags" is tapped, so the tap focuses a stand-in field,
 * which keeps the keyboard up until the real one takes the focus.
 */
let standIn: HTMLInputElement | null = null;

export function holdKeyboard(): void {
  standIn?.remove();
  const field = document.createElement("input");
  field.setAttribute("aria-hidden", "true");
  field.tabIndex = -1;
  // Big text so iPhones don't zoom; off to the side so it's never seen.
  field.style.cssText = "position:fixed;top:0;left:-200px;width:100px;font-size:20px;opacity:0";
  document.body.append(field);
  field.focus();
  standIn = field;
}

/** Hands the keyboard over to the real field. */
export function takeKeyboard(field: HTMLInputElement | null): void {
  if (!standIn) return;
  field?.focus({ preventScroll: true });
  standIn.remove();
  standIn = null;
}
